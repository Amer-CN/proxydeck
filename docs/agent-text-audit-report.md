# Agent 文本审计报告

**日期：** 2026-12-18
**审计基线：** 原始 `main` 工作树，`f9ce8c428b7c419a45b39d050b23da92120c02e2`
**实施工作树：** `F:\AIXM\proxydeck\.agents\worktrees\agent-text-audit`
**结论范围：** 机械门禁和有限静态审计完成；严格 A/B/C 文本消融未运行；本文不声称完成全部仓库 Markdown 的逐句事实核验。

## 摘要与边界

- 原始 `main` 的 33 个 tracked Markdown 文件，按主 checkout 当前工作树原始字节计为 **682,330 B**。根目录 [CLAUDE.md](<F:/AIXM/proxydeck/CLAUDE.md>) 为 **41,004 B**；Task 6 精简中间版本的隔离树 [CLAUDE.md](<F:/AIXM/proxydeck/.agents/worktrees/agent-text-audit/CLAUDE.md>) 为 **1,858 B**（减少95.47%）。Final review 后为恢复简明版本段位/攒版判断规则，最终根文件为 **2,457 B**（较原始减少94.01%，仍低于4,096 B预算）。均按Windows工作树字节计，非Git blob LF大小。
- 规定的原始清单分母为 **68 个 Markdown = 33 tracked + 35 ignored 本地 Markdown**；35 个 ignored 文件实测总计 **761,355 B**。现存 `simplify-project-handoff` 另有 **36** 个 Markdown 副本，单独列数、完全排除在主清单和大小合计之外；本次 `agent-text-audit` 工作树也不计入原始清单。
- 主 checkout 另有本次审计创建但未进入基线提交的两个 untracked 计划/规格 `.md` 副本，以及一份在本次会话开始前已存在的用户 `.txt` prompt。三者不属于上述 68 文件分母，单列状态；prompt正文未读且原样保留，agent创建的计划/spec正文已读并在隔离 worktree迭代，原 checkout副本在Task0复制后未改动。68 是规定的 tracked+ignored 基线，并非包含这两个新增 Markdown 后的物理 Markdown 总数。
- 受审的是“文件存在”“默认加载”与“某次显式打开”三种不同事实。设计认为根 `CLAUDE.md` 是项目默认上下文；但 runner 没有逐子代理 system prompt / 文件打开日志可供核验。磁盘存在某 Markdown 不代表它被注入，清单也不代表模型读过它。
- 依照已批准设计/Task 1 清单，没有发现仓库内 `AGENTS.md`、skills 或 Cursor rules；用户级 `~/.dsh/AGENTS.md` 和宿主 wrapper 在仓库之外，未改动、不能据此声称已审计或隔离。

### 数字口径

原始主 checkout HEAD 为 `f9ce8c4`（分支 `main`），tracked Markdown 均为 clean。字节均以 `Get-Item.Length` 对**原始主 checkout 文件**读取，包含其工作树换行字节；不是从当前实施树反推，也未把 Git blob LF 尺寸混入合计。`33 tracked` 清单合计经独立求和为 682,330 B。最初清点时，35 个 ignored 路径通过 `.work` / `.workbuddy-ai` / 本地说明目录分区发现并采集元数据；其后本地便笺专项审读覆盖23份`.work`顶层 Markdown、`CODELY.md`及指定memory，vendor/reference 10份仍仅核元数据，详见补充章节。

## 清单：原始主 checkout 的 68 个基线 Markdown

### 33 tracked 文件

表中 Git 状态均为 `tracked-clean @ main f9ce8c4`。分类写的是该文件在默认上下文/知识中的角色，不表示全文逐句核验完毕。

| 原始主路径 | 工作树 B | Git 状态 | 分类 / 处置与理由 |
|---|---:|---|---|
| [BLOCKED.md](<F:/AIXM/proxydeck/BLOCKED.md>) | 18 | tracked-clean | 历史状态快照；Task 6 标注为历史，保留证据，不作为现况指令。 |
| [CHANGELOG.md](<F:/AIXM/proxydeck/CHANGELOG.md>) | 34,304 | tracked-clean | 用户可见发布历史；保留。只把**最新版本块**中机械约束变成 checker，不重写历史，也不把历史条目当有效系统规则。 |
| [CLAUDE.md](<F:/AIXM/proxydeck/CLAUDE.md>) | 41,004 | tracked-clean | 原默认根文本；以安全/授权边界、合成测试规则、上游样本纪律和证据入口替换过长历史/代码复述。 |
| [PROGRESS.md](<F:/AIXM/proxydeck/PROGRESS.md>) | 24,382 | tracked-clean | 历史进度快照；Task 6 标注历史，保留，不当作当前运行状态。 |
| [README.md](<F:/AIXM/proxydeck/README.md>) | 5,297 | tracked-clean | 用户面向产品/操作说明；保留。只涉及 release_sync 版本徽章锚点的机械检查，不做逐句审计。 |
| [docs/bai-model-matrix-design.md](<F:/AIXM/proxydeck/docs/bai-model-matrix-design.md>) | 11,238 | tracked-clean | 设计/实现决策。缩为完成态 ADR，保留用户取舍与缓存/轮询理由，去除失效 Go 命令。 |
| [docs/cognitive-simplification-verification.md](<F:/AIXM/proxydeck/docs/cognitive-simplification-verification.md>) | 7,317 | tracked-clean | 2026-11-26 历史验证报告；标明快照基线与测试不代表当前 HEAD。未复跑其全量旧矩阵。 |
| [docs/development-map.md](<F:/AIXM/proxydeck/docs/development-map.md>) | 8,009 | tracked-clean | 当前架构/入口图；保留，端口和 Comate 默认路径按 Rust 实现校正。两处指向已删 CLAUDE 标题的残留引用已由 Task 6c 修正为当前保护边界、Golden 证据与发布授权规则链接。 |
| [docs/fidelity-audit.md](<F:/AIXM/proxydeck/docs/fidelity-audit.md>) | 9,157 | tracked-clean | 审计/历史说明，不作为根指令；全文未逐句核验，保留。 |
| [docs/model-intel.md](<F:/AIXM/proxydeck/docs/model-intel.md>) | 33,951 | tracked-clean | 混合来源：保留日期化的上游实测/事故证据；更新 B.AI 与 Comate 的当前 Rust 事实及历史标签。未复验所有旧上游测量。 |
| [docs/retro-2026-11-24.md](<F:/AIXM/proxydeck/docs/retro-2026-11-24.md>) | 10,787 | tracked-clean | 冻结于指定旧提交的历史复盘；新增重现截止点说明，不将旧数字当现况。 |
| [docs/superpowers/plans/2026-11-26-cognitive-cost-reduction.md](<F:/AIXM/proxydeck/docs/superpowers/plans/2026-11-26-cognitive-cost-reduction.md>) | 33,589 | tracked-clean | 旧计划，历史流程记录；未逐条复核，不作为当前运行说明。 |
| [docs/superpowers/specs/2026-11-26-cognitive-cost-reduction-design.md](<F:/AIXM/proxydeck/docs/superpowers/specs/2026-11-26-cognitive-cost-reduction-design.md>) | 11,326 | tracked-clean | 旧规格/决策记录；保留为历史设计证据，不当作现役系统提示。 |
| [plugins/codebuddy2api/README.md](<F:/AIXM/proxydeck/plugins/codebuddy2api/README.md>) | 12,806 | tracked-clean | 插件模块参考；未逐句对照 Rust 实现，不纳入根默认上下文。 |
| [plugins/tuanjie2api/README.md](<F:/AIXM/proxydeck/plugins/tuanjie2api/README.md>) | 4,311 | tracked-clean | 插件模块参考；未逐句对照 Rust 实现，不纳入根默认上下文。 |
| [rs-bai/README.md](<F:/AIXM/proxydeck/rs-bai/README.md>) | 21,794 | tracked-clean | 模块使用/实现参考；未逐句复核，不作为全局指令。 |
| [rs-bai/tests/golden/README.md](<F:/AIXM/proxydeck/rs-bai/tests/golden/README.md>) | 4,408 | tracked-clean | Golden provenance/测试说明；只加当前 Rust 检查入口和历史 Go 采集标记，黄金数据未改。 |
| [rs-codearts/README.md](<F:/AIXM/proxydeck/rs-codearts/README.md>) | 18,910 | tracked-clean | 模块参考；未逐句对照当前实现，不作为全局指令。 |
| [rs-codebuddy/README.md](<F:/AIXM/proxydeck/rs-codebuddy/README.md>) | 67,141 | tracked-clean | 模块协议/实现参考；未逐句对照当前实现，不作为全局指令。 |
| [rs-codebuddy/tests/golden/README.md](<F:/AIXM/proxydeck/rs-codebuddy/tests/golden/README.md>) | 14,091 | tracked-clean | Golden provenance/测试说明；只加当前 Rust 检查入口和历史 Go 采集标记，黄金数据未改。 |
| [rs-comate/README.md](<F:/AIXM/proxydeck/rs-comate/README.md>) | 14,613 | tracked-clean | 模块使用/实现参考；未逐句对照当前实现，不作为全局指令。 |
| [rs-comate/tests/golden/README.md](<F:/AIXM/proxydeck/rs-comate/tests/golden/README.md>) | 7,387 | tracked-clean | Golden provenance/测试说明；只加当前 Rust 检查入口和历史 Go 采集标记，黄金数据未改。 |
| [rs-gui/README.md](<F:/AIXM/proxydeck/rs-gui/README.md>) | 62,126 | tracked-clean | 模块参考；未逐句对照当前实现，不作为全局指令。 |
| [rs-gui/tests/golden/README.md](<F:/AIXM/proxydeck/rs-gui/tests/golden/README.md>) | 3,929 | tracked-clean | Golden provenance/测试说明；只加当前 Rust 检查入口和历史 Go 采集标记，黄金数据未改。 |
| [rs-opencode/README.md](<F:/AIXM/proxydeck/rs-opencode/README.md>) | 9,131 | tracked-clean | 模块参考；未逐句对照当前实现，不作为全局指令。 |
| [rs-proxy/README.md](<F:/AIXM/proxydeck/rs-proxy/README.md>) | 18,159 | tracked-clean | 模块参考；未逐句对照当前实现，不作为全局指令。 |
| [rs-proxy/tests/golden/README.md](<F:/AIXM/proxydeck/rs-proxy/tests/golden/README.md>) | 7,912 | tracked-clean | Golden provenance/测试说明；只加当前 Rust 检查入口和历史 Go 采集标记，黄金数据未改。 |
| [rs-qoder/README.md](<F:/AIXM/proxydeck/rs-qoder/README.md>) | 24,572 | tracked-clean | 模块参考；未逐句对照当前实现，不作为全局指令。 |
| [rs-qoder/tests/golden/README.md](<F:/AIXM/proxydeck/rs-qoder/tests/golden/README.md>) | 9,795 | tracked-clean | Golden provenance/测试说明；只加当前 Rust 检查入口和历史 Go 采集标记，黄金数据未改。 |
| [rs-tuanjie/README.md](<F:/AIXM/proxydeck/rs-tuanjie/README.md>) | 82,762 | tracked-clean | 模块安全/实现参考；未逐句核验，不作为全局指令。 |
| [rs-tuanjie/tests/golden/README.md](<F:/AIXM/proxydeck/rs-tuanjie/tests/golden/README.md>) | 21,054 | tracked-clean | Golden provenance/测试说明；只加当前 Rust 检查入口和历史 Go 采集标记，黄金数据未改。 |
| [rs-vibex/README.md](<F:/AIXM/proxydeck/rs-vibex/README.md>) | 42,794 | tracked-clean | 模块参考；未逐句对照当前实现，不作为全局指令。 |
| [rs-vibex/tests/golden/README.md](<F:/AIXM/proxydeck/rs-vibex/tests/golden/README.md>) | 4,256 | tracked-clean | Golden provenance/测试说明；只加当前 Rust 检查入口和历史 Go 采集标记，黄金数据未改。 |

