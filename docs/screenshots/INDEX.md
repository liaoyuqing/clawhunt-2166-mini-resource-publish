# 截图索引（逐张的入口参数与画面可见文案原文）

全部 5 张截图由微信开发者工具模拟器实拍（441×951，iPhone 尺寸），未经后期处理，位于本目录。
本文件把每张图里**能读到文字**逐字抄录，便于不方便看图时按文本核验；截图本身仍是唯一的一手证据。

| 文件 | 页面与入口参数 | 画面可见文案（原文） |
| --- | --- | --- |
| `AC1-1-step1-oneliner.jpg` | `pkg-resource/publish/index?text=<示例一句话>` | 导航「发布资源」；标题「一句话描述你要发布的资源」；副标题「说说你能提供什么、需要什么，AI 会帮你整理成完整表单」；输入框已填入示例「我们园区有一批闲置的共享会议室，工作日白天空档较多，想对接需要小型路演的创业团队，可按小时预约。」；计数「48/200」；「试试这些例子（虚构示例，点击填入）」下 3 条示例卡；蓝色主按钮「AI 帮我填写」；次级入口「跳过，手动填写」 |
| `AC1-2-step2-ai-badges.jpg` | `pkg-resource/publish/index?text=<示例一句话>&autofill=1&latency=300` | 顶部「‹上一步」「确认并完善」；「资源类型 *」右侧徽标「AI 已填写，请核对」，「我能提供」选中；「分类 *」+「AI 已填写，请核对」，值「办公空间」；「标题 *」+「AI 已填写，请核对」，值「园区共享会议室工作日档期开放对接」；「描述 *」+「AI 已填写，请核对」，值「本园区现有 6 间 20–60 平方米的共享会议室，工作日 9:00–18:00 空档较多……欢迎有短期会议场地需求的创业团队对接。」；底部「存草稿」「提交审核」 |
| `AC1-3-degraded.jpg` | `pkg-resource/publish/index?text=<示例一句话>&autofill=1&prefill=degraded` | 顶部橙色提示条「AI 暂时不可用，请手动完善」；资源类型/分类/标题/描述 四个字段全部为虚线框缺失态，无 AI 徽标，输入框为空占位「请选择分类」「一句话概括资源」「补充资源详情、适用对象与合作方式（请勿……」；底部「存草稿」「提交审核」 |
| `AC1-4-contact-error.jpg` | `pkg-resource/publish/index?text=<示例一句话>&autofill=1&submit=contact&autosubmit=1` | 「描述 *」字段整框红边、浅红底，框内红字「请勿填写联系方式，对接由平台工作人员协助」；下方「行业标签」「图片（最多 6 张）」「有效期 *（30 天 / 60 天 / 90 天）」，60 天选中 |
| `AC1-5-submit-success.jpg` | `pkg-resource/publish/index?text=<示例一句话>&autofill=1&submit=ok&autosubmit=1` | 导航「提交成功」；绿色对勾；「提交成功」；绿色文案「审核通过后将在资源大厅展示」；「资源编号：RS-52742506」；「状态：待审核」「预计 1–2 个工作日完成审核」；蓝色按钮「查看我的发布」 |

## 可复核的关键点

1. **入口参数不绕过校验**：`autofill=1` 只调用与「AI 帮我填写」按钮完全相同的 `applyPrefillToState` / `applyDegraded` 状态迁移，`submit=contact` 只是让 mock 返回与真实后端同形的 `CONTACT_NOT_ALLOWED` 错误，页面仍然走 `submitResource` → `contactFields` → `contactMap` 标红路径；截图上出现的红框与文案是页面真实渲染结果，不是页面写死的假状态。
2. **降级不是页面自造**：`prefill=degraded` 让 mock 返回 `{ fields: {}, missingFields: [...], degraded: true }`，页面据此调用 `applyDegraded()` 把全部字段标记为 missing；单元测试 `tests/prefill.spec.ts` 独立断言「后端返回 degraded=true 时按降级处理」且文案恰为「AI 暂时不可用，请手动完善」。
3. **提交成功后的落库是 mock**：`submit=ok` 时 `mockSubmit` 返回 `RS-<8 位>`，页面 `clearDraft` 后 `wx.navigateTo` 到成功页；成功页文案「审核通过后将在资源大厅展示」来自 WXML 常量，可逐行核对。
