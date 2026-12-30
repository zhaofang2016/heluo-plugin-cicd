# 交付（CICD）域 · DSH 工作台页面原型

小原 Work（XiaoYuan Work）DSH 工作台「交付（CICD）」域的交互与视觉原型。

> 状态：设计原型（代拟，待定）。非生产代码，非企业接入或业务验收证明。

## 本次变更内容

| 变更 | 说明 |
| --- | --- |
| 调整 CD 数据改为接口获取 | CD 页签的部署任务、批次、分组、实例、步骤与节点耗时全部改由 DOP-CDS 接口提供（①~④ + 字典接口），页内不再内嵌 CD 样例；加载中 / 失败重试三态可见，筛选条件透传给平台；本地联调服务见 `mock-server/` |
| 删除 实例行状态图标 | CD 实例行主标识前的状态圆点已移除；实例状态改由行内步骤流水线的节点着色表达（绿=成功 / 红=失败 / 灰=跳过），行首只留主标识与耗时 |
| 删除 实例行元信息行 | CD 实例行不再展示平台接口不返回的元信息（实例名 / 可用区 / 操作系统 / 开始时间 / 日志行数；容器实例的命名空间副本镜像重启），实例行只保留主标识、耗时与行内步骤流水线 |
| 调整 全屏上下文条 | 移除「可用区」与服务器宿主机副名，只保留系统 / 环境 / 发布批次 / 分组 / 实例主标识（容器实例保留命名空间与副本） |
| 调整 步骤流水线改为行内常驻 | CD 实例行的部署步骤不再用行尾 `≡` 图标展开浮层，改为**直接内嵌在 IP 下方**：只画节点状态圆点，节点之间用横线连接；鼠标悬停某个节点时浮出该节点名称、耗时与英文术语 |
| 调整 失败定位高亮节点 | 「定位失败实例」除滚动到 ERROR 行外，同时高亮内嵌流水线中的失败节点并在浮层标注「失败」 |
| 新增 筛选条件 | CD 筛选为「系统 / 子系统 / 环境」三个下拉框并级联收敛；CI 为「系统 / 子系统」两个下拉 + 状态胶囊；测试发版为系统 / 子系统 / 部署环境 / 发版类型 / 申请人 / 申请日期六个下拉 |
| 调整 筛选级联收敛 | CD 选择系统后，子系统与环境下拉只保留该系统下的可选值；改上层维度时自动清掉不再可选的下层值 |
| 调整 维度字段口径 | CD 取部署任务的 `system` / `subSystemCode` / `env`；CI 取 `systemName` / `subSystemName`；测试发版取 `systemName` / `subSystemName` / `deployEnv` / `deployType` / `userName` / `applyTime` |
| 调整 卡片维度展示 | CI 卡片新增环境标签、状态/耗时移至右上角、去掉构建号与项目 tag；CD 卡片新增子系统编码 |
| 新增 测试发版页签 | 列表 / 详情、触发参数反推（FDOP1701 归档 params + 构建侧 getParams）、发布内容与草稿动作；字段对齐 `mock-server/data/deploy.json` |
| 对齐 CI 字段口径 | 卡片与详情改为 `pipeLine/list` + `job/runs` 实际返回字段，新增子系统、流水线类型、制品与失败原因；不展示无字段支撑的标题 / 节点 / 日志 |
| 新增 全屏日志查看器 | 日志区右上角「⛶ 全屏」按钮，打开覆盖视口的全屏日志，显示**完整**日志（不受抽屉 60 行分页限制），按 `Esc` 或右上角关闭 |
| 新增 全屏上下文条 | 全屏顶部标明当前日志属于哪个系统 / 环境 / 发布批次 / 分组 / 服务器；容器实例改为标明命名空间与副本，CI 侧标明流水线 / 分支 / 提交版本 / 节点 |
| 新增 搜索与高亮 | 全屏工具栏搜索框，实时过滤并黄底高亮命中片段，计数显示「显示 X / Y 行 · 命中 N」；与级别过滤取交集 |
| 新增 级别过滤 | 全屏工具栏提供 `全部` / `只看 ERROR` / `只看 WARN` 三档 |
| 新增 步骤流水线侧栏 | 全屏左侧保留部署步骤（CD）或流水线节点（CI），点击任一步骤日志即定位到该步骤；失败步骤直接跳到 ERROR 行并高亮侧栏项 |
| 调整 全屏字号 | 全屏日志字号 10.5px → **14.5px**，行距 1.7 → 1.9，列间距同步放大 |
| 修复 步骤耗时显示 `undefined` | 步骤表抽取为常量时丢失 `duration` 字段，导致成功实例的步骤耗时渲染为 `undefined`；已补回 vm / pod 两套耗时 |
| 修复 全屏正文发暗 | 全屏渲染时日志行未包在 `.log-box` 内，丢失颜色与字号继承，已补回包裹层 |
| 新增 容器云实例 | 部署目标区分 `vm`（有 IP）与 `pod`（无 IP）：Pod 名 + 「容器」标识，第二行为命名空间 / 副本 / 镜像 / 重启次数，步骤为容器语义（拉取镜像 → 应用清单 → 滚动更新 → 就绪探针 → 流量切换） |
| 新增 分组折叠开关 | 分组可折叠且**默认展开**；子部署任务默认展开批次一 |
| 新增 失败实例定位 | 失败子部署任务提供「定位失败实例」入口，定位后日志自动滚动到出错步骤（ERROR 行） |
| 修复 重绘后滚动跳回顶部 | 重绘前记录滚动位置、重绘后恢复，抽屉与日志区滚动均不再跳回顶部 |

