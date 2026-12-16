# 按变更风险选择验证

先查目标项目已有的脚本、测试目录和真实入口。只运行相关检查。没有自动化环境时列出可复现的手工步骤和未执行项。

| 改动 | 最小有效验证 | 关键断言 |
|---|---|---|
| 移动模块、改名或新增导出 | 检查依赖、生成类型和实际构建，访问受影响路由 | 无旧路径、大小写错误、反向依赖、循环初始化或无意的提前加载 |
| 纯函数、DTO、查询解析 | 输入输出表，包含无效和边界值 | 0、空字符串、缺省值和错误载荷按契约处理 |
| computed、watch 和清理 | 使用真实 ref 和 effectScope，停止后再次变更输入 | 初始行为、更新次数、旧资源释放，无销毁后的外部写入 |
| 组件生命周期、注入、Pinia 插件 | 宿主组件实际挂载、切换、卸载，必要时分别建立两个 app | 插件先安装，重挂载不重复监听，多实例互不串状态 |
| 父子接口、公共组件库 | 真实消费方模板、vue-tsc 和挂载 | props、插槽、事件次数、受控回写、focus 等公开能力 |
| 异步任务 | 可控制完成次序的 Promise，模拟忽略 abort 的适配器 | 分别断言结果、错误、loading 和重复触发次数 |
| DOM、可访问性、布局和浮层 | 浏览器交互、键盘、焦点和动态容器 | 关闭后焦点回到正确控件，隐藏组件不拦截后续交互 |
| SSR、扩展、Widget | 服务端输出及客户端水合、实际宿主入口、并行实例 | 首屏一致、请求隔离、消息协议兼容、卸载清理 |

## 如何验证一次结构调整

对照调整前后的实际入口、读写来源、事件、初始化和清理行为。提取文件时验证调用方能从规定的位置导入，复用实现不会隐式改变实例数量。若同时修复缺陷，单独记录改变的行为及对应断言。

- 类型通过只能证明工具覆盖的契约。单独挂载子组件也不能证明真实父组件正确使用事件、插槽和 model。
- SSR 渲染可以检查输出和请求级状态。依赖焦点、键盘、布局、水合的交互仍需在相应环境验证。
- 只请求评审时标明检查过的事实、尚未验证的假设和最小复现步骤。实现任务结束时汇报执行过的命令、结果、未运行的检查和影响范围。

可复用的测试写法见[组合式函数测试](../composables/composable-design-patterns.md#9-测试-composable)。

## 自动检查的边界

按项目的 eslint-plugin-vue 版本核对规则支持；lint 提供部分静态防护，不证明竞态、SSR 隔离或请求次数正确。

| 风险 | 可用规则/验证 |
|---|---|
| props 响应式丢失 | [vue/no-setup-props-reactivity-loss](https://eslint.vuejs.org/rules/no-setup-props-reactivity-loss.html)；同时用目标 SFC 编译器验证 3.5 解构 |
| ref 被当普通值运算 | [vue/no-ref-as-operand](https://eslint.vuejs.org/rules/no-ref-as-operand.html) |
| 修改 props | [vue/no-mutating-props](https://eslint.vuejs.org/rules/no-mutating-props.html) |
| 模块私有路径、共享层反向依赖 | 复用已有的路径限制和依赖图工具，按[依赖方向](../architecture/dependency-direction.md#移动文件的验证顺序)验证允许与禁止的导入 |
| 宏排序 | `vue/define-macros-order`（可配 `order: ['defineOptions', 'defineProps', 'defineEmits', 'defineModel', 'defineSlots']`），只在项目已采用相应约定时配置 |
| 异步竞态与销毁 | 可控 Promise、真实 effectScope/组件宿主的行为断言 |

Nuxt 等框架项目遵循实际版本的目录、自动导入、数据获取与 SSR 状态机制；遵循[项目布局](../architecture/project-structure.md)中的适配原则。框架数据获取已经负责缓存/水合时，不再叠加一套独立初始化请求。
