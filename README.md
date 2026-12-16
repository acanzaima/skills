# acan-skills

[![skills.sh](https://skills.sh/b/acanzaima/skills)](https://skills.sh/acanzaima/skills)

acan 的 Agent skills。

> [English](README.en.md)

## 安装

```bash
npx skills add acanzaima/skills
```

### Claude Code Marketplace

Claude Code 用户的替代安装方式：

```bash
# Add marketplace
/plugin marketplace add acanzaima/skills

# Install all skills at once
/plugin install acan-skills-bundle@acan-skills

# Install individual skills
/plugin install vue-composition-api-best-practices@acan-skills
```

### Clawhub

Clawhub 用户的安装方式：

```bash
openclaw skills install vue-composition-api-best-practices
```

## 使用方式

为获得最可靠的结果，显式点名技能：

```
使用 vue-composition-api-best-practices 技能，<你的提示词>
```

如果客户端支持按名称调用，也可以直接选择 `vue-composition-api-best-practices`。只写 `use vue skill` 之类的模糊前缀时，触发取决于提示词与 description 的匹配程度，可能不够稳定。

### 按项目取用

常规 SFC 默认按 [11 步顺序](skills/vue-composition-api-best-practices/reference/sfc-code-organization.md) 编写、重构和评审。新项目也适用。读顶部就能定位输入、输出、依赖和功能入口，再按需展开实现。

- 只保留实际用到的步骤。简单、单一职责且没有独立副作用的组件可以直接组织代码。
- 模块明文规范和必要的初始化顺序优先，局部修复不顺带整理全文件。评审时将行为缺陷与组织建议分开。
- `WithOut`、`useEmitt`、Store 桥接、目录名称按项目情况选择。Vue 3.3+ 的能力和稳定验证基线见[版本说明](skills/vue-composition-api-best-practices/reference/version-compatibility.md)。

## 可用 Skills

| Skill | 适用场景 | 描述 |
|-------|---------|------|
| **vue-composition-api-best-practices** | Vue 3 + Composition API + TypeScript | 响应式正确性、请求竞态与清理、props/model 类型契约、SSR 与 Pinia 实例边界；11 步 SFC 评审规范、组合式函数设计和组件库契约 |

维护技能源仓库时运行 `npm ci --ignore-scripts` 和 `npm test`，检查文档结构、用例配对以及选定示例的类型、编译与行为。Agent 输出需按[评审用例](skills/vue-composition-api-best-practices/examples/golden/README.md)另行评测。