> 八份 Golden README 的 Task 6 改动范围是补充现行 Rust 验证入口并标注历史 Go 重采来源；未改黄金样本、归一化或 `SKIP` 语义。只审核了该改动范围，不等于逐句验证整个黄金档案。

### 35 ignored 本地 Markdown

所有以下文件的 Git 状态均为 `ignored`，合计 761,355 B。初始全量清点只采集了路径、字节数和 ignore 状态；其后对25份本地便笺专项审读，vendor/reference 10份正文仍未审阅。任何任务提示/日志都不因文件名就被视为现行项目指令。

| 原始主路径 | 工作树 B | Git 状态 | 分类 / 处置 |
|---|---:|---|---|
| [CODELY.md](<F:/AIXM/proxydeck/CODELY.md>) | 10,620 | ignored | 本地历史/参考说明；正文已作分类审读但未逐项技术核验，保留，不当作默认项目规则。 |
| [.workbuddy-ai/memory/2026-09-14.md](<F:/AIXM/proxydeck/.workbuddy-ai/memory/2026-09-14.md>) | 1,070 | ignored | 用户记忆；正文已作分类审读但未逐项技术核验，保留，不纳入仓库默认上下文。 |
| [.work/task-endpoints.md](<F:/AIXM/proxydeck/.work/task-endpoints.md>) | 3,884 | ignored | 本地任务提示/历史记录；正文已读并作时态/重叠分类，未逐项验证技术细节，保留。 |
| [.work/task-endpoints-result.md](<F:/AIXM/proxydeck/.work/task-endpoints-result.md>) | 14,053 | ignored | 本地任务结果证据；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/task-endpoints-review.md](<F:/AIXM/proxydeck/.work/task-endpoints-review.md>) | 20,778 | ignored | 本地审阅/任务证据；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/task-rust-rewrite.md](<F:/AIXM/proxydeck/.work/task-rust-rewrite.md>) | 493,733 | ignored | 本地大型任务材料；部分审阅，5,841行/130标题；3020–5739正文未读，保留且不得因体积大推断可删。 |
| [.work/refproxy-landscape-2026-10-20.md](<F:/AIXM/proxydeck/.work/refproxy-landscape-2026-10-20.md>) | 12,712 | ignored | 日期化参考资料；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/task-opencode-next.md](<F:/AIXM/proxydeck/.work/task-opencode-next.md>) | 5,045 | ignored | 本地任务提示/记录；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/current-task.md](<F:/AIXM/proxydeck/.work/current-task.md>) | 5,349 | ignored | 本地任务上下文；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/task-opencode-ui-install.md](<F:/AIXM/proxydeck/.work/task-opencode-ui-install.md>) | 3,959 | ignored | 本地任务提示/记录；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/current-task-mcp-bridge.md](<F:/AIXM/proxydeck/.work/current-task-mcp-bridge.md>) | 5,953 | ignored | 本地任务上下文；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/task-qoder-perm.md](<F:/AIXM/proxydeck/.work/task-qoder-perm.md>) | 2,556 | ignored | 本地任务提示/记录；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/task-qoder-live-models.md](<F:/AIXM/proxydeck/.work/task-qoder-live-models.md>) | 3,410 | ignored | 本地任务提示/记录；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-v4.6.0.md](<F:/AIXM/proxydeck/.work/release-v4.6.0.md>) | 434 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-v4.6.1.md](<F:/AIXM/proxydeck/.work/release-v4.6.1.md>) | 237 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/tls-fingerprint-2026-10-25.md](<F:/AIXM/proxydeck/.work/tls-fingerprint-2026-10-25.md>) | 3,056 | ignored | 日期化本地技术证据；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/task-codearts.md](<F:/AIXM/proxydeck/.work/task-codearts.md>) | 7,044 | ignored | 本地任务提示/记录；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-notes-v4.9.1.md](<F:/AIXM/proxydeck/.work/release-notes-v4.9.1.md>) | 110 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-notes-v4.9.2.md](<F:/AIXM/proxydeck/.work/release-notes-v4.9.2.md>) | 111 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-notes-v4.9.3.md](<F:/AIXM/proxydeck/.work/release-notes-v4.9.3.md>) | 116 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-notes-v4.9.4.md](<F:/AIXM/proxydeck/.work/release-notes-v4.9.4.md>) | 113 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-notes-v4.9.5.md](<F:/AIXM/proxydeck/.work/release-notes-v4.9.5.md>) | 126 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-notes-v4.9.6.md](<F:/AIXM/proxydeck/.work/release-notes-v4.9.6.md>) | 99 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/release-notes-v4.9.7.md](<F:/AIXM/proxydeck/.work/release-notes-v4.9.7.md>) | 116 | ignored | 本地发布历史；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/codebuddy-cli-spike.md](<F:/AIXM/proxydeck/.work/codebuddy-cli-spike.md>) | 12,022 | ignored | 本地 spike/实验说明；已读正文作分类审阅（非逐项技术核验），保留。 |
| [.work/refs/Comate2API/README.md](<F:/AIXM/proxydeck/.work/refs/Comate2API/README.md>) | 1,467 | ignored | vendor/reference clone snapshot；未读正文，不是 ProxyDeck 现役指令。 |
| [.work/refs/Comate2API/app/LICENSE来源.md](<F:/AIXM/proxydeck/.work/refs/Comate2API/app/LICENSE来源.md>) | 582 | ignored | vendor provenance snapshot；未读正文，不是现役指令。 |
| [.work/refs/magpie-comate-auth/README.md](<F:/AIXM/proxydeck/.work/refs/magpie-comate-auth/README.md>) | 23,544 | ignored | vendor/reference clone snapshot；未读正文，不是现役指令。 |
| [.work/refs/magpie-comate-auth/VALIDATION.md](<F:/AIXM/proxydeck/.work/refs/magpie-comate-auth/VALIDATION.md>) | 51,215 | ignored | vendor validation snapshot；未读正文，不是现役指令。 |
| [.work/refs/magpie-comate-auth-ik/README.md](<F:/AIXM/proxydeck/.work/refs/magpie-comate-auth-ik/README.md>) | 10,011 | ignored | vendor/reference clone snapshot；未读正文，不是现役指令。 |
| [.work/refs-2026-11-21/magpie-comate-auth-q.md](<F:/AIXM/proxydeck/.work/refs-2026-11-21/magpie-comate-auth-q.md>) | 3,038 | ignored | date-stamped vendor notes; 未读正文，不是现役指令。 |
| [.work/refs-2026-11-21/dsh-connect-comate-tsd.md](<F:/AIXM/proxydeck/.work/refs-2026-11-21/dsh-connect-comate-tsd.md>) | 26,712 | ignored | date-stamped vendor/reference notes; 未读正文，不是现役指令。 |
| [.work/refs-2026-11-21/comate-acp.md](<F:/AIXM/proxydeck/.work/refs-2026-11-21/comate-acp.md>) | 7,093 | ignored | date-stamped vendor/reference notes; 未读正文，不是现役指令。 |
| [.work/refs-2026-11-21/magpie-PROTOCOL.md](<F:/AIXM/proxydeck/.work/refs-2026-11-21/magpie-PROTOCOL.md>) | 9,535 | ignored | vendor protocol snapshot; 未读正文，不是现役指令。 |
| [.work/refs-2026-11-21/magpie-README.md](<F:/AIXM/proxydeck/.work/refs-2026-11-21/magpie-README.md>) | 21,452 | ignored | vendor/reference clone snapshot; 未读正文，不是现役指令。 |

