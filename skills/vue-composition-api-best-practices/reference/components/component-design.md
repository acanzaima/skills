# 组件拆分与组织

按职责决定是否拆分，按使用范围决定文件位置，按公开输入和输出检查拆分后的耦合。

## 拆分判据

| 观察到的职责 | 默认形式 |
|---|---|
| 几行模板、样式计算、简单事件转发 | 留在当前 SFC |
| 可以独立描述的 UI 和交互，有清晰的输入输出、生命周期或复用需求 | 子组件 |
| 需要调用方控制可替换的局部结构 | 具名插槽，明确参数和回退内容 |
| 独立状态、派生值、操作和清理，没有独立 UI | 先局部 `useXxx`，有独立测试需求或跨文件复用时提取 composable |
| 纯转换、校验、格式化 | 普通函数，按需提取 |
| 可共享视觉行为和特定模块规则同时存在 | 通用组件接收数据和意图，适配部分留在原模块 |

不按行数或模板节点数强制拆分。若拆开后只能透传大量参数、暴露内部状态或反向访问父组件，先检查所有者和接口是否合理。

## 组件文件

1. 默认以单个 `components/<Name>.vue` 表达组件。文件按用途命名，避免只反映视觉位置或序号。
2. 只增加测试时，将测试与 SFC 并列。需要独立维护私有子组件、逻辑、类型或样式时，默认改用 `components/<name>/<Name>.vue`，已有测试随入口一起移。仅自身使用的小类型和辅助函数仍留在 SFC。若有公开路径或自动注册约束，优先保留入口。
   - 以组件目录为根继续按[文件职责](../architecture/file-conventions.md)分组。例如 `item-picker/components/PickerGrid.vue`、`item-picker/composables/useKeyboard.ts`、`item-picker/types.ts`，不把子组件、逻辑和入口平铺。
   - 已在组件组内时，私有子组件默认共用一层 `components/`。`PickerGrid` 仅渲染私有的 `GridCell`，两者并列放在 `item-picker/components/`。若 `PickerGrid` 还要独立维护自己的 `useGridFocus.ts`，再建 `picker-grid/`，把 `PickerGrid.vue`、`components/GridCell.vue` 和 `composables/useGridFocus.ts` 收到该目录。单独增加 SFC 测试不触发嵌套。
   - `useKeyboard.spec.ts` 紧邻 `useKeyboard.ts`。同组的 `ItemPicker` 和 `PickerGrid` 共用键盘逻辑时，仍放 `item-picker/composables/`。页面的另一棵子树也直接调用时，才把该逻辑与测试移到页面的 `composables/`。
3. 模块内部默认直接引用组件的 `.vue` 文件，不为转发单个组件新建 `index.ts`。跨模块和跨包仍走公开入口。已有自动发现约定时，移动前后核对实际扫描范围（如 `dirs`、`globs`）、生成的名称与类型，防止私有子组件也能在组外自动导入或与已有组件重名。
4. 页面私有组件放页面目录。多个页面直接使用同一组件时，将组件及其私有配套作为一组移到模块，内部相对路径保持不变。真正通用的跨模块组件使用 `shared/components/`。明确由某个模块维护的对外组件仍从模块公开入口导出。
5. 页面和子组件分别执行[11 步规范](sfc-code-organization.md)。简单组件按同一标准豁免。组件数量和目录层级不决定是否适用。

## 公开接口

- props 表达输入，emits 表达意图，slots 负责可替换结构，expose 只暴露必要的命令。只有确实存在双向值契约时才使用 model。
- 父级控制的值由父级写入。子组件保留自身交互状态，需要独立编辑时明确副本的初始化、提交和重置时机。
- 不把整个 Store 或父组件实例作为通用参数传递。需要上下文时，由最近的合适上层提供类型化接口。

移动或拆分后检查[组件公共 API](component-api-design.md)、事件次数、属性透传、焦点、键盘行为、样式作用域与实例生命周期。组件文件变化可能影响自动注册、名称推断和缓存。