更早的变更见 [CHANGELOG.md](./CHANGELOG.md)。

## 打开方式

**CD 页签的数据全部通过接口获取**（DOP-CDS 自动化部署平台），因此页面需要连着接口服务一起打开。本仓库自带一个零依赖的 mock 服务，接口形状与真实 CDS 一致：

```bash
node mock-server/server.mjs            # 默认 8788 端口
# 打开：http://127.0.0.1:8788/dsh_v2_cicd.html?tab=cd
```

页面自身仍是单文件、零外部依赖、零构建步骤；接口基址默认**同源根路径**（不加工商前缀，即 `/cicd/parentEnv/list`、`/deployEnvGroup/...`；生产上由小原 Work 后端 BFF 代理这些路径并转发用户 token），可用 URL 参数覆盖：`?api=http://127.0.0.1:8788`。演练故障态：`MOCK_FAIL=1 node mock-server/server.mjs`（所有接口返回 500，页面展示接口加载失败与重试）。

也可以直接双击打开 HTML：此时浏览器不允许 `file://` 页面发接口请求，页面会自动把接口基址指向本地 mock 服务默认端口 `http://127.0.0.1:8788`（跨源请求不带会话凭证，避免 `Access-Control-Allow-Origin: *` 与凭证同时出现被判 CORS 违规）。若接口不在 8788，用 `?api=<绝对地址>` 指定。

页面打开后默认停在右侧工作台的「交付（CICD）」页签。支持 URL 参数直达，便于评审与截图：

- `?tab=ci|cd|release` 指定二级页签
- `?view=detail&id=<构建号或 applyId 或 CD 单号>` 直达详情（CI 如 `?tab=ci&view=detail&id=328`；测试发版用完整 `applyId` 如 `?tab=release&view=detail&id=9b2e5d7c1a3f4e608b7d9c1e3a5f7b02`）
- `?env=U8|SIT&filter=success|failed|running&window=30d|90d` 预设测试发版 / CI 筛选
- `?sys=<系统>&sub=<子系统>&env=<环境>` 预设 CD 筛选维度
- `?api=<接口基址>` 覆盖 CD 接口基址

