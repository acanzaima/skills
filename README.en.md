# acan-skills

[![skills.sh](https://skills.sh/b/acanzaima/skills)](https://skills.sh/acanzaima/skills)

Agent skills by acan.

> [中文](README.md)

## Vue 3 engineering best practices

[vue3-engineering-best-practices](skills/vue3-engineering-best-practices/SKILL.md) · **2.0.0** · Vue 3.3+, Composition API and TypeScript

Help AI agents organize Vue 3 code predictably. Reviewers can follow a route or call site to its entry point, read the interface, dependencies and feature calls at the top of an SFC, then jump to the implementation.

Keep resource APIs and stores at the module root by default. Place other implementations close to their direct consumers. Decide separately who owns each state instance and its cleanup. Two children can call the same selection function independently. When they display the same selection, their common parent owns it. Respect existing constraints and keep local fixes focused.

| Task | Guide |
|---|---|
| Compare a single module, lazy routes across modules and a component library | [Layouts and imports](skills/vue3-engineering-best-practices/examples/architecture/layouts.md) |
| Choose project roots, module roots and shared scope | [Project layouts](skills/vue3-engineering-best-practices/reference/architecture/project-structure.md) |
| Choose file names, responsibilities and internal order | [File conventions](skills/vue3-engineering-best-practices/reference/architecture/file-conventions.md) |
| Identify modules and constrain imports | [Module boundaries](skills/vue3-engineering-best-practices/reference/architecture/module-boundaries.md) and [dependency direction](skills/vue3-engineering-best-practices/reference/architecture/dependency-direction.md) |
| Design pages and children | [Page organization](skills/vue3-engineering-best-practices/reference/architecture/page-organization.md), [component design](skills/vue3-engineering-best-practices/reference/components/component-design.md) and [state ownership](skills/vue3-engineering-best-practices/reference/state/state-ownership.md) |
| Write and review components | [11-step SFC order](skills/vue3-engineering-best-practices/reference/components/sfc-code-organization.md) and [component API](skills/vue3-engineering-best-practices/reference/components/component-api-design.md) |
| Compare placement decisions and verify changes | [File placement example](skills/vue3-engineering-best-practices/examples/architecture/placement.md), [testing strategy](skills/vue3-engineering-best-practices/reference/engineering/testing-strategy.md) and [version compatibility](skills/vue3-engineering-best-practices/reference/engineering/version-compatibility.md) |

See the [reference and example index in SKILL.md](skills/vue3-engineering-best-practices/SKILL.md#资料索引与按需查阅) for the full directory map.

## Installation

From the root of a checkout containing 2.0.0, install the local skill.

```bash
npx skills add . --skill vue3-engineering-best-practices
```

Once the default branch includes this version, install directly from GitHub.

```bash
npx skills add acanzaima/skills --skill vue3-engineering-best-practices
```

### Claude Code Marketplace

Once the marketplace includes this version, add the marketplace and install either the individual plugin or the bundle.

```text
/plugin marketplace add acanzaima/skills
/plugin install vue3-engineering-best-practices@acan-skills
```

For the bundle, use `/plugin install acan-skills-bundle@acan-skills` instead of the individual install command. Check the published identifier and version separately on ClawHub and other registries.

## Migration from 1.x

Version 2.0.0 renames `vue-composition-api-best-practices` to `vue3-engineering-best-practices`. The repository provides one entry point. The old identifier has no automatic alias.

1. Install the new version and check that your client recognizes it. Update project rules, prompts and automation. Refresh any skill lockfile through the original installer and review the changes.
2. Update deep links from the [skill entry](skills/vue3-engineering-best-practices/SKILL.md). References are grouped by topic. The store guide moved to `reference/state/pinia-best-practices.md` and the refactor example to `examples/components/sfc-refactor.md`.
3. After verifying the new skill, disable the previous copy through its installer to avoid duplicate loading. Regular SFCs keep the 11 steps, with top-level compiler macros (steps 1–4) grouped before `inject`. Step 7 obtains environment and instance dependencies. Step 8 groups feature calls, top-level template event handlers and coordination. Feature calls stay there after extraction. Existing application directories need no migration. See the [1.3.0 revision](https://github.com/acanzaima/skills/tree/69897aef0d8779a181f69b53d694a405224cb7b2) for the previous layout.

## Example prompts

```text
Use vue3-engineering-best-practices to organize the current feature by ownership and scope and respect existing module boundaries.

Use vue3-engineering-best-practices to review this diff for module dependencies, event counts and the 11-step SFC order. Report findings only.
```

## Maintenance

Run `npm ci --ignore-scripts` and `npm test` in the repository root. Checks cover documentation, links, Golden pairs and the imports, declaration order, types, compilation and behavior of selected examples. Evaluate agent outputs separately with the [case checklists](evals/vue3-engineering-best-practices/README.md); see [maintenance strategy](docs/maintaining.md) for release and update procedures.
