/**
 * `@heluo/plugin-cicd` — DeepSeek Harness 独立本地插件 Host 入口（Cordis Plugin）。
 *
 * - 零静态 inject（`inject = []`），动态可选绑定 `webServer` 与 `iam`，不依赖特定基座版本。
 * - 鉴权复用 heluo-forge 标准链路：
 *     1. 通过宿主 `iam.getAccessToken()` 获取 IAM OIDC 访问令牌；
 *     2. 调用 `POST <origin>/uam/api/auth/oidcExchange`（Authorization: Bearer <iamToken>）换取短期 DOP 会话令牌并内存缓存；
 *     3. 代理请求内网 DOP-CDS（默认 http://40.18.201.105/cds/api）时，使用裸 `Authorization: <dopToken>`（不加 Bearer 前缀），
 *        遇到 403 自动清缓存重新换票并重试 1 次。
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const name = 'heluo-plugin-cicd';
export const inject = [];

const API_PREFIX = '/api/heluo-plugin-cicd';
const DEFAULT_CDS_BASE = 'http://40.18.201.105/cds/api';
const OIDC_EXCHANGE_PATH = '/uam/api/auth/oidcExchange';
const REQUEST_TIMEOUT_MS = 20000;
const DEFAULT_TOKEN_TTL_MS = 4 * 60 * 60 * 1000;

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = join(pkgDir, 'dsh_v2_cicd.html');

function pickService(ctx, serviceName) {
  if (!ctx) return null;
  if (typeof ctx.get === 'function') {
    try {
      const svc = ctx.get(serviceName);
      if (svc && typeof svc === 'object') return svc;
    } catch {
      // ignore
    }
  }
  try {
    if (ctx[serviceName] && typeof ctx[serviceName] === 'object') return ctx[serviceName];
  } catch {
    // ignore
  }
  return null;
}

function extractTokenValue(result) {
  if (typeof result === 'string') return result.trim().replace(/^bearer\s+/iu, '');
  if (result && typeof result === 'object') {
    const val = result.token ?? result.accessToken ?? result.value ?? result.data?.token;
    if (typeof val === 'string') return val.trim().replace(/^bearer\s+/iu, '');
  }
  return '';
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

export function apply(ctx, config = {}) {
  const cdsBase = String(
    config?.cdsBaseUrl || process.env.HELUO_CICD_CDS_BASE || DEFAULT_CDS_BASE,
  ).replace(/\/+$/, '');
  const cdsOrigin = new URL(cdsBase).origin;
  const exchangeUrl = String(
    config?.oidcExchangeUrl || process.env.HELUO_CICD_OIDC_EXCHANGE_URL || `${cdsOrigin}${OIDC_EXCHANGE_PATH}`,
  );
  const fetchImpl = config?.fetchImpl || globalThis.fetch;

  let iamRef = pickService(ctx, 'iam');
  let mountedWebServer = null;
  let cachedHtml = null;

  // 进程内存缓存换票后的短期 DOP 会话令牌（不落盘）
  let dopTokenCache = null; // { token, expiresAt }
  let inFlightExchange = null;

  const getHtml = () => {
    if (cachedHtml === null) {
      cachedHtml = readFileSync(htmlPath, 'utf8');
    }
    return cachedHtml;
  };

  async function resolveIamToken() {
    const iam = iamRef || pickService(ctx, 'iam');
    if (!iam || typeof iam.getAccessToken !== 'function') return '';
    try {
      const res = await iam.getAccessToken();
      return extractTokenValue(res);
    } catch {
      return '';
    }
  }

  async function exchangeDopToken({ forceRefresh = false } = {}) {
    if (!forceRefresh && dopTokenCache && dopTokenCache.expiresAt > Date.now() + 60_000) {
      return dopTokenCache.token;
    }
    if (forceRefresh) {
      dopTokenCache = null;
    }
    if (inFlightExchange) return inFlightExchange;

    const job = (async () => {
      const iamToken = await resolveIamToken();
      if (!iamToken) return '';

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const resp = await fetchImpl(exchangeUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${iamToken}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: '{}',
          redirect: 'manual',
          signal: controller.signal,
        });
        if (resp.status === 404 || resp.status === 405) {
          // 目标环境未部署 oidcExchange 时兼容回退
          return iamToken;
        }
        const text = await resp.text();
        let parsed = null;
        try { parsed = JSON.parse(text); } catch { /* ignore */ }
        const dopToken = extractTokenValue(parsed);
        if (resp.ok && dopToken) {
          const expiresInSec = Number(parsed?.expiresIn ?? parsed?.data?.expiresIn);
          const ttlMs = Number.isFinite(expiresInSec) && expiresInSec > 60
            ? Math.min(expiresInSec * 1000, DEFAULT_TOKEN_TTL_MS)
            : DEFAULT_TOKEN_TTL_MS;
          dopTokenCache = { token: dopToken, expiresAt: Date.now() + ttlMs };
          return dopToken;
        }
        throw new Error(`DOP OIDC 换票失败 (HTTP ${resp.status}): ${text.slice(0, 200)}`);
      } finally {
        clearTimeout(timer);
      }
    })();

    inFlightExchange = job;
    try {
      return await job;
    } finally {
      if (inFlightExchange === job) inFlightExchange = null;
    }
  }

  async function forwardToCds(targetUrl, req, { forceRefresh = false } = {}) {
    const headers = {
      Accept: req?.headers?.accept || 'application/json, text/plain, */*',
    };
    const dopToken = await exchangeDopToken({ forceRefresh });
    if (dopToken) {
      // 对齐 heluo-forge DOP 规范：使用换票后的裸 Authorization 令牌（不加 Bearer 前缀）
      headers.Authorization = dopToken;
    } else if (req?.headers?.authorization) {
      headers.Authorization = String(req.headers.authorization);
    }
    if (req?.headers?.cookie) {
      headers.Cookie = String(req.headers.cookie);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const upstream = await fetchImpl(targetUrl, {
        method: 'GET',
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });
      const buf = Buffer.from(await upstream.arrayBuffer());
      return {
        status: upstream.status,
        contentType: upstream.headers.get('content-type') || 'application/json; charset=utf-8',
        buf,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async function handleRequest(req, res) {
    const url = new URL(req?.url || '/', 'http://127.0.0.1');
    const rel = url.pathname.startsWith(API_PREFIX)
      ? url.pathname.slice(API_PREFIX.length) || '/'
      : url.pathname;

    if (rel === '/' || rel === '/ui' || rel === '/dsh_v2_cicd.html') {
      try {
        const html = getHtml();
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(html);
      } catch (err) {
        sendJson(res, 500, { code: 500, message: `读取页面失败: ${err?.message || err}` });
      }
      return;
    }

    if (rel.startsWith('/cds/')) {
      const upstreamPath = rel.slice('/cds'.length);
      const targetUrl = `${cdsBase}${upstreamPath}${url.search || ''}`;
      try {
        let out = await forwardToCds(targetUrl, req, { forceRefresh: false });
        // 遇到 401/403 时清缓存重新换票并重试 1 次
        if ((out.status === 401 || out.status === 403) && (iamRef || pickService(ctx, 'iam'))) {
          out = await forwardToCds(targetUrl, req, { forceRefresh: true });
        }
        res.writeHead(out.status, {
          'Content-Type': out.contentType,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(out.buf);
      } catch (err) {
        const msg = err?.name === 'AbortError' ? '上游 CDS 请求超时' : (err?.message || String(err));
        sendJson(res, 502, { code: 502, message: `代理请求 CDS 失败 (${targetUrl}): ${msg}` });
      }
      return;
    }

    sendJson(res, 404, { code: 404, message: `未知路由: ${url.pathname}` });
  }

  const mountRoute = (webServer) => {
    if (!webServer || typeof webServer.register !== 'function') return;
    if (mountedWebServer === webServer) return;
    mountedWebServer = webServer;
    const reg = webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      handler: handleRequest,
      description: 'Heluo Plugin CICD UI & DOP-CDS Proxy',
    });
    if (typeof reg === 'function' && typeof ctx?.effect === 'function') {
      ctx.effect(() => () => {
        try { reg(); } catch { /* ignore */ }
        dopTokenCache = null;
        if (mountedWebServer === webServer) mountedWebServer = null;
      });
    }
  };

  mountRoute(pickService(ctx, 'webServer'));

  if (typeof ctx?.inject === 'function') {
    ctx.inject(['webServer'], (scope) => {
      mountRoute(scope?.webServer);
    });
    ctx.inject(['iam'], (scope) => {
      iamRef = scope?.iam ?? null;
      dopTokenCache = null;
      return () => {
        dopTokenCache = null;
        if (iamRef === scope?.iam) iamRef = null;
      };
    });
  }
}
