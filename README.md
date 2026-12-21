# 交付（CICD）域 · DSH 工作台页面原型

小原 Work（XiaoYuan Work）DSH 工作台「交付（CICD）」域的交互与视觉原型。

> 状态：设计原型（代拟，待定）。非生产代码，非企业接入或业务验收证明。

## 本次变更内容

| 变更 | 说明 |
| --- | --- |
| 新增 统一三维下拉筛选 | CI / CD / 测试发版三个页签的筛选统一为「系统 / 子系统 / 环境」三个下拉框，替换原有的「数据来源」说明行、状态分段控件与测试发版的环境分段控件 |
| 新增 筛选级联收敛 | 选择系统后，子系统与环境下拉只保留该系统下的可选值；改上层维度时自动清掉不再可选的下层值 |
| 调整 维度字段口径 | CI 取 `project` 前缀作系统、`subSystemCode` 作子系统、`env` 作环境；CD 取部署任务的 `system` / `subSystemCode` / `env`；测试发版取 `systemName` / `subSystemCode` / `deployEnv` |
| 调整 卡片维度展示 | CI 卡片新增环境标签，CD 卡片新增子系统编码，便于与筛选条件对照 |
| 新增 测试发版页签 | 列表 / 详情、触发参数反推（FDOP1701 归档 params + 构建侧 getParams）、发布内容与草稿动作；字段对齐 `mock-server/data/deploy.json` |
| 对齐 CI 字段口径 | 卡片与详情改为 `pipeLine/list` + `job/runs` 实际返回字段，新增子系统、流水线类型、制品与失败原因；不展示无字段支撑的标题 / 节点 / 日志 |
| 新增 全屏日志查看器 | 日志区右上角「⛶ 全屏」按钮，打开覆盖视口的全屏日志，显示**完整**日志（不受抽屉 60 行分页限制），按 `Esc` 或右上角关闭 |
| 新增 全屏上下文条 | 全屏顶部标明当前日志属于哪个系统 / 环境 / 发布批次 / 分组 / 服务器；容器实例改为标明命名空间与副本，CI 侧标明流水线 / 分支 / 提交版本 / 节点 |
| 新增 搜索与高亮 | 全屏工具栏搜索框，实时过滤并黄底高亮命中片段，计数显示「显示 X / Y 行 · 命中 N」；与级别过滤取交集 |
| 新增 级别过滤 | 全屏工具栏提供 `全部` / `只看 ERROR` / `只看 WARN` 三档 |
| 新增 步骤流水线侧栏 | 全屏左侧保留部署步骤（CD）或流水线节点（CI），点击任一步骤日志即定位到该步骤；失败步骤直接跳到 ERROR 行并高亮侧栏项 |
| 调整 全屏字号 | 全屏日志字号 10.5px → **14.5px**，行距 1.7 → 1.9，列间距同步放大 |
| 修复 步骤耗时显示 `undefined` | 步骤表抽取为常量时丢失 `duration` 字段，导致成功实例的步骤耗时渲染为 `undefined`；已补回 vm / pod 两套耗时 |
| 修复 步骤浮层无法交互 | 浮层原本挂在图标内且有 6px 间隙，鼠标移向浮层即触发收起；浮层改为服务器行的子元素并仅由**行尾图标点击固定展开**（再次点击收起，选中其他行自动收起） |
| 修复 浮层固定无效 | 固定时把 `flow-open` 加在了按钮上，而样式规则作用于行，改为加到所在行 |
| 修复 全屏正文发暗 | 全屏渲染时日志行未包在 `.log-box` 内，丢失颜色与字号继承，已补回包裹层 |
| 新增 容器云实例 | 部署目标区分 `vm`（有 IP）与 `pod`（无 IP）：Pod 名 + 「容器」标识，第二行为命名空间 / 副本 / 镜像 / 重启次数，步骤为容器语义（拉取镜像 → 应用清单 → 滚动更新 → 就绪探针 → 流量切换） |
| 新增 分组折叠开关 | 分组可折叠且**默认展开**；子部署任务默认展开批次一 |
| 新增 失败实例定位 | 失败子部署任务提供「定位失败实例」入口，定位后日志自动滚动到出错步骤（ERROR 行） |
| 修复 重绘后滚动跳回顶部 | 重绘前记录滚动位置、重绘后恢复，抽屉与日志区滚动均不再跳回顶部 |

更早的变更见 [CHANGELOG.md](./CHANGELOG.md)。

## 打开方式

用浏览器直接打开 [`dsh_v2_cicd.html`](./dsh_v2_cicd.html)。单文件、零外部依赖、零网络请求、零构建步骤。

