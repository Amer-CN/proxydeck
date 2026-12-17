# ProxyDeck Agent 协作规则

本文件只留不遵守就会越界的边界。当前实现与入口见 [`docs/development-map.md`](docs/development-map.md)；平台协议与实测档案见 [`docs/model-intel.md`](docs/model-intel.md)。代码、配置和测试优先于文档中的旧结论。

## 安全与服务边界

- 不读取、打印、粘贴或提交真实凭据、账号资料与个人数据；不把它们写入文档、日志或测试夹具。
- 不操作生产端口或正在运行的服务。停止、重启、换装或需由运行中的服务验证时，先说明影响并等用户明确确认；未经确认不执行。
- 不自行发布：升版本、改发布日志、打 tag、发 Release、打包换装、push 或 merge，均须用户明确要求。普通任务只验证并提交获准的改动。
- 测试仅用合成账号、临时目录、假上游和随机回环端口；不得连真实上游、读取真实凭据或占用生产端口。

## 改动纪律

- 改错误码、工具帧、模型目录、流式收尾等上游形态路由前，先保存脱敏原始样本到测试夹具，并添加覆盖同族形态的回归断言；不能凭单帧猜分流规则。
- 团结签名、会话标识、请求头与请求字节属于安全保护面；未经用户明确授权和上游证据，不改其实现。对照 [`rs-tuanjie/tests/golden_p8a.rs`](rs-tuanjie/tests/golden_p8a.rs) 与 [`rs-tuanjie/tests/golden/README.md`](rs-tuanjie/tests/golden/README.md)。
- 变更平台请求、模型或账号策略前，读 [`docs/model-intel.md`](docs/model-intel.md) 对应小节，并以当前 Rust 源码及测试复核。

## 入口

- 架构、数据所有权与测试入口：[`docs/development-map.md`](docs/development-map.md)。
- B.AI 模型矩阵决策记录：[`docs/bai-model-matrix-design.md`](docs/bai-model-matrix-design.md)。
