# 技能维护与更新策略

本文档仅用于维护本仓库中的 `vue3-engineering-best-practices` 技能，不随技能包分发给消费项目。消费项目应沿用各自的包管理器、类型检查、lint 和测试命令。

维护 Vue 3 工程指导时，区分框架语义、技能的默认组织方式和项目特有约束。同步检查入口、领域文档、可执行示例以及正反两类评测用例。

## 更新节奏

| 时机 | 动作 |
|------|------|
| Vue、Pinia、VueUse 发布重要版本 | 检查版本兼容性表、受影响 reference、示例代码 |
| 每季度 | 复查官方文档链接、API 版本门槛、安全审计警告 |
| 新增或大改 reference | 增加或更新 golden case，覆盖期望行为 |
| 发布前 | 运行结构校验脚本、内链锚点校验和示例测试 |

## 版本核对记录

以下是 **2026-12-16** 核对的发布和包元数据快照。已测试的组合以本仓库 lockfile 和测试记录为准。面向业务项目的 API 下限与补丁说明见[版本与补丁差异](../skills/vue3-engineering-best-practices/reference/engineering/version-compatibility.md)。

| 包/渠道 | 核对结果 | 使用边界 |
|---|---|---|
| Vue latest | 3.5.47 | 与 `@vue/compiler-sfc` 同版本验证 |
| Vue rc | 3.6.0-rc.19 | 预发布；Vapor/迁移不套用为稳定规范 |
| Pinia latest | 4.1.0，ESM 导出 | peer Vue `^3.5.11`、`@vue/devtools-api ^8.2.1`；TypeScript 可选 peer `>=5.6.0` |

来源：[Vue dist-tags](https://registry.npmjs.org/-/package/vue/dist-tags)、[Vue release](https://github.com/vuejs/core/releases/tag/v3.5.47)、[Pinia 4.1.0 包元数据](https://registry.npmjs.org/pinia/4.1.0)。

## 发布前检查清单

在仓库根目录执行以下验证：

- [ ] `npm ci --ignore-scripts` 后运行 `npm test`。检查结构、Markdown 代码块与内链锚点、资料索引完整性、Golden 输入和预期配对，并在锁定的 Vue 版本下运行选定示例。记录失败和未运行的项目。
- [ ] 更新稳定基线时一并修改 Vue、`@vue/compiler-sfc`、lockfile、[SKILL.md](../skills/vue3-engineering-best-practices/SKILL.md) 和[版本兼容性](../skills/vue3-engineering-best-practices/reference/engineering/version-compatibility.md)。核对变更记录，新增可复现的行为断言。
- [ ] `npm test` 会用 `vue-tsc` 严格检查选定示例和临时消费方，包含 `exactOptionalPropertyTypes`。另在目标项目验证公开类型、完整构建和浏览器交互。Agent 输出按下方清单单独记录。
- [ ] 检查 [SKILL.md](../skills/vue3-engineering-best-practices/SKILL.md#资料索引与按需查阅) 中的每条说明仍与正文相符。`npm test` 对照实际文件检查索引漏项、重复项和路径。
- [ ] 检查新增示例符合[安全边界](../skills/vue3-engineering-best-practices/reference/engineering/security-boundaries.md)，不包含远程脚本注入、未校验外部 URL、隐式执行第三方内容或 SSR 全局单例等高风险模式。
- [ ] 对示例中的“GOOD / 生产级”代码做行为复核：请求次数、初始化时序、竞态、清理是否真的正确。
- [ ] 用 golden cases 手动验证 agent 输出是否仍符合期望；同时记录 pass/fail，而不只是“看起来对”。
- [ ] 确认技能目录名、frontmatter、双语 README、测试和 Marketplace 入口一致。独立分发渠道需单独验证新标识与版本。
- [ ] 确认示例中的内部项目名称、内部模块、密钥/加密工具引用已脱敏或获得授权。

## Golden Cases 使用方式

Golden cases 存放在 [evals/vue3-engineering-best-practices/](../evals/vue3-engineering-best-practices/README.md)，是独立于技能分发包的回归验证样例。每个 case 包含：

- `*.input.*`：提供输入代码或架构需求，包含无需修改的对照组。
- `*.expected.md`：期望 agent 满足的行为清单。

升级 skill 后，用相同提示词让 agent 处理 input，再对照 expected checklist。建议按“通过/不通过”逐项记录；若输出偏离，优先调整 reference 或 golden expected，让规则和预期保持一致。

每次记录：skill 版本/工作区 revision、模型和版本、目标 Vue/工具链、完整提示词、输出文件、各检查项 pass/fail 与证据。正确性项和“不引入无关重构”项应全部通过；未执行记为 not-run，不能记为通过。不用一个总分掩盖编译失败或行为错误。

同时抽查小项目、存量模块、跨域依赖、组件拆分、常规 SFC 和简单组件。一次只改变一个条件，记录应改变和应保持的部分。比如 [placement-scope](../evals/vue3-engineering-best-practices/placement-scope.expected.md) 中，共享一份状态只改变调用位置和次数。第二页直接复用才改变文件范围。[private-child](../evals/vue3-engineering-best-practices/private-child.expected.md) 则区分复用整个组件和只复用其私有逻辑。

## 示例维护

- 入口说明默认行为，reference 维护通用规范。示例只说明一项原则，较长的可执行片段放到 `examples/` 按需读取。避免从示例推导业务要求或附加分层。
- 示例代码块如果标为“GOOD / 生产级”，必须能通过行为复核；不确定时标注“示意代码”，不要标“生产级”。
- 默认示例使用现行目录和命名。Golden 输入可以保留真实的旧目录，评分时应检查是否尊重存量约定。
- 变更步骤或路径时，同步检查入口表、专题文档、正例和评分清单。测试覆盖部分示例的调用顺序、清理位置和懒加载入口，不能据此推断不同会话的输出稳定性。

## 版本策略

2.0.0 更改技能安装标识并增加项目、模块、页面和组件的工程规范。沿用 11 步框架，顶部编译宏（第 1–4 步）连续排在 `inject` 之前；第 7 步获取环境与实例依赖，第 8 步按职责组织功能和协调。提取文件本身不再改变调用步骤。升级技能不要求迁移已有项目目录。

| 类型 | 使用场景 |
|------|----------|
| patch | 修正错别字、链接、轻微表述、示例小 bug |
| minor | 新增 reference、golden case、维护策略、重要最佳实践 |
| major | 改变核心组织模式、废弃原有约定、要求用户显著迁移 |
