# acan-skills

[![skills.sh](https://skills.sh/b/acanzaima/skills)](https://skills.sh/acanzaima/skills)

acan 的 Agent Skills。

> [English](README.en.md)

## Vue 3 工程最佳实践

[vue3-engineering-best-practices](skills/vue3-engineering-best-practices/SKILL.md) · **2.0.0** · Vue 3.3+、Composition API、TypeScript

指导 AI 写出阅读路径可预测的 Vue 3 代码。评审常规 SFC 时，只读第 1–10 步就能了解接口、依赖、功能和联动。第 8 步用简短注释和解构列出功能，沿调用跳到第 11 步的局部实现或外部文件。单个派生值也随所属功能实现。名称以业务语义清楚、符合项目惯例为准。

资源 API 和 Store 默认放在所属模块根下。其他实现按直接使用方就近放置，状态由实际负责写入和清理的实例持有。例如两个子组件可以复用同一个选择函数，各自持有选中值。需要显示同一份选择时，由共同父级持有一次。存量项目沿用现有约束，局部修复不附带目录迁移。

| 任务 | 参考 |
|---|---|
| 查看单模块、多模块懒加载与组件库的完整路径 | [目录与导入示例](skills/vue3-engineering-best-practices/examples/architecture/layouts.md) |
| 选择项目根、模块根和共享范围 | [项目布局](skills/vue3-engineering-best-practices/reference/architecture/project-structure.md) |
| 确定文件职责、命名和内部顺序 | [文件约定](skills/vue3-engineering-best-practices/reference/architecture/file-conventions.md) |
| 划分模块、约束跨模块调用 | [模块边界](skills/vue3-engineering-best-practices/reference/architecture/module-boundaries.md)与[依赖方向](skills/vue3-engineering-best-practices/reference/architecture/dependency-direction.md) |
| 设计页面和子组件 | [页面组织](skills/vue3-engineering-best-practices/reference/architecture/page-organization.md)、[组件拆分](skills/vue3-engineering-best-practices/reference/components/component-design.md)与[状态归属](skills/vue3-engineering-best-practices/reference/state/state-ownership.md) |
| 编写与评审组件 | [11 步 SFC 顺序](skills/vue3-engineering-best-practices/reference/components/sfc-code-organization.md)与[组件公共 API](skills/vue3-engineering-best-practices/reference/components/component-api-design.md) |
| 对照同一职责的不同位置和验证方法 | [文件归属对照](skills/vue3-engineering-best-practices/examples/architecture/placement.md)、[测试策略](skills/vue3-engineering-best-practices/reference/engineering/testing-strategy.md)和[版本兼容性](skills/vue3-engineering-best-practices/reference/engineering/version-compatibility.md) |

按目录查看全部参考文档与示例见 [SKILL.md 资料索引](skills/vue3-engineering-best-practices/SKILL.md#资料索引与按需查阅)。

## 安装

首次安装推荐使用新名称。

```bash
npx skills add acanzaima/skills --skill vue3-engineering-best-practices
```

在本仓库根目录验证本地版本时，使用以下命令。

```bash
npx skills add . --skill vue3-engineering-best-practices
```

### 旧名称兼容

已有脚本或提示词依赖 `vue-composition-api-best-practices` 时，可保留旧命令。远程安装需要 GitHub 默认分支包含[兼容副本](skills/vue-composition-api-best-practices/SKILL.md)。

```bash
npx skills add acanzaima/skills --skill vue-composition-api-best-practices
```

两种名称安装相同版本的正文、参考资料和示例。按旧名称安装会保留旧目录、调用名和锁文件键，不会自动改名或回退到 1.x。**同一环境只需安装其中一个。**

本仓库用 `skills@1.11.0` 验证兼容行为。默认 `--list` 和 `--skill '*'` 只包含新入口，显式指定旧名称才选中兼容副本。若其他版本找不到旧名称，可用 `npx skills@1.11.0 add acanzaima/skills --skill vue-composition-api-best-practices`。

### Claude Code Marketplace

在 Marketplace 包含新版本后，先添加市场，再选择单独安装或安装合集，二者选一。

```text
/plugin marketplace add acanzaima/skills
/plugin install vue3-engineering-best-practices@acan-skills
```

合集的安装命令仍为 `/plugin install acan-skills-bundle@acan-skills`。单独插件与合集均使用新名称。旧名兼容仅针对 `npx skills`，ClawHub 等独立渠道以各自发布的标识和版本为准。

## 从 1.x 迁移

`vue-composition-api-best-practices` 从 2.0.0 起更名为 `vue3-engineering-best-practices`。如果暂时保留旧调用名，使用上面的[兼容命令](#旧名称兼容)。迁移到新名称时按以下步骤操作。

1. 安装新版本，确认客户端能识别新名称。更新项目规则、提示词和自动化中的显式调用。使用安装锁文件时，通过原有工具刷新并复核变更。
2. 自定义深链接从[技能入口](skills/vue3-engineering-best-practices/SKILL.md)重新定位。参考资料已按领域分组，原 Store 文档移至 `reference/state/pinia-best-practices.md`，重构示例移至 `examples/components/sfc-refactor.md`。
3. 确认新技能生效后，通过原安装渠道停用旧副本，避免重复加载。常规 SFC 仍采用 11 步，顶部编译宏（第 1–4 步）连续排在 `inject` 之前。第 7 步获取环境与实例依赖，第 8 步组织功能入口和跨功能协调。提取功能文件后保留调用位置。无需迁移业务代码。需要旧版时可查阅 [1.3.0 对应提交](https://github.com/acanzaima/skills/tree/69897aef0d8779a181f69b53d694a405224cb7b2)。

## 调用示例

```text
使用 vue3-engineering-best-practices 组织当前功能，遵循已有模块边界，按职责归属和使用范围确定文件位置。

使用 vue3-engineering-best-practices 评审当前变更，检查跨模块依赖、事件次数和 11 步顺序，只报告问题。
```

## 维护

只编辑 [`skills/vue3-engineering-best-practices/`](skills/vue3-engineering-best-practices/SKILL.md)。在仓库根目录使用 Node.js 22.20.0 或更高版本执行 `npm ci --ignore-scripts`。修改技能后运行 `npm run sync:legacy` 和 `npm test`，将生成的兼容副本与源文件一起提交。

自动检查涵盖副本一致性、CLI 安装、文档、内链、用例配对，以及选定示例的导入路径、声明顺序、类型、编译和行为。Agent 输出按[评审用例](evals/vue3-engineering-best-practices/README.md)单独评测，发布与版本维护流程见[维护策略](docs/maintaining.md)。