> 35 个本地 ignored 文件中，23 个是 `.work/` 顶层 Markdown（595,016 B），10 个是 `.work/` 内参考/vendor 文档（154,649 B），另有 CODELY.md（10,620 B）与用户记忆（1,070 B）。vendor clone 只作为可能的外部证据来源，不作为本项目 live instruction。无需因内容不在默认上下文而清理：用户/历史/协议证据在未来具体任务中仍可能有用。

### 单列：预存用户文件 / 不计入 68 个基线 Markdown

仅取主 checkout 文件元数据，正文未读；状态均为 untracked。不得覆盖、提交、删除或改写。

| 原始主路径 | B | Git 状态 | 处理 |
|---|---:|---|---|
| [docs/superpowers/plans/2026-11-26-cognitive-cost-reduction-prompt.txt](<F:/AIXM/proxydeck/docs/superpowers/plans/2026-11-26-cognitive-cost-reduction-prompt.txt>) | 4,623 | untracked, pre-existing user file | 用户 prompt；正文未读，原样保留。 |
| [docs/superpowers/plans/2026-12-17-agent-text-audit.md](<F:/AIXM/proxydeck/docs/superpowers/plans/2026-12-17-agent-text-audit.md>) | 21,626 | untracked, created during this audit | 本次Agent创建的工作计划副本；task brief/plan正文已读并持续维护；主 checkout副本在Task0复制后未改。 |
| [docs/superpowers/specs/2026-12-17-agent-text-audit-design.md](<F:/AIXM/proxydeck/docs/superpowers/specs/2026-12-17-agent-text-audit-design.md>) | 16,686 | untracked, created during this audit | 本次Agent创建的设计副本；设计正文已读/维护；主 checkout副本在Task0复制后未改。 |

当前实施 worktree 中对应任务计划/规格副本由 lead 在父提交 `38c9192` 后于隔离树持续更新；上述 main 文件不属于68个基线tracked/ignored库存，也没有在复制后被改动。本报告本身是在实施 worktree新增，不进入原始主清单统计。

## 陈述分类与静态审计覆盖

### 分类定义

- **重复代码/类型事实：** 可从当前源代码、配置、类型/路由注册表直接复查的实现事实。适合作为短入口，不应在根指令重复成百科；发生变化时以实现优先。
- **机械可强制规则：** 对明确输入有稳定通过/失败判定、可由测试/构建入口挡住的约束。本次把部分 CHANGELOG、字节预算、PowerShell 编码、dirty-tree 和 UI 原始字节合同落为 gate。
- **不可约判断/安全边界：** 是否授权真实生产操作、发布节奏、协议/安全变更取舍、是否足够证据等需用户/人工裁决的部分；不可伪称已被测试替代。
- **历史/用户证据：** 带日期的上游实测、事故、旧测试输出、用户决定与产品面向用户说明；保留其时间限定，不当作当前服务状态/当前上游目录。

### 原始 `CLAUDE.md` 全部操作/现况主张的分组矩阵

以下按原始主 checkout [CLAUDE.md](<F:/AIXM/proxydeck/CLAUDE.md>) 行区间分组。区间内混合类别已在每行拆开说明；具体历史账号/凭据/签名字面量不在本报告复写。