### CD 接口清单（数据来源）

| 层 | 接口 | 用途 |
| --- | --- | --- |
| ① | `GET /deployEnvGroup/queryEnvGroupRequest` | 部署任务列表；系统 / 子系统 / 环境筛选作为查询参数透传平台 |
| ② | `GET /deployEnvGroup/queryRequest/{id}/id` | 批次列表（`DeployRequestInfo`） |
| ③ | `GET /deploy/queryLog?deployId={②的id}` | 分组 / 实例 / 步骤（`JenkinsServerLogGroupInfo`）+ `systemConfig` |
| ④ | `GET /pipeline/job/runs/nodes2?lineId&runId` | 节点耗时与结果（`durationInTime` / `nodeResult`） |
| 辅 | `GET /cicd/parentEnv/list` | 环境值域（父环境） |
| 辅 | `GET /dopCdsApiResource/systems` · `/subsystems` | 系统 / 子系统字典 |

## 能力概览

| 能力 | 说明 |
| --- | --- |
| 双平台 | CI 与 CD 分属不同平台，接口与字段口径各自独立；平台名与外链域名分开配置 |
| CD 取数 | CD 页签的部署任务、批次、分组、实例、步骤、节点耗时与字典**全部来自接口**（①~④ + 字典接口），页内不再内嵌 CD 样例；接口加载中 / 失败 / 重试三态可见 |
| 权限口径 | 列表由各平台按当前 IAM 身份过滤后返回；工作台不做仓库级二次筛选，只透传身份与筛选条件 |
| 日志全文 | 取全文，滚动到底部自动续载（每段 60 行），节点/实例行标出总行数；CI 接口无日志字段，不展示合成日志 |
| CD 三级结构 | 部署任务 → 子部署任务 → 分组 → 服务器实例；分组可折叠且默认展开，批次一默认展开 |
| 步骤流水线 | 内嵌在实例行 IP 下方，只画节点状态圆点并以横线连接；悬停节点浮出名称 / 耗时 / 英文术语，点击节点让日志定位到该步骤 |
| 失败定位 | 失败子部署任务提供「定位失败实例」入口，定位后日志自动滚动到出错步骤（ERROR 行），同时高亮流水线中的失败节点 |
| 容器云 | 无 IP 的容器实例单独呈现：Pod 名 + 容器标识，步骤为容器语义 |
| 交互保持 | 点击批次、分组、实例触发重绘后，滚动位置不跳回顶部 |
| 测试发版 | 走 DOP 交付平台 · 发布管理-测试发版记录（`dop-odo`）；单号即 `applyId`（展示前 8 位）；状态由 `deployStatusFlag`（0~8）派生，文案取 `deployStatus`；发版类型取 `deployType`（`01` 紧急 / `02` 常规）；部署类型取 `releaseTypeId`（制品晋级 / 分支发版 / 分支晋级混合）；计划字段展示为「计划上线日期」；申请人取 `userName` |
| 只读边界 | 不提供重跑、终止、发布与回滚；「排查」「解释」只把上下文填入对话草稿箱 |

## 页面结构