页面打开后默认停在右侧工作台的「交付（CICD）」页签。支持 URL 参数直达，便于评审与截图：

- `?tab=ci|cd|release` 指定二级页签
- `?view=detail&id=<构建号或 applyId 或 CD 单号>` 直达详情（CI 如 `?tab=ci&view=detail&id=328`；测试发版用完整 `applyId` 如 `?tab=release&view=detail&id=9b2e5d7c1a3f4e608b7d9c1e3a5f7b02`）
- `?sys=<系统>&sub=<子系统>&env=<环境>&window=30d|90d` 预设筛选条件（`window` 取 `30d` / `90d`，对应 `getdeploy` 申请时间跨度上限）

## 能力概览

| 能力 | 说明 |
| --- | --- |
| 双平台 | CI 与 CD 分属不同平台，接口与字段口径各自独立；平台名与外链域名分开配置 |
| 权限口径 | 列表由各平台按当前 IAM 身份过滤后返回；工作台不另设权限口径，系统 / 子系统 / 环境筛选条件一并透传给平台 |
| 日志全文 | 取全文，滚动到底部自动续载（每段 60 行），节点/实例行标出总行数；CI 接口无日志字段，不展示合成日志 |
| CD 三级结构 | 部署任务 → 子部署任务 → 分组 → 服务器实例；分组可折叠且默认展开，批次一默认展开 |
| 步骤流水线 | 行尾 `≡` 图标点击固定展开，按流水线形态展示该实例的部署步骤，点击步骤可让日志定位到该步骤 |
| 失败定位 | 失败子部署任务提供「定位失败实例」入口，定位后日志自动滚动到出错步骤（ERROR 行） |
| 容器云 | 无 IP 的容器实例单独呈现：Pod 名 + 容器标识，步骤为容器语义 |
| 交互保持 | 点击批次、分组、实例触发重绘后，滚动位置不跳回顶部 |
| 测试发版 | 走 DOP 交付平台 · 发布管理-测试发版记录（`dop-odo`）；单号即 `applyId`（展示前 8 位）；状态由 `deployStatusFlag`（0~8）派生，文案取 `deployStatus`；发版类型取 `deployType`（`01` 紧急 / `02` 常规）；部署类型取 `releaseTypeId`（制品晋级 / 分支发版 / 分支晋级混合）；计划字段展示为「计划上线日期」；申请人取 `userName` |
| 只读边界 | 不提供重跑、终止、发布与回滚；「排查」「解释」只把上下文填入对话草稿箱 |

## 页面结构

| 区块 | 内容 |
| --- | --- |
| 二级页签 | `CI 持续集成` / `CD 持续交付` / `测试发版` |
| 筛选条 | 系统 / 子系统 / 环境三个下拉框，三个页签同一口径；选项随上层选择级联收敛；测试发版另有申请时间窗（近 30 天 / 近 90 天，接口上限 90 天） |
| 身份说明带 | 列表由平台按当前 IAM 身份过滤后返回，工作台只透传身份 |
| 流水线卡片 | CI：构建号、结果、耗时、流水线名、子系统（只显示值，无字段名）、流水线类型（`CI` / `Feature-Build` / `Database-Modification`）、项目/仓库、分支、提交版本、开始时间、触发方式、制品数；CD：编号、状态、耗时、标题、子任务进度条、规模摘要（子任务 / 分组 / 实例数）、触发人与时间 |
| 发版记录卡片 | 单号（`applyId` 前 8 位）、状态、子系统组件、子系统（只显示值，无字段名）、代码库分支（`codeSub`）、部署环境、发版类型（常规/紧急）、部署类型（制品晋级/分支发版/分支晋级混合）、部署版本、4 阶段流程条、申请人（`userName`，页脚显示「申请人 姓名」）、构建号与计划上线日期 |
| 构建/部署详情 | CI：10 项基本信息（含「子系统」「流水线类型」）+ 构建产物（`artifacts[]`）+ 失败原因（`foundFailureCauses[]`）；CD：部署任务 → 子部署任务 → 分组 → 服务器/容器实例，步骤流水线与节点/实例日志全文（滚动翻页、全屏） |
| 测试发版详情 | 12 项基本信息（含「子系统」、代码库分支、发版类型、部署类型、计划上线日期）+ 4 阶段发版流程 + 触发参数反推（流程归档 params / 流水线构建参数 `NameValue[]` 双来源）+ 发布内容（`functionContents[].systemChanges[]` / `defectRepairs[]`）+ 草稿动作 |

## 设计口径

