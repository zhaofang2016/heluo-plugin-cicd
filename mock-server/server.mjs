/* DOP-CDS 自动化部署平台 · 本地 mock 服务
 *
 * 只为「设计原型联调」提供与真实 CDS 同形状的接口：
 *   ① GET /deployEnvGroup/queryEnvGroupRequest            部署任务列表
 *   ② GET /deployEnvGroup/queryRequest/{id}/id              批次列表
 *   ③ GET /deploy/queryLog?deployId={②的id}                 分组 / 实例 / 步骤 + systemConfig
 *   ④ GET /pipeline/job/runs/nodes2?lineId&runId           节点耗时
 *   辅  GET /cicd/parentEnv/list                            环境值域
 *   辅  GET /dopCdsApiResource/systems | /subsystems        系统 / 子系统字典
 *
 * 同时把原型页当静态文件伺服出去（同源访问，省掉 CORS 麻烦）：
 *   http://127.0.0.1:8788/dsh_v2_cicd.html
 *
 * 用法：node mock-server/server.mjs [--port 8788]
 * 故障演练：MOCK_FAIL=1 node mock-server/server.mjs  → 所有接口返回 500
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(here, '..');
const dataDir = path.join(here, 'data');

const argPort = process.argv.indexOf('--port');
const PORT = Number(argPort > -1 ? process.argv[argPort + 1] : process.env.PORT || 8788);
const FAIL = process.env.MOCK_FAIL === '1';

const readJson = name => JSON.parse(fs.readFileSync(path.join(dataDir, name + '.json'), 'utf8'));
const DB = {
  parentEnvs: readJson('parentEnvs'),
  systems: readJson('systems'),
  subsystems: readJson('subsystems'),
  deployGroups: readJson('deployGroups'),
  deployRequests: readJson('deployRequests'),
  serverLogGroups: readJson('serverLogGroups'),
  pipelineNodes: readJson('pipelineNodes')
};

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };

function sendJson(res, code, payload) {
  const body = JSON.stringify(payload, null, 2);
  const origin = res.req.headers.origin || '*';
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS'
  });
  res.end(body);
}

const ok = (res, data, message) => sendJson(res, 200, { code: 200, message: message || 'ok', data });
const fail = (res, message) => sendJson(res, 500, { code: 500, message, data: null });

/* ---------- 接口实现 ---------- */

// ① 部署任务列表：按 systemId / subSystemId / envGroupName 过滤（工作台把三个下拉透传给平台）
function queryEnvGroupRequest(q) {
  const sys = q.get('systemId');
  const sub = q.get('subSystemId');
  const env = q.get('envGroupName');
  const subSystemIdOf = groupId => {
    const subSys = DB.subsystems.find(s => s.id === groupId);
    return subSys ? subSys.systemId : '';
  };
  let rows = DB.deployGroups.slice();
  if (sub) rows = rows.filter(g => g.subSystemId === sub);
  if (sys) rows = rows.filter(g => subSystemIdOf(g.subSystemId) === sys);
  if (env) rows = rows.filter(g => g.envGroupName === env);
  return { total: rows.length, records: rows };
}

// ② 批次列表
function queryRequest(id) {
  return DB.deployRequests[id] || [];
}

// ③ 分组 / 实例 / 步骤 + systemConfig
function queryLog(deployId) {
  const lg = DB.serverLogGroups[deployId];
  if (!lg) return null;
  const req = (DB.deployRequests[lg.deployRequestEntity ? lg.deployRequestEntity.id : ''] || [])[0];
  const subSys = DB.subsystems.find(s => s.id === (req ? req.subSystemId : ''));
  const system = DB.systems.find(s => s.id === (subSys ? subSys.systemId : ''));
  const systemConfig = {
    systemId: system ? system.id : '',
    systemCode: system ? system.code : '',
    systemName: system ? system.name : '',
    subsystemId: subSys ? subSys.id : '',
    subsystemCode: subSys ? subSys.code : '',
    subsystemName: subSys ? subSys.name : '',
    envId: req ? req.deployEnv : '',
    envName: req ? req.deployEnv : ''
  };
  return Object.assign({}, lg, { systemConfig: systemConfig });
}

// ④ 节点耗时
function nodes2(lineId, runId) {
  return DB.pipelineNodes[lineId + '|' + runId] || [];
}

/* ---------- 路由 ---------- */

function handleApi(pathname, q, res) {
  const p = pathname.replace(/^\/api\/cds/, '') || '/';
  if (p === '/cicd/parentEnv/list') return ok(res, DB.parentEnvs);
  if (p === '/dopCdsApiResource/systems') return ok(res, DB.systems);
  if (p === '/dopCdsApiResource/subsystems') return ok(res, DB.subsystems);
  if (p === '/deployEnvGroup/queryEnvGroupRequest') return ok(res, queryEnvGroupRequest(q));
  const reqMatch = p.match(/^\/deployEnvGroup\/queryRequest\/(.+)\/id$/);
  if (reqMatch) return ok(res, queryRequest(decodeURIComponent(reqMatch[1])));
  if (p === '/deployEnvGroup/queryRequest') return ok(res, queryRequest(q.get('id')));
  if (p === '/deploy/queryLog') {
    const data = queryLog(q.get('deployId'));
    if (!data) return sendJson(res, 404, { code: 404, message: '部署任务不存在', data: null });
    return ok(res, data);
  }
  if (p === '/pipeline/job/runs/nodes2') return ok(res, nodes2(q.get('lineId'), q.get('runId')));
  return sendJson(res, 404, { code: 404, message: '未知接口 ' + p, data: null });
}

function serveStatic(pathname, res) {
  const rel = pathname === '/' ? '/dsh_v2_cicd.html' : pathname;
  const file = path.join(repoRoot, decodeURIComponent(rel));
  if (!file.startsWith(repoRoot) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('404 Not Found: ' + pathname);
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://' + (req.headers.host || '127.0.0.1'));
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': req.headers.origin || '*',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'GET,OPTIONS'
    });
    return res.end();
  }
  const isApi = u.pathname.startsWith('/api/cds') || u.pathname.startsWith('/cicd/') || u.pathname.startsWith('/dopCdsApiResource/') || u.pathname.startsWith('/deployEnvGroup/') || u.pathname.startsWith('/deploy/') || u.pathname.startsWith('/pipeline/');
  if (isApi) {
    console.log('[api] ' + req.method + ' ' + u.pathname + (u.search || ''));
    if (FAIL) return fail(res, 'mock 服务已按 MOCK_FAIL=1 置为故障状态');
    return handleApi(u.pathname, u.searchParams, res);
  }
  console.log('[static] ' + u.pathname);
  serveStatic(u.pathname, res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('DOP-CDS mock 服务已启动：');
  console.log('  原型页   http://127.0.0.1:' + PORT + '/dsh_v2_cicd.html');
  console.log('  接口基址 http://127.0.0.1:' + PORT + '（同源根路径，页面默认不加工商前缀）');
  console.log('  兼容别名 http://127.0.0.1:' + PORT + '/api/cds/*');
  if (FAIL) console.log('  ⚠ MOCK_FAIL=1：所有接口将返回 500（用于演练错误态）');
});