| 区块 | 内容 |
| --- | --- |
| 二级页签 | `CI 持续集成` / `CD 持续交付` / `测试发版` |
| 筛选条 | CD：系统 / 子系统 / 环境三个下拉框（级联收敛）；CI：状态胶囊 + 系统 / 子系统两个下拉；测试发版：系统 / 子系统 / 部署环境 / 发版类型 / 申请人 / 申请日期六个下拉 + 状态胶囊 + 申请时间窗（近 30 天 / 近 90 天，接口上限 90 天） |
| 身份说明带 | 仅 CD 列表保留（平台按当前 IAM 身份过滤后返回）；CI 与测试发版列表不展示身份说明 |
| 流水线卡片 | CI：状态与耗时在右上角两行、流水线名、子系统（只显示值）、流水线类型、环境标签、分支与提交版本同行、开始时间与触发方式、查看历史；CD：系统编码 + 系统名称（左上角，替代部署任务 ID）、状态与审批状态（右上角）、子系统名、环境标签、子系统编码、制品包、子任务进度条、规模摘要、上线与创建时间 |
| 发版记录卡片 | 单号（`applyId` 前 8 位）、状态、子系统（只显示值，无字段名）、代码库分支（`codeSub`）、部署环境、发版类型（常规/紧急）、部署类型（制品晋级/分支发版/分支晋级混合）、部署版本、4 阶段流程条、申请人（`userName`，页脚显示「申请人 姓名」）、构建号、排期编号与计划上线日期 |
| 构建/部署详情 | CI：三级结构（聚合列表 → 历史构建记录 → 单次构建详情）；历史页展示子系统、流水线类型、历史构建记录与最新构建制品；单次构建展示字段、构建过程步骤（成功/失败/跳过着色 + 耗时）与失败原因；CD：部署任务 → 批次 → 分组 → 服务器/容器实例，批次默认展开、可单独折叠，实例行内嵌步骤流水线；顶部信息区为环境 / 上线日期 / 制品包（整行单行 + 可下载）；日志区默认跟随第一个批次、选中实例时定位到该实例（滚动翻页、全屏） |
| 测试发版详情 | 12 项基本信息（含「子系统」、系统名称、子系统名称、代码库分支、发版类型、部署类型、计划上线日期）+ 触发参数反推（流程归档 params / 流水线构建参数 `NameValue[]` 双来源）+ 发布内容（`functionContents[].systemChanges[]` / `defectRepairs[]`）+ 草稿动作 |

## 设计口径

| 项 | 结论 |
| --- | --- |
| CI 与 CD | 分属不同平台，接口与字段口径各自独立。CI = 企业 CI 平台（`pipeLine/list` + `job/runs`：构建号、结果/状态、耗时、流水线名、流水线类型（`pipeline.env`，CI 类：`CI` / `Feature-Build` / `Database-Modification`）、子系统、项目/仓库、分支、提交版本、触发方式、制品、失败原因）；CD = DOP 交付平台（部署单号、应用/版本、环境、发布批次、制品版本；三级结构与节点/日志为脱敏占位，不补真实字段口径） |
| CI 不展示的元素 | mock 的 `job/runs` 未返回 commit 标题、节点执行结果与日志接口，CI 页签不展示这些元素；详情「平台 ↗」取 `triggerInfo.url` |
| 测试发版 | 走 DOP 交付平台 · 发布管理-测试发版记录（`dop-odo`）；单号即 `applyId`（展示前 8 位）；子系统取 `getDeployDetail.subSystemInfo.code`（列表只显示值、详情标签「子系统」）；状态由 `deployStatusFlag`（0~8）派生，文案取 `deployStatus`；发版类型取行内 `deployType`（`01` 紧急 / `02` 常规）；部署类型取行内 `releaseTypeId`（`choose_package` 制品晋级 / `choose_branch` 分支发版 / `branch_promotion_mix` 分支晋级混合）；计划字段展示为「计划上线日期」（`planDate`）；申请人取行内 `userName`，列表页脚显式显示「申请人 姓名」；发布内容类型取 `releaseContent.deployTypeEntities` 映射字典名（功能发布 / 缺陷修复 / 功能回退） |
| 反推触发参数 | 主来源 `FDOP1701 flowData.params`（申请侧）；辅以 `validateNumber → getParams` 构建侧 7 项 `NameValue[]`（保留 `selectd`）。两侧 `deployEnv`（U8/SIT vs CI）/ `branch`（`release_*` vs `master`）口径不同，界面明示差异；归档 params 为空时回退到 deploy 字段 + 构建参数，回退 `module` 取 `getParams.moduleName`，不按 repo 猜测 |
| 关联构建号 | 无构建号（`validateNumber` 未命中）时展示空态，不伪造参数 |
| 权限 | 列表由各平台按当前 IAM 身份过滤后返回；工作台不做仓库级二次筛选，只透传身份与查询条件（测试发版时间窗必填、≤90 天） |
| 日志 | 仅 CD 页签保留节点/实例日志全文，滚动到底部自动续载（每段 60 行），并提供全屏查看器；CI 接口无日志字段，不展示合成日志 |
| 回滚点 | 本期不做 |
| 写操作 | 流水线页签不提供重跑、终止、发布、回滚；测试发版页签只提供「带入新发版草稿」「解释触发参数」，仅填入对话草稿箱不自动发送；发起测试发版（P064V1 / FDOP1701 写接口）须用户确认后由 AI 执行 |