| 项 | 结论 |
| --- | --- |
| CI 与 CD | 分属不同平台，接口与字段口径各自独立。CI = 企业 CI 平台（`pipeLine/list` + `job/runs`：构建号、结果/状态、耗时、流水线名、流水线类型（`pipeline.env`，CI 类：`CI` / `Feature-Build` / `Database-Modification`）、子系统、项目/仓库、分支、提交版本、触发方式、制品、失败原因）；CD = DOP 交付平台（部署单号、应用/版本、环境、发布批次、制品版本；三级结构与节点/日志为脱敏占位，不补真实字段口径） |
| CI 不展示的元素 | mock 的 `job/runs` 未返回 commit 标题、节点执行结果与日志接口，CI 页签不展示这些元素；详情「平台 ↗」取 `triggerInfo.url` |
| 测试发版 | 走 DOP 交付平台 · 发布管理-测试发版记录（`dop-odo`）；单号即 `applyId`（展示前 8 位）；子系统取 `getDeployDetail.subSystemInfo.code`（列表只显示值、详情标签「子系统」）；状态由 `deployStatusFlag`（0~8）派生，文案取 `deployStatus`；发版类型取行内 `deployType`（`01` 紧急 / `02` 常规）；部署类型取行内 `releaseTypeId`（`choose_package` 制品晋级 / `choose_branch` 分支发版 / `branch_promotion_mix` 分支晋级混合）；计划字段展示为「计划上线日期」（`planDate`）；申请人取行内 `userName`，列表页脚显式显示「申请人 姓名」；发布内容类型取 `releaseContent.deployTypeEntities` 映射字典名（功能发布 / 缺陷修复 / 功能回退） |
| 反推触发参数 | 主来源 `FDOP1701 flowData.params`（申请侧）；辅以 `validateNumber → getParams` 构建侧 7 项 `NameValue[]`（保留 `selectd`）。两侧 `deployEnv`（U8/SIT vs CI）/ `branch`（`release_*` vs `master`）口径不同，界面明示差异；归档 params 为空时回退到 deploy 字段 + 构建参数，回退 `module` 取 `getParams.moduleName`，不按 repo 猜测 |
| 关联构建号 | 无构建号（`validateNumber` 未命中）时展示空态，不伪造参数 |
| 权限 | 列表由各平台按当前 IAM 身份过滤后返回；工作台不另设权限口径，系统 / 子系统 / 环境筛选条件一并透传（测试发版时间窗必填、≤90 天） |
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
- 实例行：状态图标 · 主标识（IP 或 Pod 名）· 耗时；第二行是实例名 / 可用区 / 系统 / 开始时间 / 日志行数
- 容器实例行：Pod 名 + 「容器」标识；第二行是命名空间 / 副本序号 / 镜像标签 / 重启次数
- 步骤面板为行的子元素，仅点击行尾 `≡` 图标固定展开
- 每个步骤同时展示中文名、耗时与英文术语（如 下载部署包 / 8s / download）

## 全屏日志查看器

| 能力 | 行为 |
| --- | --- |
| 上下文条 | CD：系统 · 环境 · 发布批次 · 分组 · 服务器（IP / 实例名 / 可用区）或容器实例（Pod / 命名空间 / 副本）；CI：系统 · 流水线 · 分支 · 提交版本 · 节点 |
| 搜索 | 实时过滤 + 黄底高亮，显示「显示 X / Y 行 · 命中 N」 |
| 级别过滤 | 全部 / 只看 ERROR / 只看 WARN，与搜索取交集 |
| 步骤侧栏 | 点击步骤定位日志；失败步骤跳到 ERROR 行并高亮 |
| 字号 | 14.5px，行距 1.9 |
| 关闭 | `Esc` 或右上角「✕ 关闭（Esc）」 |

## 交互清单

| 动作 | 结果 |
| --- | --- |
| CI / CD / 测试发版页签切换 | 切换平台、字段口径、数据源与外链域名 |
| 系统 / 子系统 / 环境下拉 | 按维度过滤列表；选择上层维度后下层选项级联收敛，改上层时自动清掉不再可选的下层值 |
| 测试发版申请时间窗 | 切换近 30 天 / 近 90 天（对齐 getdeploy 时间窗约束） |
| 点击 CI 卡片 | 进入 CI 详情：基本信息 + 构建产物 + 失败原因 |
| 点击 CD 卡片 | 进入 CD 详情：三级结构（子任务 / 分组 / 实例）+ 步骤流水线 + 日志全文 |
| 点击发版记录卡片 | 进入测试发版详情：基本信息 + 发版流程 + 触发参数反推 + 发布内容 |
| 点击 CD 子任务 / 分组 / 实例 | 逐层展开或选中，日志区切换到对应目标；选中失败实例后自动定位 ERROR 行 |
| 点击行尾 `≡` 图标 | 固定展开该实例的步骤流水线；再次点击收起，选中其他行自动收起 |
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

