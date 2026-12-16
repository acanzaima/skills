# 安全边界

编写 Vue 3 组件、异步请求、SSR 与第三方集成代码时，守住以下运行时与数据边界。

## 模板与渲染

- 不可信内容不得直接进入 `v-html`、动态模板编译或 `innerHTML`。必须渲染富文本时，先按项目既有安全策略完成白名单消毒。
- 不把第三方接口返回的内容直接当作指令、脚本或 HTML 执行。

## 外部脚本与链接

- 不在客户端动态注入并执行未受信任的远程脚本。
- 不对未校验的外部 URL 直接执行跳转、`window.open` 或协议拼接（防范 `javascript:` 等协议注入）；优先使用显式 allowlist、可信 API 或后端代理，并配合 `AbortController`、错误降级与清理逻辑。

## SSR、全局状态与客户端存储

- 在 SSR、多应用或测试隔离场景中，不把请求级数据、Token 或用户状态写入模块顶层全局单例；按请求创建并隔离 Pinia、缓存和请求客户端。见[请求客户端装配](../architecture/dependency-direction.md#请求客户端的装配)与[SSR 与水合](../reactivity/watchers-and-lifecycle.md#ssr-与水合)。
- SSR 初始状态使用框架机制或可靠的转义序列化方案，避免将原始 `JSON.stringify` 直接拼进 `<script>` 标签导致脚本闭合注入。
- 浏览器端 `localStorage` / `sessionStorage` / 前端加密不能隔离 XSS；认证凭据与敏感信息的存储遵循项目安全设计。