## CD 层级模型

```
部署任务（DEP-2026-0870）
└── 子部署任务（批次一 / 批次二 / 批次三）   可折叠，进入时默认展开批次一
    └── 分组（分组一 / 分组二）             可折叠，默认展开
        └── 实例                            虚拟机显示 IP；容器实例显示 Pod 名
```

- 列表页：每条部署任务显示子任务进度条与规模摘要（`N 子任务 · M 分组 · K 台`）
- 详情页：子部署任务折叠，分组可折叠（默认展开），实例平铺
- 实例行：主标识（IP 或 Pod 名）· 耗时；下方是行内步骤流水线，节点着色表达该实例的步骤状态
- 容器实例行：Pod 名 + 「容器」标识 + 耗时；下方同样是行内步骤流水线
- 步骤流水线内嵌在 IP 行的正下方，常驻显示：只画节点状态圆点，节点之间用横线连接
- 节点名、耗时与英文术语（如 下载部署包 / 8s / download）在鼠标悬停该节点时浮出

## 全屏日志查看器

| 能力 | 行为 |
| --- | --- |
| 上下文条 | CD：系统 · 环境 · 发布批次 · 分组 · 服务器（IP）或容器实例（Pod / 命名空间 / 副本）；CI：系统 · 流水线 · 分支 · 提交版本 · 节点 |
| 搜索 | 实时过滤 + 黄底高亮，显示「显示 X / Y 行 · 命中 N」 |
| 级别过滤 | 全部 / 只看 ERROR / 只看 WARN，与搜索取交集 |
| 步骤侧栏 | 点击步骤定位日志；失败步骤跳到 ERROR 行并高亮 |
| 字号 | 14.5px，行距 1.9 |
| 关闭 | `Esc` 或右上角「✕ 关闭（Esc）」 |

## 交互清单

| 动作 | 结果 |
| --- | --- |
| CI / CD / 测试发版页签切换 | 切换平台、字段口径、数据源与外链域名 |
| 系统 / 子系统 / 环境下拉（CD） | 按维度过滤列表；选择上层维度后下层选项级联收敛，改上层时自动清掉不再可选的下层值 |
| 系统 / 子系统下拉（CI） | 按系统、子系统过滤 CI 聚合列表；状态胶囊按成功 / 失败 / 运行中过滤 |
| 测试发版查询下拉 | 按系统、子系统、部署环境、发版类型、申请人、申请日期过滤；状态胶囊按部署状态过滤 |
| 测试发版申请时间窗 | 切换近 30 天 / 近 90 天（对齐 getdeploy 时间窗约束） |
| 点击 CI 卡片 | 进入该流水线的历史构建记录；再点单条构建查看单次构建详情（字段 + 构建过程步骤 + 失败原因） |
| 点击 CD 卡片 | 进入 CD 详情：三级结构（子任务 / 分组 / 实例）+ 步骤流水线 + 日志全文 |
| 点击发版记录卡片 | 进入测试发版详情：基本信息 + 发版流程 + 触发参数反推 + 发布内容 |
| 点击 CD 子任务 / 分组 / 实例 | 逐层展开或选中，日志区切换到对应目标；选中失败实例后自动定位 ERROR 行 |
| 悬停流水线节点 | 浮出该节点名称、耗时与英文术语；失败节点额外标注「失败」 |
| 点击流水线节点 | 让下方日志定位到该步骤 |
| CD 日志区滚动到底部 | 自动加载下一段 60 行，计数显示「已加载 X / 全部 Y 行」 |
| 点击「⛶ 全屏」 | 打开全屏日志查看器（搜索高亮 / 级别过滤 / 步骤侧栏，`Esc` 关闭） |
| 带入新发版草稿 / 解释触发参数 | 只把带参数上下文的提示词填入对话草稿箱，不自动发送 |
| 发起构建排查 / 发起构建失败排查 / 发起部署失败排查 / 解释日志（CD） | 只把上下文填入对话草稿箱，不自动发送 |
| 平台 ↗ | CI 取构建 `triggerInfo.url`；CD / 测试发版按各自域名与路径拼接（DOP 外链模板待确认） |

