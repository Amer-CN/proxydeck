# B.AI 模型矩阵 ADR

- 决策日期：2026-08-29
- 状态：已完成；当前实现为 Rust 插件 `rs-bai`
- 证据入口：[`rs-bai/src/lib.rs`](../rs-bai/src/lib.rs)、[`rs-bai/src/matrix.rs`](../rs-bai/src/matrix.rs)、[`rs-bai/tests/http_contract.rs`](../rs-bai/tests/http_contract.rs)

## 历史背景（2026-08-29）

当时 GUI 无凭据请求 `/v1/models`，而 B.AI 只透明转发该接口，结果是 401；周期刷新让无 key 请求反复到达上游。带 key 的抽样拿到 44 个模型，条目只有 `id/object/created/owned_by/supported_endpoint_types`，`created` 是占位值；`/model/info`、`/key/info` 等元数据路径返回 403。以上是当时观察，不代表当前上游目录或可用性。

## 决策与取舍

1. 保持 `/v1/models` 透明转发，不让 GUI 无 key 时伪装成可列模型；新增 GUI 专用 `/model/matrix` 旁路，避免把 GUI 展示需求混进客户端代理契约。
2. key 只从 `tuanjie-water-channels.json` 的 `id:"bai"` 条目读取，不新增密钥设置入口或跨插件测试钩子；实现见 `rs-bai/src/matrix.rs`。
3. 模型分组按 ID 前缀兜底，不依赖上游不可靠的 `owned_by`；不做免费模型分类、价格/上下文元数据，也不改其他平台的 `/v1/models` 行为。

## 已完成的缓存与轮询合同

- **成功缓存无 TTL**：上游只在冷缓存或显式刷新时访问，不由时间驱动。无 TTL 是刻意取舍：长跑进程不能因缓存到期而静默访问官网。成功的空数组也标记为已加载，避免每轮询重拉；并发请求 single-flight，共享一次上游拉取。
- **零轮询出网**：矩阵 `/model/matrix` 与统计 `/v1/stats` 由 `rs-bai` 本地响应；UI 不请求 B.AI 不存在的 `/model/info`，周期轮询只读本地缓存。原无 key 请求会经透明代理落到境外并反复 401，因此必须把这些 UI 路径收口到本地。
- **失败负缓存 60 秒**：普通轮询失败后不重复重试；`?refresh=1` 是显式强制刷新，可绕过负缓存。错误用可解释的 JSON 状态返回，不把缺 key 伪装成模型列表。
- **失败保留旧值**：已有清单时刷新失败，继续返回旧数据并标为缓存来源；这样上游短暂故障不会清空 UI 已有信息。无旧值时如实返回错误状态。

## 历史端到端记录（2026-08-29；非当前运行状态）

当次观察到 42 个模型、9 个厂商组；首次拉取与手动刷新工作，后续 3 秒轮询和页面重载只读缓存，未配置 key 与上游失败分别显示 `NO KEY` / `ERR`。当时未能验证拉杆物理手势（后台页 `innerWidth=0`），用复用同一刷新闩锁的“↻ 刷新”按钮验证；不要把这项历史限制误读成当前行为。

## 当前 Rust 验证入口

- `cargo test -p rs-bai --test http_contract -- --nocapture`：本地端点不出网、方法合同等。
- `cargo test -p rs-bai --test p1_golden -- --nocapture`：冻结的矩阵/统计输出合同。
- `cargo test -p rs-bai --test golden_adapt -- --nocapture`：请求改写黄金对照；缺失的大体积档位按测试中显式 `SKIP` 口径报告。

Go 采集流程仅作黄金来源的历史 provenance，当前检出已无其源码；重采说明、归一化与跳过语义见 [`rs-bai/tests/golden/README.md`](../rs-bai/tests/golden/README.md)。黄金文件本身未改动。