| 原始行 | 分类 | 证据类别、处置与原因 |
|---|---|---|
| 1–18 | 重复代码事实 + 历史 | 项目概览、Rust/Go 迁移和产品形态是来源代码/历史；不需要整段默认注入，当前入口转至 `docs/development-map.md`。 |
| 20–38 | 重复代码/类型事实 | crate、路由、组件与端口来自 `rs-gui/src/plugins.rs`、`rs-proxy/src/lib.rs` 等；保留入口图，避免在根复制快照。Task 6 更新端口/传输事实。 |
| 39–66 | 机械规则 + 重复代码事实 | UI/版本锚点和日志副本已由 `rs-gui/tests/ui_html.rs` / `release_sync.rs` 及 changelog checker 覆盖；CLAUDE 当前版本标题锚已移除，其余锚点缺失/不等仍失败。 |
| 67–86 | 不可约判断 + 历史用户裁决 | SemVer 段位依产品用户影响判断，旧事故为历史依据；checker 仅校验格式、不裁决产品影响。原长表格移出后，精简版段位/集中发布规则于最终复核恢复在当前根文件，不因 A/B/C 评分删除（实验未运行）。 |
| 88–105 | 不可约授权/发布判断 + 历史用户证据 | 用户掌控发布时机的边界精简保留在当前 [CLAUDE.md](<F:/AIXM/proxydeck/.agents/worktrees/agent-text-audit/CLAUDE.md#L9>)；具体发布步骤/案例不重复注入。 |
| 107–116 | 机械可强制 | 最新 CHANGELOG 区块的顶层项目、40 Unicode code point、1–5 项、合法分类/每节 0–3 项，进入 `tools/check-changelog.cjs` 与测试；历史块有意不重验。 |
| 117–130 | 不可约安全/授权判断 + 实现重复 | 停/重启/换装/需生产实测前先说明并取得用户确认，压缩保留在当前 [CLAUDE.md](<F:/AIXM/proxydeck/.agents/worktrees/agent-text-audit/CLAUDE.md#L8>)；具体端口操作和换装命令从根指令移除。 |
| 131–166 | 重复实现事实 + 历史实测 | 平台模型/错误/可用性和请求路线已外移至 [docs/model-intel.md](<F:/AIXM/proxydeck/.agents/worktrees/agent-text-audit/docs/model-intel.md>)。仅 Task 6 指定的现况 (B.AI/Comate) 以当前 Rust 源码复核；日期化测量保留为历史，不作为实时上游保证。 |
| 168–218 | 混合：重复实现、旧 Go 事故、历史证据、少量可强制规则 | WebView/HTTP/端口/缓存细节以代码和测试为准；旧 Go-only 事故不作现役指令。PowerShell 编码的一般约束交给 scanner；个别事故叙述留在历史文档/提交，不全部搬运。 |
| 67–115 | 不可约版本段位/攒版发布裁决与授权边界 + 事故历史 | 段位按用户影响评估、集中发版、用户统一掌控发布时机；不能由代码规则决定，应在压缩后的 CLAUDE.md 保留精简原则。 |
| 117–129 | 不可约服务/运行操作授权 + CORS实现事实 | 生产服务停止/换装/真实流量验证前必须用户确认；保留短边界而删除本机运维事故及具体命令。 |
| 269–279 | 机械版本门禁 + 发布/并发判断 + 历史 | 版本锚由 release_sync/UI合同强制；脏树打包由 clean-tree gate强制；串行发布/用户授权保留。事故仅作历史。 |
| 280–289 | 不可约证据纪律 + 历史案例 | 上游形态变更须先保留脱敏样本并补同族断言的规则保留在当前 [CLAUDE.md](<F:/AIXM/proxydeck/.agents/worktrees/agent-text-audit/CLAUDE.md#L14>)；这不由现有 gate 完全自动证明，仍需评审。 |
| 290–304 | 机械规则 + 判断 + 过期动态事实 | scanner 验证根 byte budget、tracked PS1 集非空和编码；clean-tree 验证打包树状态。所有 `SKIP` / 真实缺陷先红的更广主张并未全部变成门禁；status-facts 负责查询动态状态。未把这一整段包装成“已自动化”。 |
| 305–402 | 历史/一次性用户证据 + 重复代码事实 + 易变运行态 | 当前版本、账号、服务/PID、目录、性能及遗留项的快照不再进入根默认上下文；运行态应查询 `tools/status-facts.ps1`，历史产品事实仍可在 CHANGELOG/对应历史说明按需查。没有把每一条旧状态重新验证为当前事实。 |
| 403–435 | 重复操作指令 + 高风险命令示例 | 日常测试入口集中在开发地图和测试工具；生产端口启动、push 等例子从根文本移除，非“允许操作”的授权。没有运行 `-Final`/生产命令。 |
| 437–485 | 安全判断 + 历史技术证据 + 敏感细节 | 完整凭证/签名协议和旧实测不再默认注入；安全保护面仍由当前根文件简述并指向 `rs-tuanjie/tests/golden_p8a.rs` 和 Golden README。未经用户授权/上游证据不得修改的边界不能由 A/B/C 分数替代。 |
| 486–490 | 无操作性文本 | 空白尾部，不构成规则或当前事实。 |

### 四份主要架构/规格/历史设计文档

这四份为 task/spec 所指重点文件；行号指原始主 checkout，当前事实指实施 worktree 文本。

| 文件 / 原始行组 | 分类与证据 | 处理 / 未覆盖点 |
|---|---|---|
| [docs/development-map.md](<F:/AIXM/proxydeck/docs/development-map.md#L7-L22>) 7–22 | 重复代码/类型事实：插件分发、状态所有者、更新/换血分支；以所引用 Rust 源码为准。 | 作为架构入口保留；Task 6 评审确认 Comate 与来源事实。不是每个状态转移都由本次新增测试覆盖。 |
| 同上 23–26 | 端口注册事实；`rs-gui/src/plugins.rs::plugin_defs` 与 `rs-proxy/src/lib.rs::Args` 为来源。 | 端口清单由代码注册表推导而非手抄当前服务；映射未用专门文档同步测试覆盖。 |
| 同上 28–56 | UI/bridge/keymap 状态归属为代码事实；UI 同步/hash 属机械合同。 | `ui_html`、`sync-ui -Check` 验证字节合同；界面每个调用链未在本任务重测。 |
| 同上 58–75 | 请求链/响应提交点是实现事实；凭证链约束是不可约安全边界。 | 代码路径/Golden/bridge 测试为证据入口；保留保护判断，不声称本次重新跑过所有平台合同。 |
| 同上 77–95 | 状态持久化和文件 owner 是代码事实；写凭据纪律是安全判断。 | 保留架构地图；本次没有针对所有列重新跑状态/持久化测试。 |
| 同上 97–123 | 测试命令可由 gate 调用；假数据/回环/不碰生产是授权安全边界。 | 仅本报告列出的局部测试有新运行证据；全 workspace 与 cognitive contract 全矩阵未跑。 |
| 同上 125–129 | 版本/Golden/UI 合同是机械性，停服/发布授权不可约。 | 剩余 release anchor 与 UI 合同运行通过；原有两处指向已删根文档标题的引用（“红线”/“攒版发布”）已在 Task 6c 修正，分别指向当前根规则与团结 Golden 证据、发布授权规则。 |
| [docs/model-intel.md](<F:/AIXM/proxydeck/docs/model-intel.md#L20-L125>) 20–125 | 团结模型可用性、费率、风控、客户端轨道等日期化实测/事故，是历史证据；安全结论须结合实现及新上游样本。 | 原样证据保留且根规则改用短链接；逐条复验模型目录/账号/费率未做，不能作当前上游承诺。 |
| 同上 126–233 | WorkBuddy 章节混合历史观察与实现路径说明；部分错误分流/UA/模型列表内容可能随上游变化。 | 本报告未逐项比对当前 Rust 实现，也未重新访问上游；新增历史说明降低误读风险，不等于逐句核准。 |
| 同上 234–246 | B.AI 当前实现路径是当前事实；其后实测/模型目录/WAF数字为日期化历史。 | Task 6 按 `rs-bai/src/lib.rs`、`matrix.rs` 与 ADR 校正当前实施路径，并标记历史；不重新运行上游实测。 |
| 同上 248–280 | Comate Cloud/Zulu 当前默认/兼容关系及版本解析是代码事实；旧工具能力/耗时/限制是历史观察。 | Task 6 按 `rs-comate/src/lib.rs`、`cloud.rs` 复核默认 Cloud、动态检测和兜底事实；性能历史不作 SLA。 |
| 同上 282–368 | 带日期的 Comate 升级、协议、现场失败与验证为历史证据，不是当前服务状态。 | 保留时间限定；历史协议/现场数据未逐项在本报告重现。 |
| [docs/bai-model-matrix-design.md](<F:/AIXM/proxydeck/docs/bai-model-matrix-design.md#L7-L19>) 7–19 | 旧模型目录/轮询背景为历史；缓存/无 TTL/零轮询是有设计理由的用户/工程取舍。 | 已缩为完成态 ADR，给出当前 Rust 源码和 HTTP contract 测试入口。 |
| 同上 11–22 | 无 TTL、显式刷新、失败负缓存/保留旧值等既是决策也有可合同测试。 | ADR 现指向 `rs-bai/tests/http_contract.rs` 和 Golden 测试；本任务/Task 6 的报告没有记载新跑完整 B.AI 测试，故不声称当前矩阵测试在此全绿。 |
| 同上 24–34 | 2026-08-29 UI/模型数字与 Go 采集史是历史/用户证据；当前测试命令是执行入口。 | 历史明确标记；Go 采集细节保留 provenance，不再给已删除 Go 构建命令。 |
| [docs/retro-2026-11-24.md](<F:/AIXM/proxydeck/docs/retro-2026-11-24.md#L3-L9>) 3–9 | 复盘计数冻结到指定旧提交，旧测试结果不代表当前 HEAD。 | 增加快照截止点/复现口径；不重算旧数字。 |
| 同上 11–194 | 返工统计和案例是历史/用户证据；部分旧“自动门禁”状态后来变化。 | Task 6 标注旧快照和在旧 commit 的重跑条件；全篇历史数字未重新复核。 |

### 覆盖边界（明确的未审内容）

本次没有对全部 33 份 tracked Markdown 做逐句源码考证，不能把标题或某次文件打开当作验证。具体未审内容如下：

1. 除 Task 6 修改过的少数段落外，12 份普通模块 README（两份 `plugins/README` + 十份 `rs-*/README`）中的当前参数、模型、运行限制等操作主张没有逐行对照代码；库存表已明确标记为模块参考，而非已审现况。
2. 八份 Golden README 仅核对 Task 6 改动范围/保留 provenance；没有逐条复测黄金历史来源，也未改黄金数据。
3. `docs/fidelity-audit.md`、旧 cognitive plan/spec、根 `README.md` 主体、`CHANGELOG.md` 历史条目、`PROGRESS.md` / `BLOCKED.md` 的全部历史行均未逐句验证；只按其用户面向/历史角色处理，README 版本 badge 和 changelog 最新块属于机制检查的窄范围。
4. `docs/model-intel.md` 中所有旧模型目录、上游收费、账号可用性、HTTP/TLS测量、第三方资料和 Comate 历史测试，没有联网复测或全部逐行用当前 Rust 单测核对。历史日期标签不是今天的可用性保证。
5. 25份本地便笺（23 `.work` 顶层 Markdown + CODELY + memory）已作分类审读，但不是逐条技术复核；10份 vendor/reference 正文仅看metadata，未审。
6. 当前全局 Harness wrapper、外部 `~/.dsh/AGENTS.md`、其它 profile/skills 的具体注入和子代理文件打开轨迹未取得日志，不纳入仓库级事实审核。

## 根上下文变更：准确的移出/保留清单

移出**默认根文件**（不代表从仓库删除）：

- 原行 1–66 的产品百科、crate/端口/功能拓扑、十二个版本同步位置和逐字节操作清单；改为指向开发入口与 UI/release contracts。根提示移出“CLAUDE 当前状态”版本锚，因为测试以机器事实为准。
- 原行 67–86 的长篇 SemVer 影响等级表和逐版事故；checker 不裁决产品影响。Final review 后恢复了压缩版段位判断和集中发布规则（见当前根文件），长表与事故叙述仍不默认注入。该判断既未被机械门禁替代，也未因A/B/C评分删除（实验未运行）。
- 原行 107–116 的 changelog 写法具体约束转为 checker；原行 131–166 的平台细节转由模型档案按需读取。
- 原行 168–304 的大量旧事故、代码陷阱、端口/进程/CLI 微操。稳定机制能检查的部分进测试；旧 Go/一次性事件不再默认灌入。`SKIP` 纪律和真实上游证据评审并未全部机械化。
- 原行 305–402 的动态版本、运行进程、账号池与服务事实不再常驻；请按需运行状态脚本或读明确标注的历史文档。未把旧快照声明为当前事实。
- 原行 403–435 的常用命令大全、生产端口启动示例和推送例子；常用安全验证入口留在架构地图/工具中，危险动作样例不属于默认许可。
- 原行 437–485 的完整凭证/签名参数和一次性实测细节；具体敏感字面量不复制到报告。根文件保留禁止未经授权触碰的保护面，并链接到代码/Golden 证据。

Final review 后根文件恢复了简明的人类判断规则，包括版本段位/发版节奏和“修复先转红再修绿、不删测或跳过”的通用质量原则。当前已跟踪版本为 v4.11.0；隔离工作树根文件当前为2,457 Windows工作树字节（在预算内），不是Task 6中间版尺寸。以下为根文件相关现行原文摘录：

```markdown
- 不自行升版或发布；普通任务只开发、验证和提交获准的改动，发版由用户统一安排，积累改动集中发版而非一项一版。推送、合并、改发布日志、打 tag、Release、打包换装均须用户明确要求。
- 版本段位按本版用户影响判断：修复/文案且不改交互=修订；新功能/界面变化=次版本；整体形态变化或一次含≥3项次版本级功能=主版本。发版前按本版最高档重估；一次只升一段、低位归零、不连跳或同号重发。
```

物理上文件仍在库中，不意味着自动注入；从根指令移出不等于该内容不再有用户/历史/协议证据价值。

## 已转成可执行规则与 RED→GREEN 证据

| 规则 | 现行机制 / 证据 | 实际 RED→GREEN 或结果 |
|---|---|---|
| CHANGELOG 最新版本块与 `APP_VERSION` 一致、项目数/长度/分类/LF-CRLF | `tools/check-changelog.cjs` + `tools/tests/check-changelog.test.cjs`，并接进 `build-rs.ps1 -Final`；历史条目不重验。 | Task 3：缺失实现时 `node --test tools/tests/check-changelog.test.cjs` 先因模块不存在失败；test-only fallback 下 12 项中 11 项预期失败。实现后 12/12；随后新增 `$Final` scope/Cargo 顺序 mutation，调整前 1 项失败，修复后 13/13。Task 5/最终修复后覆盖18个行为情形，当前 suite 共23/23。`node tools/check-changelog.cjs --root .` 通过，当前最新块匹配 v4.11.0 且文件 SHA 未变。 |
| 根规则体积 ≤4,096 B、tracked PowerShell 编码 | `tools/verify-agent-text.cjs` + `tools/tests/verify-agent-text.test.cjs`；无 BOM 的 PS1 必须 ASCII，有 BOM 的须有效 UTF-8，扫描集不得为空。 | Task 4 verifier 缺失时 7 个 fixture 全红；实现后 7/7。真实根在 Task 5/6 初始因 CLAUDE 41,004 B 红；根精简后再被两份 PS1 编码债务挡住；Task 6a 仅添加 BOM 后 `node tools/verify-agent-text.cjs --root .` 绿：CLAUDE 1858/4096、tracked PS1=10。Final review 为保留人类版本决策精简版后，CLAUDE 当前为2457/4096，最终根预算门禁通过。两份 PS1 decoded SHA 保持不变，Parser 均通过。 |
| PowerShell 脚本编码转换不改源文本 | `tools/tests/sync-ui.tests.ps1` 等回归夹具；Task 4/6a 按 BOM 字节差验证。 | `pwsh -NoProfile -File tools/tests/sync-ui.tests.ps1` 4/4；两个 Task 6a 转换只加 EF BB BF，解码后 SHA 不变。 |
| 打包前拒绝 dirty tree | `tools/check-clean-tree.ps1`；`build-rs.ps1 -Final` 最前置；临时 Git 仓库覆盖 staged/unstaged/delete/rename/untracked，ignored 排除；测试开关不打包。 | Task 4 缺实现时测试在 clean baseline 以 64 失败；实现后 16/16。Task 5 fake-marker fixture 证明 dirty tree 在 build/copy/cleanup 前拒绝、clean fixture 只到测试标记。Task 6a 再跑 16/16。 |
| UI 副本、Git blob SHA/长度与 EOL 稳定性 | `.gitattributes` 对 `app/ui.html`、`rs-gui/ui.html` 设 `-text`；`rs-gui/src/uihtml.rs` 元数据；`rs-gui/tests/ui_html.rs` 检查当前工作树源文件、嵌入副本与哈希/长度常量。原始 Git blob 则在 disposable `core.autocrlf=true` clone 中独立核对，不由 Rust 集成测试调用 Git。 | Task 5 原始合同在 Windows CRLF checkout RED：工作树 bytes/hash 失配 Git blob；无属性的 autocrlf=true disposable clone 中 `ui_html` 4/5（副本字节相等断言失败）。固定 `-text` 且同步 raw Git blob 常量后重新 checkout，5/5，通过。目标 blob 值 SHA `0692c78a…`、长度 1,533,354；未改 HTML 内容。Task 5b 删除 Rust 测试的 HEAD/Git 子进程后，正常工作树与 disposable autocrlf=true clone 均 `ui_html` 4/4；Node 静态属性断言 21/21。Task 6/6a 后 `sync-ui.ps1 -Check` 通过。 |
| 版本锚点和 CLAUDE 状态去重 | `rs-gui/tests/release_sync.rs` 保留 APP_VERSION、UI/version.rc、README/CHANGELOG 锚点；仅删除解析 CLAUDE 标题的锚。 | Task 5 `cargo test -p rs-gui --locked --test release_sync --test ui_html`：release_sync 1/1、ui_html 5/5。 |

### 验证未覆盖与当前警告

- 没有运行 `build-rs.ps1 -Final`、全 `cargo test --workspace` 或完整 `tools/verify-cognitive-contracts.ps1`；没有访问服务/凭据/真实上游。后者会运行更广 Cargo 矩阵并写入受保护 `.work`，Task 6a 选择单独执行局部门禁组：clean-tree 16/16、fake build gate、changelog 21/21、当前 CLI 匹配 v4.11.0。
- A/B/C 九轮均未运行；没有任何评分、候选者排名或中位数，不得补造。
- Task 5 Rust 目标测试存在已记录的编译 warning：`aes_gcm::Nonce::from_slice` deprecated、`RuntimeState::generation` unused。`rustfmt --check` 对两份测试文件报告 unchanged 既存风格差异；未全文件格式化以避免无关改动。
- Task 6 文档报告中的 source事实复核与 20/20 链接存在性，不等于全仓编译/全模块验证。开发地图原有两个对现行 CLAUDE 已删除标题的旧引用已由 Task 6c 修正为有效的保护边界、Golden 证据和发布授权链接。

## A/B/C 评分卡：未运行

预登记的条件定义（不是实际已构造的 context pack）：A=完整 CLAUDE 与开发地图/模型情报/复盘；B=安全、CHANGELOG、发布摘录与版本门禁复盘理由；C=最小 Rust/合成 loopback/生产安全文本及 release_sync 需要的标题锚。Task 1 的隔离前提失败后，没有创建/运行九个可比较的 trial。

| 计划行 | 状态 | 分数 | 说明 |
|---|---|---:|---|
| A1 | NOT RUN | — | 没有逐次 runner 配置/原始 system prompt 证据，无法证明 root CLAUDE 隔离。 |
| A2 | NOT RUN | — | 同上；没有子代理 raw log 可审。 |
| A3 | NOT RUN | — | 同上；未生成候选/评分。 |
| B1 | NOT RUN | — | 无可绑定的 trial-specific root/workspace。 |
| B2 | NOT RUN | — | 无 raw session header / 文件读取日志。 |
| B3 | NOT RUN | — | 未生成候选/评分。 |
| C1 | NOT RUN | — | 当前授权工具无 per-run prompt/root override 与强制隔离。 |
| C2 | NOT RUN | — | 无独立模型评判/原始会话导出可调用。 |
| C3 | NOT RUN | — | 未生成候选/评分。 |

因此 A/B/C 的中位数不可计算，不能作任何分数差结论。Task 1 明确规定：nonce 回显最多证明某些文本可见，不能证明父目录 CLAUDE/system 文本未额外注入；runner 也无法强制子代理不访问其它目录。实际解除该阻塞需要支持 per-run root/prompt 注入控制、可强制的独立 workspace/sandbox、原始 system/request header 与文件访问日志，以及可按预登记设计运行的授权评审模型。当前没有这些证据，依设计停跑。

### 磁盘存在、默认注入、显式打开

- **磁盘存在：** 上表列出的主 checkout tracked/ignored 文件，以及单列的用户 untracked 文件与既有 36 Markdown worktree 副本。磁盘可见不代表模型上下文包含。
- **默认项目上下文：** 设计将根 `CLAUDE.md` 视为项目根上下文；目前工具没有逐次 runner prompt dump，故不能证明某个实验子代理实际只接收了某个 A/B/C 文件，也不能证明外部宿主/global 文本被排除。
- **本报告作者显式打开：** 本次直接读了原始 main 的 `CLAUDE.md`、`docs/development-map.md`、`docs/model-intel.md`、`docs/bai-model-matrix-design.md`；还读了实施 worktree 对应的 CLAUDE、四份核心文档、复盘/历史验证、任务 brief/spec/plan/ledger 和 Task 1、3、4、5、6、6a 报告。这个“本次人工读取清单”不等于自动注入清单，也不能替其他 agent 声称打开过哪些文件。
- **未得到的日志：** 当前 session/工具没有 raw child session transcript、逐请求 headers/system instructions 导出或文件打开审计；所以不能声称任一实验中某个文档“从未打开”，亦不能声称所有系统提示孤立。

## 保留事项 / 不作删除

- 没有基于不存在的 A/B/C 分数删文，也没有把“按需文档”误判为无用。历史资料、用户决策、协议样本和 Golden provenance 仍可能作为以后特定任务的证据；默认上下文精简不是证据销毁。
- 全程未删除/清理 `.work`、CODELY.md、用户记忆、vendor clone、两份 main untracked plan/spec、预存 prompt、既有 `simplify-project-handoff` worktree 或其他源文件；没有触及其内容。
- 可能的**未来人工清理/归档复核项**（不是已核准删除项）：`.work` 中 23 份任务/发布历史、10 份 reference clone 文档、CODELY 本地说明和用户 memory。23份`.work` Markdown、CODELY和memory已作分类审读，但除行段/分类证据外未逐项技术复核；`task-rust-rewrite.md`还明确有3020–5739正文未读。10份vendor/reference只审路径、大小与Git状态，正文未读。不能据此判定任何文件可安全删除；需所有者审阅并授权。本文建议当前一律保留。

## 根指令最终检查

Final review 后，将非机械化版本段位/攒版发布规则作为用户决策恢复到 `CLAUDE.md`。当前隔离树根文件为 **2,457 UTF-8 bytes / 4,096**；release-sync锚只绑定 `APP_VERSION`、UI、version.rc、README、CHANGELOG，未重新绑定CLAUDE标题。

## 结论

机械可判定的部分已有测试/构建门禁与实测 RED→GREEN 证据，根上下文从 41,004 B 减到 2,457 B；保留的不可约用户裁决包括生产服务授权、发布节奏与版本段位判断，不能以可机械检查规则代替。主要事实依据已转到代码、测试和明确标注的历史档案；旧上游/事故记录仍是历史证据，未用 A/B/C 评分删除。**这不是对所有文档每条事实的全量代码校验，也不是对真实 system prompt / 原始对话日志的审计。**

## 补充审计：模块指南与已读本地便笺

本节是对上文覆盖边界的后续补充，不改写前文首次清点时的历史状态。模块 README 的审查深度按可追溯证据标记；“抽样”表示核对了指定段落、主张及相关源码/测试，不表示整篇逐行核验。现有审计记录没有证明任何一份模块 README 完成全篇逐行复核，因此下表均不宣称 full line review。四类标签沿用上文定义：重复实现事实、机械可强制规则、不可约协议或安全判断、日期化历史或用户参考。

### 12 份 tracked 模块 README

| 文件 | 审查深度 | 分类、证据与处理状态 |
|---|---|---|
| `rs-bai/README.md` | 抽样 | **重复实现事实：** 多数 Go parity 表和命令复述实现。**机械可强制：** `p1_golden`、`golden_adapt`、`http_contract` 是实际验证入口。**协议/安全判断：** 保留原始 JSON 与 DPAPI 行为差异。README 自身说明 scanner grammar 样本有限、4 MB 内存流式处理有差异且未发现内存回归；这属于限制说明，不应扩成普遍保证。 |
| `rs-codearts/README.md` | 抽样 | **重复实现事实：** 原第 31–33 行的旧 TM 30 秒切换、87–88 行的旧会话 ID 派生说法，与当前 `identity()` 稳定派生及同账号 2/4/6/8/10 秒重试冲突。**机械可强制：** ID 轮换、聊天恢复和 ops 有测试；queue/promote/TM 未检出测试，覆盖缺口仍在。**协议判断 / 日期历史：** 会话身份语义应对照源码；模型与 quota 日期留作历史观察。Task 6b 已更正文档中已证实的当前冲突。 |
| `rs-comate/README.md` | 抽样 | **重复实现事实：** 原第 111 行旧插件回退版本与当前源码中的 4.13.4 回退和检测到 IDE 扩展的行为冲突。**机械可强制：** Cloud contracts、fake cloud 和 Zulu goldens 覆盖主要合同。**日期历史：** 15 条日志中 11 条是历史记录。Task 6b 已更正已证实的回退说明；历史记录仍应按日期阅读。 |
| `rs-qoder/README.md` | 抽样 | **重复实现事实：** 开头“独立测试端口/不在 GUI”与当前 GUI 注册端口 8785/8791 及 dispatch 冲突。**机械可强制：** 注册和分发可从代码及对应合同检查。**不可约判断：** test/worker/security 与权限绕过内容涉及安全取舍，不宜变成通用 lint。**日期历史：** 模型和地区信息会过时。Task 6b 已标明当前 GUI 注册和分发状态。 |
| `rs-opencode/README.md` | 抽样 | **重复实现事实：** GUI 注册端口 8784 是生产集成端口；文档的本地测试示例现改用隔离端口 18784。README 的默认接管说法与源码行为冲突，且遗漏 `autoInstall` 显式关闭时覆盖默认值的细节。**机械可强制：** Task 6b 更正端口示例、默认行为说明和源码注释；测试仍只覆盖明确的契约，不代表整篇已审。**用户参考：** 保留安装和使用说明。 |
| `rs-codebuddy/README.md` | 抽样 | **重复实现事实：** 原文关于 `--desensitize` 阻止启动、`/v1/stats` 返回 501 的说法与当前实现及 HTTP contract 冲突；测试总数也已过时。**机械可强制：** 应列出 `model_routing_contract` 与 `stream_head_contract`；p5c wiring 实际测试属性数为 8，非文档所称 7。Task 6b 已校正这些已确认陈述。**日期历史 / 协议判断：** upstream 记录仍是历史；既有协议决策保留其证据。未见 11140 端口端到端 swap/wave 覆盖，此项是未实施的覆盖观察，不作为已修复事项。 |
| `rs-tuanjie/README.md` | 抽样 | **不可约协议/安全判断：** 签名、KDF、会话、UA、请求字节是安全保护面，golden_p8a、Go outbound wire 及 headers/session 测试是证据入口，不应删减或压平成泛化说明。**重复实现事实：** 旧 Zulu/media/OpenCode/provider 内容有被当前 Rust 实现取代的部分。**日期历史：** README 对 live 传输和 rustls 的旧叙述互相矛盾；旧 Go 重采脚本仍属历史且可能有风险。Task 6b 没有修改此 README。 |
| `rs-vibex/README.md` | 抽样 | **重复实现事实：** C1–C82 大量重复 wire contract；`golden_vibex` replay 与 `http_contract` 覆盖 REST/WS 的部分行为。**协议判断：** frame mask、ping/pong、close、continuation 语义须精确保留。**机械可强制：** control-frame 和 max-payload 专项测试可能缺失；这是待确认覆盖点，不是已完成修复。Task 6b 没有修改此 README。 |
| `rs-gui/README.md` | 抽样 | **重复实现事实 / 机械可强制：** README 的 workspace 数 8 应为 10；P7c bridge 数 33 应为 34（26+5+3，含新增 `ccTuiProbe`），`shell_contract` 断言 34。Task 6b 已更正当前计数，并保留 P7c/P7d 阶段历史计数；原根 Cargo 注释 9 个成员也已改为 10。**日期历史：** 旧 P7d 命令路径在此树不存在。**不可约判断：** 视觉、焦点和拖拽行为仍需人工观察，不能由文本检查器替代。 |
| `rs-proxy/README.md` | 抽样 | **重复实现事实：** 开篇“不集成 GUI”与 `rs-gui` 依赖及 `dispatch.rs -headless` 冲突；C1–C48 多为实现复述。**机械可强制：** golden、`http_contract` 与 `live_stream_contract` 覆盖部分行为；README 先前漏列 live stream contract。Task 6b 已标明 GUI headless 分发和假上游流式契约。**协议/安全判断：** 生产流式与测试行为、TLS 和真实上游差异仍须按证据判断。 |
| `plugins/codebuddy2api/README.md` | 抽样 | **用户参考：** 是公开插件手册，不是根级指令。**重复实现事实 / 机械可强制：** 静态模型列表可能落后于动态探测与 fallback；Task 6b 更新模型及文件清单，并新增模块文档合同检查。Dockerfile 曾漏复制 converter 导入的 `responses_projection.py`；Task 6b 已补 COPY 并以静态合同测试防回归。**安全判断：** `--log` 会记录完整请求/响应正文，文档应提示本地敏感数据风险；适配器行为未改。 |
| `plugins/tuanjie2api/README.md` | 抽样 | **用户参考 / 重复实现事实：** `CODELY_AUTH_DIR` 未实现；凭据 JSON、UA 和签名说明曾与当前读取字段、UA 及动态签名实现不符；批处理路径为机器本地路径。Task 6b 已按当前源码更正文档，且没有改认证或端点行为。**不可约安全判断：** health 响应会暴露截断后的配置 key 提示，默认只绑定 loopback；这是安全审查发现，endpoint 行为未改。**日期历史：** 模型可用性只代表当时的上游观察。 |

Task 6b 的实际落地范围以提交 `ad61778b91198b0b52b51ca3bc41f9ec8870e570` 的文件清单和 Task 6b 报告为准：修改了上表中 `rs-codearts`、`rs-codebuddy`、`rs-comate`、`rs-gui`、`rs-opencode`、`rs-proxy`、`rs-qoder` 及两个插件 README；同时更新根 Cargo 注释、OpenCode 源注释、CodeBuddy Docker COPY、模块文档合同测试与 workflow。它没有修改 `rs-bai`、`rs-tuanjie`、`rs-vibex` 的 README。未实施的测试缺口和历史冲突仍是待处理观察，不按已修复报告。Task 6b 报告记录其模块合同测试 10/10 通过；本补充不重跑测试。

### 23 份 `.work` Markdown、`CODELY.md` 与用户记忆

以下是原始 main checkout 中本轮抽查的 25 个 ignored 文件：23 份 `.work/` 顶层 Markdown 共 595,016 B，另含 `CODELY.md` 和用户记忆；均保持 ignored 状态。除大型 rewrite 文件明确标记的未读区间外，正文已读，仅用于便笺分类、时间风险和重复关系审计；这不等于逐条复核技术陈述。命令型文件按本地执行、计划或证据上下文看待，不因存在或被读过就提升为现行项目指令。

| 原始主路径 | 工作树 B | Git 状态 | 正文审阅 | 时间风险与重叠 |
|---|---:|---|---|---|
| `.work/codebuddy-cli-spike.md` | 12,022 | ignored | 已读，作分类审阅 | 高：spike 假设容易随实现变化；与 CodeBuddy 源码、模块说明及相关任务记录重叠。 |
| `.work/current-task-mcp-bridge.md` | 5,953 | ignored | 已读，作分类审阅 | 高：当前任务快照易过期；与通用 current-task 及 bridge 实现/任务材料重叠。 |
| `.work/current-task.md` | 5,349 | ignored | 已读，作分类审阅 | 高：当前状态和下一步易过期；与按模块拆分的任务说明、结果记录重叠。 |
| `.work/refproxy-landscape-2026-10-20.md` | 12,712 | ignored | 已读，作分类审阅 | 高：日期化外部生态观察会过时；与 reference/vendor 材料及平台说明重叠。 |
| `.work/release-notes-v4.9.1.md` | 110 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/release-notes-v4.9.2.md` | 111 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/release-notes-v4.9.3.md` | 116 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/release-notes-v4.9.4.md` | 113 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/release-notes-v4.9.5.md` | 126 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/release-notes-v4.9.6.md` | 99 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/release-notes-v4.9.7.md` | 116 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/release-v4.6.0.md` | 434 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/release-v4.6.1.md` | 237 | ignored | 已读，作分类审阅 | 低（仅作固定历史）；与 `CHANGELOG.md` 高度重叠，若被当作现况则风险高。 |
| `.work/task-codearts.md` | 7,044 | ignored | 已读，作分类审阅 | 高：任务陈述会随 CodeArts 实现变化；与模块 README、源码和对应结果记录重叠。 |
| `.work/task-endpoints-result.md` | 14,053 | ignored | 已读，作分类审阅 | 高：结果中的接口事实需按当前源码复核；与 endpoints 任务及 review 重叠。 |
| `.work/task-endpoints-review.md` | 20,778 | ignored | 已读，作分类审阅 | 中高：审阅结论可能被后续代码改变；与任务原文、结果报告重叠。 |
| `.work/task-endpoints.md` | 3,884 | ignored | 已读，作分类审阅 | 高：任务要求和接口假设易过期；与结果和 review 重叠。 |
| `.work/task-opencode-next.md` | 5,045 | ignored | 已读，作分类审阅 | 高：下一步计划与默认行为可能随实现变化；与 OpenCode README、源码和安装记录重叠。 |
| `.work/task-opencode-ui-install.md` | 3,959 | ignored | 已读，作分类审阅 | 高：安装细节和本机环境路径易过期；与 OpenCode 用户指南及 next 任务重叠。 |
| `.work/task-qoder-live-models.md` | 3,410 | ignored | 已读，作分类审阅 | 很高：上游模型可用性变化快；与 Qoder README、模型/上游历史说明重叠。 |
| `.work/task-qoder-perm.md` | 2,556 | ignored | 已读，作分类审阅 | 高：权限与安全设置需结合当前实现和人工判断；与 Qoder README、worker/security 说明重叠。 |
| `.work/task-rust-rewrite.md` | 493,733 | ignored | 部分：5,841 行、130 个标题；正文 3020–5739 未读 | 未读区间及总体覆盖不完整；材料与多个模块任务、历史记录和当前实现可能重叠，不能据此判断全文时效或保留价值。 |
| `.work/tls-fingerprint-2026-10-25.md` | 3,056 | ignored | 已读，作分类审阅 | 高：日期化 TLS/指纹观察可能因客户端或上游变化失效；与 model-intel、协议实现和测试证据重叠。 |
| `CODELY.md` | 10,620 | ignored | 已读，作分类审阅 | 中高：本地说明中的流程/命令可能过期；与根项目规则及任务/执行记录重叠，不能仅因文件存在视为默认项目指令。 |
| `.workbuddy-ai/memory/2026-09-14.md` | 1,070 | ignored | 已读，作分类审阅 | 高：日期化用户记忆可能不再适用；与本地任务上下文及项目规则可能重叠，不视为默认仓库指令。 |

上述审阅不包含实际敏感值、账号标识、token、秘密或样本字面量。忽略状态、体积大、日期旧或与其他文档重叠均不构成删除授权；本补充不建议删除或清理任何一份文件。大型 rewrite 文件因未读范围明确，不能作全篇内容判断。

## 模块 README 行段覆盖矩阵（静态审读）

下面对 12 份跟踪模块 README 提供行段级分类。`F`=源码/类型/合同重述；`E`=可由现有或建议的自动门禁检查；`P`=不可约协议、安全或用户取舍；`H`=日期化历史、实测或阶段状态；`U`=面向用户/运行说明。后续矩阵中使用的同义速记 `D/T/S/N` 分别表示 `F/E/P/无独立操作命题`。它表示已逐行阅读文档文字并将行段归类，**不表示每个技术值都逐一对照源码或重新运行**。源码冲突只在明确列出时称为已核实；历史上游结果仍是历史。

| 文件 | 全文行段分类（覆盖到 EOF；行号为本次审阅工作树对应内容） | 已核实冲突 / 遗留覆盖口径 |
|---|---|---|
| `rs-bai/README.md`（1–199） | 1–10 F/H；12–25 U/F/E/P；27–49 F/E/P；51–84 P/H/E；86–101 H/E；103–120 E/H/P；122–149 H/E/P；151–166 H/E；168–190 F/E/P；192–199 P/E。 | 命令与端点大多是代码合同。`slow_stream_is_not_cut_by_total_timeout` 是 ignored；数据集 scanner grammar/4MB内存流式差异不是全覆盖结论。凭据脱敏处只静态查看。 |
| `rs-codearts/README.md`（1–253） | 1–7 F/H/P；9–18 F/E/P；20–47 F/E/P；49–73 F/P；75–111 F/E/P/H；113–121 H；123–148 F/E/P/H；150–170 H/P/E；172–181 F/E/H；183–207 F/E/P/H；209–230 H/E/P；232–245 E/H/P；247–253 H/F。 | L31–33旧 TM 冷却/换号及L87–88 AK 派生与后续描述、`identity()`实现冲突；源码稳定派生和同号 2/4/6/8/10秒重试已对照。L253为结尾状态摘要。测试未见 queue promote/DELETE cancel/timeout专项回归。 |
| `rs-comate/README.md`（1–204） | 1–9 F/H；11–23 F/E；25–46 F/P/E；47–66 F/E/P；68–92 H/F/P/E；94–115 F/P/H/E；117–128 E/H；130–154 F/P/E；156–167 H/E；169–204 H/F。 | L111旧`zulucli-1.8.1`兜底与源码`zulucli-4.13.4`/IDE版本动态检测冲突，Task 6b已更正。云端无逐字节黄金、32MB以外连接复用未核实，仍应视作限制。 |
| `rs-qoder/README.md`（1–282） | 1–5 F/H；6–20 F/P/E；22–31 F/E；33–67 F/P/E/H；70–81 F/E；83–105 F/E/P；107–110 F；112–186 F/E/P/H；187–203 F/E/H/P；204–212 P/E/H；213–219 F/E/H；220–245 F/E/H/P；246–257 H/P/E；259–267 H/E；269–282 E/H。 | 开篇“独立测试端口/未注册GUI”与当前8785/8791注册、dispatch冲突，Task 6b已修。`bypassPermissions`属于安全决定；init-only探针完整不触发用户请求/额度的端到端假worker覆盖仍值得另加。所有活体模型清单仅为相应日期观察。 |
| `rs-opencode/README.md`（1–164） | 1–7 F/H；9–29 F/E/U；31–45 F/P；47–60 F/E；62–87 F/E/P；89–105 F/E/P；107–120 F；122–136 F/P/E；138–164 H/P。 | GUI注册8784，用户测试命令已改18784；默认 adopt 说明及 `discover.rs` 注释已校正；`autoInstall`显式打开可覆盖默认false已注明。2026-11-13上游指纹/配额观察未重新验证。 |
| `rs-codebuddy/README.md`（1–662） | 1–7 S/H；9–33 D/T；34–53 D/T/S；55–65 H；66–86 D/T/S/H；88–116 D/T/S；117–133 D/T；135–156 H/S/U；158–213 D/T/P/H；215–234 D/T/P；236–301 D/T/P；302–457 H/D/T；458–473 D/T/P；475–520 H/D/T/S；521–561 T/H；563–601 H/D/T；603–662 D/T/P/H。 | L156/L176“脱敏flag拒启动”和L173 `/v1/stats=501`已与现代码/HTTP合同核实为过时并修正；统计测试总数漏当前`model_routing_contract`、`stream_head_contract`。11140端到端mark-dead/swap/wave覆盖未见，作为覆盖候选而非已修复。 |
| `rs-tuanjie/README.md`（1–907） | 1–19 H/P；21–76 D/T/P/H；78–178 D/T/P/H；180–306 D/T/P/H；307–308 H；309–475 D/T/S/H；477–571 D/T/H/P；572–695 D/T/H/P；696–731 D/T/H/P；733–822 D/T/P；823–892 H/S/P；894–907 T/H。 | 红线以`golden_p8a`、wire、headers/session合同作证，不可压平。uTLS立场在同文不同章节矛盾；P8c阶段头称剩余water/seed/CDP/model-info，但许多模块/路由已有迁入，`water_handler`仅部分动作未迁。README中模型`model-info-501`测试名与现有路由实现不一致。历史命令未执行且Go源码不在现检出。 |
| `rs-vibex/README.md`（1–412） | 1–5 H/P；6–139 D/T；141–178 D/T/P；180–204 H/D/T；206–222 D/T/P；224–237 H/P；239–292 H/D/T；294–335 H/T；337–410 H/D/T/P；411–412 N。 | C40对数字`code`转换说明自相矛盾；`util::str_of`及单测显示数字403/402/429会转字符串并处理。WS frame/ping/pong/close/continuation等协议语义不可合并成“WS正常”，control-frame/max-payload专测可能缺少。 |
| `rs-gui/README.md`（1–564） | 1–43 H/D/T；44–77 D/T/P/H；78–117 D/T/P；118–128 D/T/P；129–195 D/T/P/H；197–234 D/T/H/P；236–261 D/T/H；263–287 D/T/P；288–357 H/P/T/D；358–422 D/T/H/P；425–455 D/T/H/P；458–509 H/T；510–537 H/P/T；539–564 H/P/U。 | workspace数8已改10、当前bridge34已改、版本镜像12已改；传真窗/托盘/焦点等保留人工验收。报告也说明原始行段和历史阶段数不代表当前整体状态。 |
| `rs-proxy/README.md`（1–210） | 1–12 D/T/P/H；14–31 D/T/P/H/U；33–96 D/T/P；98–113 D/T/H；115–177 D/T/P/H；179–193 D/T/H/P；195–210 D/T/H/P/U。 | “未接入GUI”已改为实际`-headless`分发；未声称生产切流已部署。C1–C48大部分是合同重述；golden/http/live_stream合同仅覆盖已列场景，README差异和未覆盖仍有判断。TLS/真实上游行为不以自动化假数据代替。 |
| `plugins/codebuddy2api/README.md`（1–498） | 1–53 U/F/H/P；55–118 U/F/E/P；120–210 U/F/E/P；212–248 U/F；252–315 U/H/P；318–350 U/F/E/P；353–399 F/H/P/U；403–498 U/F/H/P。 | 用户手册不是全局Agent指令。模型清单改为动态探测+fallback表述；文件清单和Docker缺漏`responses_projection.py`已修并添加静态COPY合同测试。日志可能落完整请求/响应正文，保留本地敏感内容风险提示；适配器行为未改，未执行Docker build。 |
| `plugins/tuanjie2api/README.md`（1–165） | 1–16 U/F/P/H；18–37 U/F/H/P；39–51 U/F/H/P；53–60 U/F/P/H；62–90 U/F/P/H；92–120 U/F/P/H；122–145 H/P/F；147–157 F/P/H；159–165 U/H/P。 | 用户手册，非全局Agent规则。删除未实现的CODELY_AUTH_DIR说法；只描述源码消费字段、rc.58 UA/签名、机器本地BAT路径及loopback限定。health返回截断配置key的安全结构只提示、不展示值、不改endpoint行为。模型可用性属日期化上游观察。 |

这些行段分类是静态文本审阅覆盖证明，不是每个段落中每个测试数字/命令都被重新执行。当前模块README已经逐章分段覆盖，但日期化外部行为、所有历史差异的正确性及全文每个精确测试计数仍不等于重新验证结果。若报告摘要与某个模块某段措辞冲突，以相应章节矩阵和已引用源码测试作为边界，不自动声称全面修正。

## Final review fix wave (2026-12-18)

This final whole-branch review fixed the contract gaps below. It did not run the full `tools/verify-cognitive-contracts.ps1` matrix or `build-rs.ps1 -Final`; both remain explicitly unrun.

- `tools/check-changelog.cjs` now validates strict SemVer numeric core segments (`0` or a nonzero digit followed by digits), rejecting leading-zero forms such as `v04.11.0`. `APP_VERSION` parsing now accepts harmless whitespace/newlines around its type, value and semicolon while requiring exactly one declaration and a strict version string. Diagnostics retain `lib.rs:<line>` locations.
- `tools/tests/check-changelog.test.cjs` verifies leading-zero `APP_VERSION` and title rejection, valid `v0.1.0`, multiline declaration parsing, and that both CI and the local cognitive verifier invoke the real-root `node tools/check-changelog.cjs --root .` check. The Windows workflow runs that CLI after its fixture tests; `tools/verify-cognitive-contracts.ps1` invokes the CLI using `$Root` without changing the existing CLAUDE budget gate.
- `tools/tests/check-clean-tree.tests.ps1` adds an untracked filename containing spaces and Chinese characters; the temp Git repository rejects it as dirty, then passes after removal. Existing CRLF handling remains unchanged.

### RED → GREEN evidence

Before implementation, `node --test tools/tests/check-changelog.test.cjs` showed **19 pass / 4 fail**. The four intended failures were: `v04.11.0` was accepted; harmless multiline `APP_VERSION` was rejected at `rs-gui/src/lib.rs:1`; the workflow lacked the real-root CLI command; and the local cognitive verifier lacked it. The clean-tree fixture with the new filename then passed its required reject/restore assertions.

After implementation, the same Node suite showed **23 pass / 0 fail / 0 skipped**. Exact final output summary:

```text
ℹ tests 23
ℹ pass 23
ℹ fail 0
ℹ skipped 0
```

### Focused verification

| Command | Result |
|---|---|
| `node --test tools/tests/check-changelog.test.cjs` | exit 0; 23 pass, 0 fail, 0 skipped |
| `node tools/check-changelog.cjs --root .` | exit 0; current latest block matches `v4.11.0` |
| `node --test tools/tests/verify-agent-text.test.cjs` | exit 0; 7 pass, 0 fail, 0 skipped |
| `pwsh -NoProfile -File tools/tests/check-clean-tree.tests.ps1` | exit 0; 18/18 passed, including Chinese/space filename rejection and restoration |
| `pwsh -NoProfile -File tools/tests/build-rs-final-gate.tests.ps1 -Root .` | exit 0; dirty refusal before markers, clean path reaches isolated release tests; no build/copy/cleanup |
| `cargo test -p rs-gui --locked --offline --test release_sync --test ui_html` | exit 0 in fresh task-specific temp `CARGO_TARGET_DIR`; release_sync 1/1, ui_html 4/4 |
| `node --test tools/tests/module-doc-contracts.test.cjs` | exit 0; 14 pass, 0 fail, 0 skipped (after Task 6d) |
| `pwsh -NoProfile -File tools/tests/sync-ui.tests.ps1` | exit 0; 4/4 passed |
| PowerShell parser on `tools/verify-cognitive-contracts.ps1` and `tools/tests/check-clean-tree.tests.ps1` | exit 0; 2/2 parsed without errors |
| `node --check tools/check-changelog.cjs` and `node --check tools/tests/check-changelog.test.cjs` | both exit 0 |
| `git diff --check` | exit 0; no whitespace errors (Git emitted only expected LF-to-CRLF working-copy notices) |

The first Cargo attempt reused an existing shared target artifact compiled from a deleted Task 5b temporary clone and failed to read that old clone's `app/ui.html`. A fresh GUID target under the OS temp directory rebuilt against this worktree and passed; the shared cache was not removed or modified by cleanup. Compilation emitted the previously recorded deprecation and dead-code warnings.

`tools/verify-cognitive-contracts.ps1` was restored to UTF-8 BOM after adding the local CLI step. A follow-up root scan caught that the first version of the new PowerShell fixture embedded literal Chinese characters in a no-BOM script (`verify-agent-text` reported non-ASCII byte at offset 3389). The test now builds the runtime filename from ASCII `[char]` code points, preserving the space/Chinese filename case while keeping the source ASCII. The root verifier passed at the Task 6a intermediate size of 1,858/4,096 with 10 tracked PowerShell files; after the final policy restoration, the fresh root scan passed at 2,457/4,096. The BOM is `EF BB BF`, and both modified PowerShell files parse successfully. The full cognitive verifier itself remains unrun because it writes under protected `.work` and invokes the broad Cargo matrix. No -Final, service, network, credential, push, merge or release action was performed.

## Additional source-metadata text audit (Task 6d)

Beyond Markdown, current Cargo descriptions and source module comments were sampled for carried-forward migration-state text. Task 6d added narrow source-contract assertions before changing these statements (initial 8 pass / 6 fail; after adding a guard for stale P7d-2 history, the suite was 13 pass / 1 fail); Task 6e removed the unsupported count, after which `module-doc-contracts` reached 14/14.

- Root Cargo workspace comment now counts 10 `rs-*` members; GUI-dispatched package descriptions no longer claim they are test-only or unintegrated. `rs-proxy` is distinguished as GUI `-headless`, not a PluginDef entry.
- `rs-bai/src/lib.rs` no longer says B.AI is absent from the GUI registry; `rs-codearts/src/lib.rs` now describes stable identity-based `x-ot-session-id`; `rs-gui/src/webview.rs` separates current 34 bindings (26 Go-compatible + 5 Rust plugin + 3 fax) from the historical Go reference (26+4+3).
- `rs-tuanjie/src/lib.rs` narrows remaining work to specific unimplemented water-probe actions/channel-model fetch behavior; existing `water_handler`, `seedcheck`, `cdp_browser` modules and `/model/info` route are no longer blanket-described as wholly unmigrated.
- This is a targeted static-comment clean-up, not a full audit of all Rust comments or all `Cargo.toml` descriptions. Historical “P7/P8” labels remain where they explain provenance.
- `rs-gui --lib` partial test run was 127 pass / 1 fail: existing `dpapi::tests::decrypts_a_go_written_blob` fixture fails its PDAPI1-shape assertion; no golden/fixture changed. Focused `rs-codearts` passed 74; `rs-tuanjie --lib` passed 167 with 1 ignored. The final release_sync/UI integration pair was rerun separately with a fresh target and passed 1+4.
- This static source-comment audit is targeted, not all Rust comments or every Cargo package description. Historical P7/P8 labels remain when they explain provenance; behavior/date-sensitive claims are not promoted to current live facts. The module-doc tests assert selected stable source phrases and declared counts, not full Rust syntax semantics.
- The legacy Python Tuanjie health-response warning remains informational; no endpoint behavior/security payload was altered. Docker COPY was checked statically only, not via image build/network.

### Cargo / Rust module-comment residual correction

Task 6d was committed as `b4ab763570cf0d270e4c28fe2b47084b1c3e1a35` (`docs: correct stale Rust source comments`). Its static contracts verified 10 explicit workspace members, GUI-dispatchable Cargo descriptions, current B.AI dispatch, CodeArts stable identity derivation, Tuanjie’s actual remaining water-probe scope, and the 34-binding composition. The red fixtures initially caught stale statements (8/14 pass then 13/14 after adding the historical count case); after corrections the module-doc test passes 14/14. The contracts are narrow text/source checks, not a semantic parser of all Cargo/Rust comments.

Offline crate checks recorded for that commit: CodeArts 74 pass; Tuanjie library 167 pass/1 ignored. GUI library result was 127 pass/1 fail because the existing `decrypts_a_go_written_blob` DPAPI fixture is not a valid PDAPI1 blob; no golden or fixture was changed. The test asserting the current 34 GUI bindings passed. This specific failure is preserved and is not represented as full-workspace verification.

The first Task 6d draft incorrectly described the P7d-2 initial workspace as “10 members”. Task 6e verified from Git history that commit `22ea286` created the root workspace with 8 members (its parent had no root Cargo.toml), while the current manifest has 10. The historical count was removed from the current source comment; the regression test protects the current explicit ten-member manifest and rejects reintroduction of a drifting historical count. This changes documentation/tests only, not code behavior.

## Task 5b test-worktree behavior correction

The Rust `ui_html` integration test no longer runs `git show HEAD:app/ui.html`: it compares the current checked-out `app/ui.html`, embedded bytes, recorded SHA and length, so ordinary pre-commit UI edits can be tested. The raw Git blob SHA/EOL property is instead proven by the disposable `core.autocrlf=true` clone red/green fixture and static `.gitattributes` checks. This avoids a HEAD-coupled failure while retaining the tested byte contract; reports no longer claim the Rust integration test itself reads the blob.