## 预览图

| CI 列表 | CI 详情 |
| --- | --- |
| ![CI 列表](./preview/ci_list.png) | ![CI 详情](./preview/ci_detail.png) |

| CD 列表 | CD 详情 |
| --- | --- |
| ![CD 列表](./preview/cd_list.png) | ![CD 详情](./preview/cd_detail.png) |

| 测试发版列表 | 测试发版详情 |
| --- | --- |
| ![测试发版列表](./preview/release_list.png) | ![测试发版详情](./preview/release_detail.png) |

| 行内步骤流水线（虚拟机） | 行内步骤流水线（容器） |
| --- | --- |
| ![VM 步骤](./preview/cd_vmflow.png) | ![容器步骤](./preview/cd_podflow.png) |

| 容器实例 | 失败自动定位 |
| --- | --- |
| ![容器实例](./preview/cd_pods.png) | ![失败定位](./preview/cd_fail_log.png) |

| 全屏入口 | 全屏（容器实例） |
| --- | --- |
| ![全屏入口](./preview/cd_fullscreen_btn.png) | ![全屏容器](./preview/cd_fullscreen_pod.png) |

| 全屏搜索高亮 | 全屏级别过滤 |
| --- | --- |
| ![搜索高亮](./preview/cd_fs_search.png) | ![级别过滤](./preview/cd_fs_level.png) |

## 数据与脱敏

**CD 页签不再内嵌任何数据**：部署任务、批次、分组、实例、步骤与节点耗时一律由接口返回，本地联调用 [`mock-server/`](./mock-server/) 提供同形状的样例数据（脱敏占位：人员 `示例用户N`、工号 `ex000N`、域名 `*.corp.example`，不含真实企业名称、真实域名、凭据或本机路径）。CI 与测试发版两个页签目前仍是页内演示占位数据（尚未接接口）。

mock 服务返回 `{ code, message, data }` 信封；页面侧做了信封解包与分页壳兼容（`records` / `list` / `rows` / `content` / `items`）。mock 数据由 [`mock-server/extract-mock.mjs`](./mock-server/extract-mock.mjs) 从原型页内嵌数据一次性抽出，此后以 `mock-server/data/*.json` 为准。

字段名与结构对齐 `mock-server/data` 实测：