| 步骤流水线（虚拟机） | 步骤流水线（容器） |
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

页面内全部为演示占位数据：人员为 `示例用户N`，工号为 `ex000N`，测试发版 `applyId` 为 32 位 hex 形态的占位串（界面展示前 8 位），域名为 `*.corp.example`，不含真实企业名称、真实域名、工号、凭据或本机路径。CD 的部署任务、子任务、分组、虚拟机 / 容器实例与日志均为脱敏占位，不代表真实接口字段口径。

字段名与结构对齐 `mock-server/data` 实测：

- **CI**：`pipeline.json`（`jenkinsName` → 流水线名、`subSystemCode` → 子系统（列表只显示值、详情标签「子系统」）、`env` → 流水线类型（`CI` / `Feature-Build` / `Database-Modification`，字典来自 `pipelineEnvironment.json`）、`id` → `job/runs` 的 `lineId`）+ `runs.json` 行（`buildNum`、`result`、`state`、`triggerInfo.content/url`、`startTime`、`durationInMillis`、`gitBranchName`、`gitCommitId`、`artifacts[]`、`foundFailureCauses[]`）。样例值域与 mock 一致：`result` 仅 `SUCCESS`/`FAILURE`，`state` 均为 `FINISHED`，`branch` 均为 `master`；流水线类型 3 条 `CI`、1 条 `Database-Modification` 为字典值域演示（mock 当前 CI 流水线 `env` 均为 `CI`）；不展示 mock 无字段支撑的 commit 标题、节点执行结果与日志。
- **测试发版**：`deploy.json` 行（`applyId`、`componentName`、`deployEnv`、`deployType`、`releaseTypeId`、`deployStatus`、`deployStatusFlag`、`deployVersion`、`codeSub`、`codeBase`、`applyUser`、`userName`、`applyTime`、`planDate`）+ `getDeployDetail.subSystemInfo.code`（子系统；mock 10 条与 `componentName` 相同，原型脱敏为独立编码；列表只显示值、详情标签「子系统」）+ `getParams` 7 项 `NameValue[]`（保留 `selectd` 拼写；样例 `userName`/`sysChangeIds` 为空、`moduleName=mall-points`、`branchName=master`、`deployEnv=CI`）+ `flowData.params` 对象（`moduleName`/`sysChangeIds`，样例仅 1/5 条非空）+ `ReleaseDeployContentInfo`（`deployTypeEntities`、`functionContents[].systemChanges[]` 含 `code/summary/storyCode`、`defectRepairs[]`）。样例值域与 mock 一致：状态仅 待打包(`0`)/部署成功(`3`)，环境 U8/SIT，发版类型 `deployType="02"` →「常规」（`01` 紧急 渲染路径已实现，mock 无样本），部署类型覆盖 `choose_package`→制品晋级、`choose_branch`→分支发版、`branch_promotion_mix`→分支晋级混合（mock 分布 7/2/1），发布内容类型均为 `function_release` →「功能发布」，`defectRepairs` 全空；`deployVersion` 为 `null` 时显示「待打包生成」。
- **已知 mock 静态数据限制**：`flowData.json` 的 10 条记录与 `deploy.json` 的 10 条 `applyId` 无交集且 9/10 `params` 为空；`deploy.json` 申请时间均在 2025-09-03，直连 mock 时 `getdeploy` 时间窗需锚定该日期（否则「近 30/90 天」查不到数据，跨度 >90 天会报错）；mock `deploy.json` 全部为 `deployType="02"`，无「紧急(`01`)」样本。

## 待定项

CI 平台与 DOP 交付平台的具体接口路径、IAM 身份透传方式、CI 是否存在节点/日志接口、日志全文的分页协议与体积上限、部署目标类型（虚拟机 / 容器实例）枚举、流水线与部署单到需求/故事的关联字段、测试发版参数两侧口径的统一方式、发起测试发版写链路（P064V1 / FDOP1701）暂未定稿，待需求设计定稿后写入数据契约。

已决策：CD 字段口径暂不补，CD 页签保持脱敏占位（三级结构、步骤流水线与日志均为演示数据）；`deployType` 码表 `01` 紧急 / `02` 常规；部署类型按 `releaseTypeId` 映射（`choose_package` 制品晋级 / `choose_branch` 分支发版 / `branch_promotion_mix` 分支晋级混合，依据 mock 取值，待后端确认编码口径）；计划字段统一称「计划上线日期」。样例是否增加演示态（部署失败 / 紧急 / 缺陷修复等）待定。
