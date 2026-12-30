/**
 * `@heluo/plugin-cicd` — DeepSeek Harness 浏览器单文件客户端插件（无构建、无基座版本强依赖）。
 *
 * 仅嵌入原型的右侧工作台面板（`?embed=1`）：
 * - 优先作为右侧栏页签（`sidebarRightTabs`）打开，与对话并排展示；
 * - 监听 iframe 发出的 `heluo-cicd:fill-draft` 消息，将「发起部署失败排查」「解释日志」提示词
 *   写入 DeepSeek Harness 宿主真实对话输入框（仅填充草稿，绝不自动发送）；
 * - 自动通过宿主同源代理 `/api/heluo-plugin-cicd/cds` 访问内网 DOP-CDS。
 */
window.__ModuleLoader__.load({
  id: '@heluo/plugin-cicd',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PLUGIN_ID = '@heluo/plugin-cicd';
    const PANEL_ID = 'heluo-cicd';
    const NS = 'heluoCicd';
    const UI_SRC = '/api/heluo-plugin-cicd/ui?embed=1&tab=cd&api=/api/heluo-plugin-cicd/cds';

    const zh = { title: '交付 CICD', tooltip: '打开交付（CICD）工作台' };
    const en = { title: 'Delivery CICD', tooltip: 'Open Delivery (CICD) Workbench' };

    function CicdIcon(props) {
      const size = Number.isFinite(props?.size) ? props.size : 16;
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('circle', { cx: 5, cy: 12, r: 2.2 }),
        h('circle', { cx: 12, cy: 6, r: 2.2 }),
        h('circle', { cx: 12, cy: 18, r: 2.2 }),
        h('circle', { cx: 19, cy: 12, r: 2.2 }),
        h('path', { d: 'M6.8 10.6L10.2 7.4M6.8 13.4L10.2 16.6M13.8 7.4L17.2 10.6M13.8 16.6L17.2 13.4' }),
      );
    }

    function CicdIframePane() {
      return h(
        'div',
        {
          style: {
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            background: '#fff',
          },
        },
        h('iframe', {
          src: UI_SRC,
          title: '交付（CICD）工作台',
          style: {
            width: '100%',
            height: '100%',
            border: '0',
            flex: '1 1 auto',
          },
        }),
      );
    }

    function CicdTabTitle() {
      return h(
        'span',
        { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
        h(CicdIcon, { size: 14 }),
        h('span', null, zh.title),
      );
    }

    function apply(ctx) {
      let sidebarRightRef = null;
      let layoutRef = null;
      let conversationRef = null;
      let sessionsRef = null;
      let uiWorkspaceRef = null;

      if (ctx?.locale && typeof ctx.locale.register === 'function') {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'heluo-cicd: locale');
      }

      const t = (key) => {
        if (ctx?.locale && typeof ctx.locale.t === 'function') {
          try {
            const v = ctx.locale.t(`${NS}.${key}`);
            if (v && v !== `${NS}.${key}`) return v;
          } catch {
            // ignore
          }
        }
        return zh[key] || key;
      };

      const writeHostDraft = (promptText) => {
        const text = String(promptText ?? '');
        const convSvc = conversationRef ?? ctx?.conversation ?? ctx?.get?.('conversation') ?? null;
        const sessSvc = sessionsRef ?? ctx?.sessions ?? ctx?.get?.('sessions') ?? null;
        const uiWs = uiWorkspaceRef ?? ctx?.uiWorkspace ?? ctx?.get?.('uiWorkspace') ?? null;
        const sessionId = sidebarRightRef?.mounted?.getSnapshot?.() ?? null;
        const resolver = convSvc?.input ?? ctx?.sessionInput ?? null;

        let face = null;
        if (resolver && typeof resolver.for === 'function') {
          if (sessionId && typeof sessSvc?.binding === 'function') {
            try {
              const binding = sessSvc.binding(sessionId);
              if (binding?.ctx) face = resolver.for(binding.ctx);
            } catch {
              face = null;
            }
          }
        } else if (resolver && typeof resolver.setDraft === 'function') {
          face = resolver;
        }

        if (face && typeof face.setDraft === 'function') {
          face.setDraft(text);
          if (typeof face.focus === 'function') face.focus();
          return { ok: true };
        }

        if (uiWs && typeof uiWs.startSession === 'function') {
          try {
            uiWs.startSession(undefined, { prompt: text, whenDraftExists: 'replace' });
            return { ok: true };
          } catch {
            // fall through
          }
        }

        return { ok: false, message: '未找到可用的对话输入框，请先打开一个对话会话' };
      };

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const onMessage = (event) => {
          const data = event && event.data;
          if (!data || data.type !== 'heluo-cicd:fill-draft') return;
          const res = writeHostDraft(data.prompt);
          try {
            event.source?.postMessage?.({
              type: 'heluo-cicd:fill-draft-result',
              ok: res.ok,
              boundLabel: data.boundLabel || '',
              prompt: res.ok ? '' : String(data.prompt || ''),
              message: res.message || '',
            }, '*');
          } catch {
            // ignore
          }
        };
        window.addEventListener('message', onMessage);
        if (typeof ctx?.effect === 'function') {
          ctx.effect(() => () => {
            window.removeEventListener('message', onMessage);
          }, 'heluo-cicd: draft-bridge');
        }
      }

      const tryOpenRightTab = () => {
        if (!sidebarRightRef || typeof sidebarRightRef.openTab !== 'function') return false;
        try {
          sidebarRightRef.openTab(PANEL_ID);
          return true;
        } catch {
          return false;
        }
      };

      const openCicdInRightSidebar = () => {
        if (!sidebarRightRef || typeof sidebarRightRef.openTab !== 'function') return false;
        if (typeof layoutRef?.selectPanel === 'function') {
          const cur = layoutRef?.panelInfo?.getSnapshot?.()?.activePanelId ?? null;
          if (cur === PANEL_ID) layoutRef.selectPanel(null);
        }
        if (tryOpenRightTab()) return true;
        setTimeout(() => { tryOpenRightTab(); }, 80);
        setTimeout(() => { tryOpenRightTab(); }, 250);
        return true;
      };

      if (typeof ctx?.inject === 'function') {
        ctx.inject(['conversation'], (scope) => {
          conversationRef = scope?.conversation ?? null;
          return () => { if (conversationRef === scope?.conversation) conversationRef = null; };
        });
        ctx.inject(['sessions'], (scope) => {
          sessionsRef = scope?.sessions ?? null;
          return () => { if (sessionsRef === scope?.sessions) sessionsRef = null; };
        });
        ctx.inject(['uiWorkspace'], (scope) => {
          uiWorkspaceRef = scope?.uiWorkspace ?? null;
          return () => { if (uiWorkspaceRef === scope?.uiWorkspace) uiWorkspaceRef = null; };
        });
        ctx.inject(['sidebarRight', 'sidebarRightTabs'], (scope) => {
          sidebarRightRef = scope?.sidebarRight ?? null;
          if (scope?.sidebarRightTabs && typeof scope.sidebarRightTabs.register === 'function') {
            scope.effect(
              () => scope.sidebarRightTabs.register({
                id: PLUGIN_ID,
                kind: PANEL_ID,
                multiple: false,
                priority: 'extension',
                title: () => t('title'),
              }),
              'heluo-cicd: right-tab-def',
            );
          }
          if (scope?.slots && typeof scope.slots.inject === 'function') {
            scope.effect(
              () => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register(
                {
                  name: 'sidebar.right.pane.tab',
                  key: PLUGIN_ID,
                  locale: NS,
                },
                CicdIframePane,
              )),
              'heluo-cicd: right-tab-body',
            );
            scope.effect(
              () => scope.slots.inject('sidebar.right.pane.tab.title', () => scope.slots.register(
                {
                  name: 'sidebar.right.pane.tab.title',
                  key: PLUGIN_ID,
                },
                CicdTabTitle,
              )),
              'heluo-cicd: right-tab-title',
            );
          }
          return () => {
            if (sidebarRightRef === scope?.sidebarRight) sidebarRightRef = null;
          };
        });

        ctx.inject(['layout'], (scope) => {
          layoutRef = scope?.layout ?? null;
          const onPanelChange = () => {
            const activeId = layoutRef?.panelInfo?.getSnapshot?.()?.activePanelId;
            if (activeId === PANEL_ID && sidebarRightRef) {
              openCicdInRightSidebar();
            }
          };
          const unsub = typeof layoutRef?.panelInfo?.subscribe === 'function'
            ? layoutRef.panelInfo.subscribe(onPanelChange)
            : null;
          return () => {
            if (typeof unsub === 'function') unsub();
            if (layoutRef === scope?.layout) layoutRef = null;
          };
        });
      }

      if (ctx?.slots && typeof ctx.slots.inject === 'function') {
        ctx.effect(
          () => ctx.slots.inject('main', () => ctx.slots.register(
            {
              name: 'main',
              key: PANEL_ID,
            },
            CicdIframePane,
          )),
          'heluo-cicd: main-pane-fallback',
        );

        ctx.effect(
          () => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 25,
              label: () => t('title'),
              locale: NS,
            },
            CicdIcon,
          )),
          'heluo-cicd: sidebar-panel',
        );
      }
    }

    const inject = ['slots', 'locale'];
    return { apply, inject, PLUGIN_ID, PANEL_ID, CicdIframePane, CicdIcon, CicdTabTitle };
  },
});