- **CI**：`pipeline.json`（`jenkinsName` → 流水线名、`subSystemCode` → 子系统（列表只显示值、详情标签「子系统」）、`env` → 流水线类型（`CI` / `Feature-Build` / `Database-Modification`，字典来自 `pipelineEnvironment.json`）、`id` → `job/runs` 的 `lineId`）+ `runs.json` 行（`buildNum`、`result`、`state`、`triggerInfo.content/url`、`startTime`、`durationInMillis`、`gitBranchName`、`gitCommitId`、`artifacts[]`、`foundFailureCauses[]`）。样例值域与 mock 一致：`result` 仅 `SUCCESS`/`FAILURE`，`state` 均为 `FINISHED`，`branch` 均为 `master`；流水线类型 3 条 `CI`、1 条 `Database-Modification` 为字典值域演示（mock 当前 CI 流水线 `env` 均为 `CI`）；不展示 mock 无字段支撑的 commit 标题、节点执行结果与日志。
- **测试发版**：`deploy.json` 行（`applyId`、`componentName`、`deployEnv`、`deployType`、`releaseTypeId`、`deployStatus`、`deployStatusFlag`、`deployVersion`、`codeSub`、`codeBase`、`applyUser`、`userName`、`applyTime`、`planDate`）+ `getDeployDetail.subSystemInfo.code`（子系统；mock 10 条与 `componentName` 相同，原型脱敏为独立编码；列表只显示值、详情标签「子系统」）+ `getParams` 7 项 `NameValue[]`（保留 `selectd` 拼写；样例 `userName`/`sysChangeIds` 为空、`moduleName=mall-points`、`branchName=master`、`deployEnv=CI`）+ `flowData.params` 对象（`moduleName`/`sysChangeIds`，样例仅 1/5 条非空）+ `ReleaseDeployContentInfo`（`deployTypeEntities`、`functionContents[].systemChanges[]` 含 `code/summary/storyCode`、`defectRepairs[]`）。样例值域与 mock 一致：状态仅 待打包(`0`)/部署成功(`3`)，环境 U8/SIT，发版类型 `deployType="02"` →「常规」（`01` 紧急 渲染路径已实现，mock 无样本），部署类型覆盖 `choose_package`→制品晋级、`choose_branch`→分支发版、`branch_promotion_mix`→分支晋级混合（mock 分布 7/2/1），发布内容类型均为 `function_release` →「功能发布」，`defectRepairs` 全空；`deployVersion` 为 `null` 时显示「待打包生成」。
- **已知 mock 静态数据限制**：`flowData.json` 的 10 条记录与 `deploy.json` 的 10 条 `applyId` 无交集且 9/10 `params` 为空；`deploy.json` 申请时间均在 2025-09-03，直连 mock 时 `getdeploy` 时间窗需锚定该日期（否则「近 30/90 天」查不到数据，跨度 >90 天会报错）；mock `deploy.json` 全部为 `deployType="02"`，无「紧急(`01`)」样本。

## 待定项

CI 平台与 DOP 交付平台的具体接口路径、IAM 身份透传方式、CI 是否存在节点/日志接口、日志全文的分页协议与体积上限、部署目标类型（虚拟机 / 容器实例）枚举、流水线与部署单到需求/故事的关联字段、测试发版参数两侧口径的统一方式、发起测试发版写链路（P064V1 / FDOP1701）暂未定稿，待需求设计定稿后写入数据契约。

已决策：CD 字段口径按 dop-cds 实测接口补齐，CD 页签数据改由接口获取（①~④ + 字典接口），本地联调经 `mock-server/`；步骤名取 ③ `jobLog.displayName`、耗时与结果取 ④ `durationInTime` / `nodeResult`；`deployType` 码表 `01` 紧急 / `02` 常规；部署类型按 `releaseTypeId` 映射（`choose_package` 制品晋级 / `choose_branch` 分支发版 / `branch_promotion_mix` 分支晋级混合，依据 mock 取值，待后端确认编码口径）；计划字段统一称「计划上线日期」。样例是否增加演示态（部署失败 / 紧急 / 缺陷修复等）待定。

已知取舍：CD 列表卡片上的「N 批次 · M 台」需要 ② 与 ③ 才能统计，当前由前端在列表加载后并发补齐（并发上限 4），属 N+1 取数；生产上应由 ① 直接返回批次数 / 实例数字段，或由 BFF 聚合，避免逐任务下钻。
