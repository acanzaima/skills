# acan-skills

[![skills.sh](https://skills.sh/b/acanzaima/skills)](https://skills.sh/acanzaima/skills)

acan's Agent skills.

> [中文](README.md)

## Installation

```bash
npx skills add acanzaima/skills
```

### Claude Code Marketplace

An alternative for Claude Code users:

```bash
# Add marketplace
/plugin marketplace add acanzaima/skills

# Install all skills at once
/plugin install acan-skills-bundle@acan-skills

# Install individual skills
/plugin install vue-composition-api-best-practices@acan-skills
```

### Clawhub

For Clawhub users:

```bash
openclaw skills install vue-composition-api-best-practices
```

## Usage

For the most reliable result, name the skill explicitly:

```
Use the vue-composition-api-best-practices skill to <your task>
```

A vague prefix such as `use vue skill` relies on description matching and may be less reliable.

### Adopt by project

Use the [11-step SFC order](skills/vue-composition-api-best-practices/reference/sfc-code-organization.md) by default for new components, structural refactors and reviews, including in new projects. Reviewers can scan the public interface, dependencies and feature entry points before reading implementations.

- Omit unused steps. A single-purpose component with an obvious data flow and no independent effects can stay inline.
- Respect explicit module rules and runtime initialization dependencies. Keep fixes local and distinguish behavior defects from organization suggestions.
- Adopt `WithOut`, `useEmitt`, store bridges and directory conventions only where appropriate. See [Vue 3.3+ compatibility](skills/vue-composition-api-best-practices/reference/version-compatibility.md) for the stable test baseline.

## Available Skills

| Skill | When to use | Description |
|-------|-------------|-------------|
| **vue-composition-api-best-practices** | Vue 3 + Composition API + TypeScript | Reactivity correctness, request races and cleanup, props/model contracts, SSR and Pinia instance boundaries; 11-step SFC review order, composable design and component library contracts |

When maintaining this repository, run `npm ci --ignore-scripts` and `npm test` to check links, Golden case pairs, and selected examples with vue-tsc, the SFC compiler and Vue runtime. Evaluate agent outputs separately using the [case checklist](skills/vue-composition-api-best-practices/examples/golden/README.md).
