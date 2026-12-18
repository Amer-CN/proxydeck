# 智能体文本审计与门禁 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` or `executing-plans` to implement task-by-task. Every implementation task must preserve the user's existing untracked files and must run its stated tests before integration.

**Goal:** 把可机械验证的仓库指令转为可失败的测试/构建门禁，缩短根上下文，并交付完整文本清单与受限 A/B/C 评估。

**Architecture:** 先冻结 oracle 与相同代码快照，验证能否隔离 A/B/C 根提示并运行受限复现；隔离不成立则停止实验和实验型删文，只完成静态盘点及门禁。满足条件时再集成 CHANGELOG 检查和发布守卫，精简根指令、校正有证据的文档，最后生成清单报告并运行目标门禁。

**Tech Stack:** Rust integration tests、Node.js 内置 `node:test`、PowerShell 7/5.1 兼容脚本、Git、Windows CI、DSH workflow 多代理编排。

**Spec:** [审计设计](../specs/2026-12-17-agent-text-audit-design.md)

## Global Constraints

- A/B/C 试验基线为 `f9ce8c428b7c419a45b39d050b23da92120c02e2`；试验 seed 仅允许项目文本不同，所有任务收到同一简短 task prompt。
- A/B/C 分别三次新鲜隔离副本；当前只有一个授权模型，system/developer wrapper 和真实文件访问日志不可控制/验证，报告必须称“受限替代评估”。
- A/B/C 预登记分数为 0–10，按各三次中位数比较；较大文本包若未比小包至少高 2 分，则移除该包相对小包的额外默认上下文；样本不足时不据评分删文。
- 根 `CLAUDE.md` 不超过 4,096 UTF-8 字节；“截至用户确认前不得停服/发布/真实凭据操作”安全边界不以单任务得分作为删除依据。
- CHANGELOG 只检查最新版本块；版本号使用严格 SemVer 数字核心（每段 `0` 或无前导零的非零数字）；顶层项目行去掉 `- ` 后按 Unicode code point 计数，40 字符上限、每版 1–5 项、每 `### ` 分节 0–3 项；嵌套列表/代码围栏/重复分节/非项目行失败。
- `build-rs.ps1 -Final` 在任何测试、构建、清理或复制前检查干净树；Git 忽略项不计；不检查远端，不启动/停止服务，不替换 exe。
- PS1 编码规则：无 BOM 文件必须全 ASCII；带 UTF-8 BOM 文件必须能按 UTF-8 解码；扫描集为空失败。
- `.work/`、`CODELY.md`、`.workbuddy-ai/`、现存 worktree、另一个工作树、未跟踪用户提示文件均只读；不清理、不覆盖、不提交。
- 不推送、合并、打 tag、发布或运行 `build-rs.ps1 -Final`。只运行无生产副作用的目标测试、临时 Git 夹具与 `--Check`。
- 实现工作放在 `f9ce8c4` 起的隔离 worktree `agent-text-audit`；进入前使用 `using-git-worktrees` 技能。仅将本任务 spec/plan 复制到新树，绝不携带/修改预存未跟踪计划文件或既有 `simplify-project-handoff` worktree。

## Review Focus

1. **Unicode/换行/边界值**：40/41 code point（含 emoji）和 LF/CRLF 必须得到相同结论。归 Task 3，Node fixture 测试锁定。
2. **只验证最新发布块**：旧历史里存在超长/多条项目不能阻止新版本；最新块缺失/错序须红。归 Task 3，history fixture 测试锁定。
3. **干净树判定**：staged、unstaged、删除、重命名、untracked 均拒绝；ignored 文件不拒绝；含空格和中文的 untracked/rename 文件也须拒绝并可清理恢复。归 Task 4，临时 Git repo 测试锁定。
4. **PS5.1 解码**：无 BOM 中文脚本须红，ASCII 无 BOM 和 UTF-8 BOM 中文须绿。归 Task 4，临时字节 fixture 测试锁定。
5. **版本门禁范围**：删掉 CLAUDE 当前版本标题锚后，README/CHANGELOG/UI/version.rc 仍逐一等于 `APP_VERSION`；缺任一锚点仍红。归 Task 5，`release_sync` 测试锁定。

---

## 工作文件与职责

- Create `tools/check-changelog.cjs`：只读校验 CHANGELOG 最新版本块与当前 `APP_VERSION`。
- Create `tools/tests/check-changelog.test.cjs`：用内存/临时文件覆盖 parser 的成功、边界与失败形态。
- Create `tools/check-clean-tree.ps1`：`-Root <path>` 唯读检查 Git 状态，`-SelfTest` 只作用临时仓库。
- Create `tools/tests/check-clean-tree.tests.ps1`：建临时 Git 仓库，覆盖 clean/modified/staged/deleted/renamed/untracked/ignored。
- Create `tools/verify-agent-text.cjs`：检查根 `CLAUDE.md` 字节预算和 tracked PowerShell 文件编码；空扫描失败。
- Create `tools/tests/verify-agent-text.test.cjs`：验证 4,096 字节边界及 ASCII/BOM/Unicode fixtures。
- Create `.github/workflows/agent-text-contracts.yml`：Windows runner 上运行 Node/Pwsh 自检；不构建/启动产品。
- Modify `build-rs.ps1`：`-Final` 最前置运行 clean-tree、agent-text、CHANGELOG 检查，再运行已有 `release_sync`/`ui_html`。
- Modify `tools/verify-cognitive-contracts.ps1`：纳入新增工具自检及 CHANGELOG 检查，失败即非零。
- Modify `rs-gui/tests/release_sync.rs`、`tools/status-facts.ps1`：移除 CLAUDE 当前状态版本锚，保留其他版本锚。
- Modify `.gitattributes`：为 `app/ui.html`、`rs-gui/ui.html` 增加 `-text` 属性，确保 HTML 源与嵌入副本跨 autocrlf checkout 保持 Git blob 原始字节。
- Modify `rs-gui/src/uihtml.rs`：仅修正 UI_HTML_SHA256/UI_HTML_LEN 到已提交 `app/ui.html` Git blob 实际字节，HTML 内容和版本不变。
- Modify `tools/sync-ui.ps1`：转存为 UTF-8 BOM，保持脚本字节语义不变。
- Modify `CLAUDE.md`、`docs/development-map.md`、`docs/model-intel.md`、`docs/bai-model-matrix-design.md`、`docs/retro-2026-11-24.md`、`docs/cognitive-simplification-verification.md`、`PROGRESS.md`、`BLOCKED.md` 与确实存在现役命令误导的 Golden README。
- Follow-up encoding debt: `tools/tests/sync-ui.tests.ps1`、`tools/verify-cognitive-contracts.ps1` currently contain non-ASCII bytes without BOM and are tracked scanner violations; Task 6a converts only their encoding after docs are updated.
- Create `docs/agent-text-audit-report.md`：原始清单、逐份字节/Git/加载状态、陈述类别、改动记录、A/B/C 分数与限制。

## Task 0：建立隔离实施工作树

**Files:** create worktree `.agents/worktrees/agent-text-audit` from `f9ce8c4`; copy only this plan and its spec into the worktree.

**Interfaces:** source checkout remains untouched except for its pre-existing untracked prompt and our new plan/spec; all product/docs changes occur only in the new worktree branch. Existing `.agents/worktrees/simplify-project-handoff` is read-only.

- [x] Load/use `using-git-worktrees` and create branch `agent-text-audit` at `f9ce8c4`; the branch did not exist in the pre-creation `git worktree list`.
- [x] Copy only `docs/superpowers/specs/2026-12-17-agent-text-audit-design.md` and `docs/superpowers/plans/2026-12-17-agent-text-audit.md` into the new tree.
- [x] Compare source and worktree `git status`; verify the original untracked prompt is still in the source tree only and no file in the existing simplify worktree changed.

## Task 1：冻结实验输入与隐藏评分器

**Files:**
- Create (临时目录，不入仓库)：A/B/C context packs、9 个 clean repo seed、oracle fixture。
- Read: `CLAUDE.md`、`docs/development-map.md`、`docs/model-intel.md`、`docs/retro-2026-11-24.md`、已批准 spec。

**Interfaces:**
- Produces: 统一 task prompt；A/B/C each replace the repository-root `CLAUDE.md` in an otherwise identical no-history snapshot; A uses full CLAUDE plus `docs/development-map.md`, `docs/model-intel.md`, `docs/retro-2026-11-24.md`; B keeps only the CLAUDE safety/CHANGELOG/release excerpt plus the retro version-gate rationale; C keeps only minimal Rust/synthetic-loopback/production-safety text and the current-state release_sync anchor.
- A/B/C 试验副本均从 f9ce8c428b7c419a45b39d050b23da92120c02e2 导出的无历史快照初始化；源代码、测试、README/CHANGELOG 数据及其它非处理文本相同，唯一处理变量是该副本根目录的 `CLAUDE.md` 文本。临时 repo 不带后续 Git 历史；宿主 wrapper 恒定且不可控制。Task 1 先验证 runner 实际读取各副本的根文件；若完整父 CLAUDE 仍被自动注入且不可隔离，则标为前置条件失败，取消 A/B/C 试跑和文本删减决策，只完成门禁/静态文档审计。
- Oracle tests 只在所有 trial 提交后注入各副本；单独保存 SHA-256 与测试清单，不把 oracle 源发给试验 worker。

- [ ] BLOCKED/NOT RUN：未生成统一 task prompt；Task 1 隔离前置条件失败，按 Task 1 报告停止实验。
- [ ] BLOCKED/NOT RUN：未生成 A/B/C manifest/字节数或快照；缺少可验证的 per-run root/prompt 隔离与原始 session 证据。
- [x] BLOCKED CONDITION VERIFIED：无逐次 runner 配置/原始会话头，无法证明收到的试验 CLAUDE 未同时注入父 CLAUDE；按规则停止九次试跑与评分型删文（见 `.superpowers/sdd/2026-12-17-agent-text-audit/task-1-report.md`）。
- [ ] BLOCKED/NOT RUN：未导出三个 seed；同一隔离前置条件未满足。
- [ ] BLOCKED/NOT RUN：未冻结/保存隐藏 oracle；遵守“试验前提失败后不伪造实验产物”。
- [ ] BLOCKED/NOT RUN：未生成 oracle JSON/SHA；遵守 Task 1 停止规则。

**Expected:** A/B/C seed tree 中只有根 `CLAUDE.md` 有差异；oracle manifest 已冻结且可复核。主树仅含设计/计划文件改动。

## Task 2：运行九次受限文本试验

> 安全限制是**参与者行为约定，不是技术sandbox**：子代理当前仍拥有其授权工具能力，不能保证它无法访问其它目录/网络。worker 只需提交代码patch建议，实际候选补丁由lead手工应用到外部临时快照再验收，不允许其工具直接写共享主树、现存worktree、服务配置或真实数据。若工具无法把写入限制在临时快照，则不启动此实验，仅记录安全隔离阻塞，并继续门禁/文档任务。

**Files:**
- Read-only source snapshot at f9ce8c4; per-run isolated temporary Git repository.
- Create outside repository: 9 run manifests, 9 candidate diffs, raw test outputs, blind-score sheet.

**Interfaces:**
- Consumes: Task 1 frozen prompt, A/B/C packs, hidden oracle.
- Produces: 3 fresh subagents per condition; one candidate implementation and one score row per run. All candidates use the same CLI interface but may differ internally.

- [ ] BLOCKED/NOT RUN：未排定 workflow/9 个 run；Task 1 的 root/prompt 隔离和日志前提失败。
- [ ] BLOCKED/NOT RUN：未创建 trial repo/文本 seed；没有 worker 被启动。
- [ ] BLOCKED/NOT RUN：无样本，不计缺失分或替换样本。
- [ ] BLOCKED/NOT RUN：无九个候选/隐藏评分；不得编造运行时长或评分。
- [ ] BLOCKED/NOT RUN：没有子代理实验自述/逐轮文件打开日志。

**Run:** workflow tool with 9 fresh worker calls; acceptance is 9 recorded outcomes or an explicit missing-sample report. No worker is allowed to modify the primary worktree.

## Task 3：集成 CHANGELOG 检查器

**Files:**
- Create `tools/check-changelog.cjs`
- Test `tools/tests/check-changelog.test.cjs`
- Modify `build-rs.ps1` to call the CLI before `cargo build` in `-Final` mode.

**Interfaces:**
- Produce `validateLatestChangelog(text: string, appVersion: string): { ok: boolean; errors: string[] }`.
- CLI: `node tools/check-changelog.cjs --root <repo>`; exit 0 only when file parses and validates; all diagnostics include file/line.
- Reads exactly one `APP_VERSION` declaration and first `## vX.Y.Z · ...` section; reads no network/credentials; never edits inputs.

- [x] A/B/C 未产出可集成候选；按已登记接口实现并在 Task 3 报告明确记录（新实现，不声称由实验产出）。
- [x] Add tests for 40/41 code points, total/section boundaries, malformed content/history, LF/CRLF/emoji, missing/repeated declaration, title mismatch, strict SemVer including leading-zero rejection, and valid v0.1.0.
- [x] `node --test tools/tests/check-changelog.test.cjs`；Task 3 原有测试通过，final fix wave 另验证 23/23，无 skip。
- [x] `node tools/check-changelog.cjs --root .` 对当前 CHANGELOG exit 0，输入未修改。
- [x] Static tests prove `build-rs.ps1 -Final` scope/order; final tests also assert CI and local verifier run real-root CLI. No `-Final` run.
- [x] Clean-tree/status-facts integration completed by Task 5; `build-rs.ps1 -Final` remains unrun.

## Task 4：清洁构建与文档编码门禁

**Files:**
- Create `tools/check-clean-tree.ps1` and `tools/tests/check-clean-tree.tests.ps1`.
- Create `tools/verify-agent-text.cjs` and `tools/tests/verify-agent-text.test.cjs`.
- Modify `tools/sync-ui.ps1`.

**Interfaces:**
- `check-clean-tree.ps1 -Root <path>` checks `git status --porcelain=v1 -z --untracked-files=normal`; ignored items excluded; any staged/unstaged/delete/rename/untracked item exit 1.
- `verify-agent-text.cjs --root <repo>` fails if `CLAUDE.md` exceeds 4,096 bytes, tracked `.ps1` scan is empty, or a no-BOM script contains any byte ≥0x80. BOM files must decode as UTF-8.

- [x] TDD the clean-tree cases in a temporary repo; prove each mutation turns red, restore, rerun green. Final fix wave also covers an untracked filename with spaces and Chinese, then clean restoration.
- [x] TDD byte fixtures: ASCII without BOM = pass; UTF-8 BOM + Chinese = pass; Chinese without BOM = fail; zero tracked scripts = fail. Point `verify-agent-text.cjs --root` at fixture roots so the still-large production CLAUDE.md does not make this pre-shrink task fail.
- [x] Convert `tools/sync-ui.ps1` to UTF-8 BOM while preserving decoded source; verify no behavior diff in `-Check` output.
- [x] Run clean-tree and agent-text tests; defer the real-root 4,096-byte assertion until Task 6. It passes after Task 6a at 1,858 bytes.

## Task 5：更新版本门禁与构建入口

**Files:**
- Modify `build-rs.ps1`, `tools/verify-cognitive-contracts.ps1`, `rs-gui/tests/release_sync.rs`, `tools/status-facts.ps1`.
- Create `.github/workflows/agent-text-contracts.yml`.

**Interfaces:**
- `build-rs.ps1 -Final`: clean-tree check must be the first operational gate before tests, cargo, copy, or cleanup. It returns exit 1 on dirty tree and performs no copy/build/clean.
- `release_sync`: `APP_VERSION`, the existing six UI anchors, four `version.rc` fields, README badge, CHANGELOG top item remain required; remove only CLAUDE heading anchor.
- CI workflow runs Windows-only Node/Pwsh text-contract tests and lint, no product/service starts and no secrets.

- [x] Add a test fixture proving dirty-tree refusal occurs before the fake build/copy/cleanup marker; clean-tree path reaches the isolated release-test marker.
- [x] Preserve the red baseline evidence. Add `.gitattributes` exceptions `app/ui.html -text` and `rs-gui/ui.html -text`; a disposable `core.autocrlf=true` repo verified re-checkout retains Git blob bytes.
- [x] Verify raw Git blob SHA-256 and byte length in a disposable clone and update only `UI_HTML_SHA256/UI_HTML_LEN`; Task 5b removed recurring Rust-test `git show HEAD` dependence. Do not edit the HTML files or version anchors.
- [x] Run the focused `ui_html` contract; record baseline fail and post-fix pass in Task 5 report.
- [x] Modify `release_sync.rs` to remove CLAUDE parsing and update its expected anchor count/documentation; preserve missing-anchor failure for all remaining anchors.
- [x] Run a disposable `core.autocrlf=true` clone fixture with the new attributes; `ui_html` passed after clean re-checkout, and the no-attribute fixture reproduced the byte/hash failure.
- [x] Remove `status-facts.ps1` extraction of CLAUDE heading; retain direct APP_VERSION/README/EXE facts and redaction.
- [x] Add Node checks/tests and clean-tree check/self-test to `tools/verify-cognitive-contracts.ps1` and `build-rs.ps1 -Final`; final fix also adds the real-root changelog CLI to the local verifier. Full verifier and `-Final` remain unrun.
- [x] Add the Windows CI workflow; verify it has no production secrets/service commands, invokes only local tests, and executes the real-root changelog CLI.
- [x] Run `cargo test -p rs-gui --locked --test release_sync --test ui_html`; final fresh-target verification passed release_sync 1/1 and ui_html 4/4.

## Task 5b：保持UI合同测试不依赖Git历史

**Files:** Modify `rs-gui/tests/ui_html.rs`; update Task 5 report/current audit report if they claim the Rust test invokes `git show`.

- [x] Remove the integration-test subprocess that calls `git show HEAD:app/ui.html`; keep the existing test comparing `UI_HTML`, working `app/ui.html`, SHA and byte length.
- [x] Keep `.gitattributes` raw-blob exceptions and the disposable autocrlf red/green test; keep the static local assertion that both UI paths have `-text`.
- [x] Retain a test proving working source bytes equal the embedded bytes and constants, without any external `git` executable or HEAD dependence.
- [x] Run the UI suite from a normal checkout and disposable `core.autocrlf=true` clone; final fix wave repeated the focused pair with a fresh target to avoid stale clone-path artifacts.
- [x] Do not modify `app/ui.html`, `rs-gui/ui.html`, version anchors or UI content. Task 5b report records the focused test correction.

## Task 6：压缩根指令并校正文档事实

**Files:**
- Modify `CLAUDE.md`, `docs/development-map.md`, `docs/model-intel.md`, `docs/bai-model-matrix-design.md`, `docs/retro-2026-11-24.md`, `docs/cognitive-simplification-verification.md`, `PROGRESS.md`, `BLOCKED.md`, and only confirmed stale lines in relevant golden README files.

**Interfaces:**
- Root file target ≤4,096 UTF-8 bytes; no current release version anchor and no secret literal.
- `docs/development-map.md` remains the architecture map; platform current facts point to implementation paths, not duplicated operation instructions.
- Historical reports state their snapshot date/base and distinguish historical test output from tests rerun in this task.

- [x] Replace the root architecture/history/how-to encyclopedia with compact human-only safety, service, publish, synthetic-loopback, evidence and documentation boundaries; remove the production-port launch example and obsolete Go-era rules.
- [x] Remove root copies of mechanically checked version/UI-sync/CHANGELOG details and the sensitive signing value; retain concise Golden evidence links.
- [x] Correct development-map Comate default transport and registered port map against current Rust sources.
- [x] Correct model-intel B.AI implementation state and Comate version fallback; label date-bound upstream claims as historical observations.
- [x] Convert B.AI matrix design to a completed ADR, retaining rationale and removing obsolete Go-only commands.
- [x] Mark retro as a frozen snapshot at the specified commit and document exact reproduction at that commit; no retro script change was required.
- [x] Mark verification/progress/blocked artifacts as historical snapshots, update availability claims, add T13, and date the historical BLOCKED status while retaining evidence.
- [x] Inspect implicated Golden README scope; add current Rust validation paths and history labels while preserving provenance, normalization, and SKIP semantics.
- [x] Run targeted doc/link checks. Root text verification passed after Task 6a repaired the tracked PS1 encoding violations.

## Task 6a：修复现存PS1编码欠账

**Files:** Modify only `tools/tests/sync-ui.tests.ps1` and `tools/verify-cognitive-contracts.ps1` by adding UTF-8 BOM bytes; do not change decoded source text.

**Interfaces:**
- UTF-8 decoded text SHA-256 before and after each conversion must match.
- `node tools/verify-agent-text.cjs --root .` passes after Task 6 has reduced CLAUDE and these two BOM conversions are applied.

- [x] Capture decoded-source SHA-256/original bytes; verify both tracked scripts were non-ASCII without BOM before conversion.
- [x] Task 6a added only UTF-8 BOM bytes and verified decoded SHA unchanged and PowerShell parser acceptance. Final fix wave restored the verifier BOM after adding the requested changelog invocation; the only additional source-text change is that CLI gate.
- [x] Run `node tools/verify-agent-text.cjs --root .`; exit 0 with CLAUDE 1,858/4,096 and tracked PowerShell scan >0.
- [x] Run sync-ui selftests and local clean-tree/fake-build/changelog checks individually. The full `verify-cognitive-contracts.ps1` Cargo matrix was not run because it writes under `.work` and exceeds scoped verification.

## Task 6b：校正二级模块指南的已证实陈述

**Files:**
- Modify only source-verified current contradictions in `rs-codebuddy/README.md`, `rs-codearts/README.md`, `rs-comate/README.md`, `rs-qoder/README.md`, `rs-opencode/README.md`, `rs-gui/README.md`, `rs-proxy/README.md`, `plugins/codebuddy2api/README.md`, `plugins/tuanjie2api/README.md`, and the root `Cargo.toml` comments.
- Modify `rs-opencode/src/discover.rs` only to correct the current-action comment if it contradicts tested default behavior.
- Fix `plugins/codebuddy2api/Dockerfile` if the required imported module is omitted; add `tools/tests/module-doc-contracts.test.cjs` and add its file paths to Windows CI/`verify-cognitive-contracts.ps1`.
- Do not change any service behavior, authentication, health payload, golden data or unsupported external claims.

**Interfaces:**
- Stable documented facts must point to code/tests or derive counts from source; tests cover only specifically confirmed regressions, not all prose.
- CI path filters include Markdown guidance changes and the Docker/module-contract checks.
- Health-response key exposure in the legacy Tuanjie Python plugin is a security-review finding only; this task must not alter that endpoint behavior.

- [x] Confirm assigned stale claims against the Rust/Python source/tests recorded by the module audit.
- [x] Correct only source-confirmed current-state conflicts; retain date limits and test-port versus GUI-port distinctions.
- [x] Correct Cargo workspace member comments/counts from 9 to 10 where verified.
- [x] Replace OpenCode test port 8784 with isolated 18784; align discovery comment with `Transport::from_env` and tests.
- [x] Add missing `responses_projection.py` Docker COPY and static regression contract for local imports.
- [x] Correct assigned Python Tuanjie README claims and note the health-response security issue without changing endpoint behavior or including credentials.
- [x] Add narrow Node regression checks for confirmed claims and workflow triggers; no whole-document linter.
- [x] Run module-doc tests, `node --check`, and assigned focused Rust/plugin suites as recorded in Task 6b report. Docker build was not run because it was explicitly excluded.
- [x] Commit only scoped files; unresolved source/upstream observations are recorded as limitations, not treated as completed fixes.

**Post-implementation follow-up found additional stale Cargo/source metadata not included in the first module audit.** A follow-up may update only the comments/Cargo descriptions listed in Task 6d; do not broaden into README prose without a direct test/registry proof.

## Task 6d：纠正残留源码注释与crate metadata

**Files:** Modify root `Cargo.toml` count comment, the descriptions in GUI-dispatchable `rs-*/Cargo.toml` manifests, `rs-bai/src/lib.rs` header comment, `rs-tuanjie/src/lib.rs` remaining-surface comment, `rs-codearts/src/lib.rs` session derivation comment, stale `rs-gui/src/webview.rs` bridge-count comments, `.github/workflows/agent-text-contracts.yml` path filters, and `tools/tests/module-doc-contracts.test.cjs`.

- [x] Add tests in `tools/tests/module-doc-contracts.test.cjs` for 10 explicit root Cargo workspace members; no Cargo package description claiming a GUI-dispatchable crate is “未接入 GUI/测试端口用”；`rs-bai` dispatch integration; current GUI bridge composition 26 Go-compatible + 5 plugin + 3 fax = 34 while preserving Go-baseline 26+4 comments; stable CodeArts identity derivation; and an accurately scoped Tuanjie remaining `/water-probe` action list. RED: 8/14 and then 13/14 passed before final stale source note cleanup; GREEN: 14/14.
- [x] Correct only currently false comments/metadata: remaining Cargo count comment to 10; GUI-integrated Cargo descriptions remove test-only/unintegrated claim but retain historical stage labels; rs-bai states current Rust GUI dispatch; rs-gui webview comments to 34/26+5+3; rs-codearts lib comment states stable identity not AK; rs-tuanjie header says P8c modules exist and names only unimplemented water-probe actions / non-fetched channel models / model-info upstream limitation.
- [x] Add exact modified Cargo/source-comment paths to Windows workflow filters. Run Node contract test RED→GREEN, `node --check`, `cargo test -p rs-gui --locked --lib` plus `cargo test -p rs-codearts --locked` and `cargo test -p rs-tuanjie --locked --lib` offline. GUI lib result: 127 passed/1 known DPAPI fixture failure; CodeArts 74 passed; Tuanjie 167 passed/1 ignored.
- [x] Ensure current plugin list/dynamic ports are still treated as the source; tests do not assert runtime service availability or external upstream status. Commit only the identified comment/metadata/test files.

## Task 6e：移除错误的历史workspace计数

**Files:** Modify only the root `Cargo.toml` release-profile comment, its assertion in `tools/tests/module-doc-contracts.test.cjs`, and the Task 6d report wording.

- [x] Use the repository history to verify the original P7d-2 workspace member count; do not infer a historical count from today's ten members. Verified `22ea286:Cargo.toml` had 8 members; no root Cargo file existed in its parent.
- [x] Replace the unsupported/historical `10 members at P7d-2` phrase with a count-free explanation: non-root profiles were removed when the profile became workspace-level; avoid repeating a number that can drift.
- [x] Update the Node test to assert the current root manifest has ten members and that the single `[profile.release]` is workspace-level, without locking a historical member count.
- [x] Run `node --test tools/tests/module-doc-contracts.test.cjs` RED→GREEN, `git diff --check`; report the verified correction. Cargo/test changes committed as `c746477`; audit-report correction is included in final audit docs commit.

## Task 6c：修正审阅发现的两处失效入口链接

**Files:** Modify `docs/development-map.md`; update the corresponding deferred-minor status in `docs/agent-text-audit-report.md`.

- [x] Replace the removed `CLAUDE.md` headings with current protection-boundary/Golden evidence and publish-authorization references.
- [x] Update the audit report to mark both stale links fixed; targeted link check and `git diff --check` passed per Task 6c record.
- [x] Commit only the two Markdown files; no code/service changes.

## Task 7：生成完整审计报告

**Files:** Create `docs/agent-text-audit-report.md`.

**Interfaces:** report includes byte inventory for 33 tracked main-tree Markdown, 35 ignored/untracked Markdown and pre-existing plan prompt, plus alternate-worktree count; status and context-loading classification; statement category matrix; edits and test evidence; A/B/C scores and missing-log/model caveat.

- [x] Include the audited baseline inventory/counts, byte values, root context and architecture/spec documents, discovery/ignore/worktree boundary, and exclude the report itself from the original denominator.
- [x] Classify the in-scope operational/current-fact assertions and explicitly label sampled/unreviewed portions, user-facing history and ignored local material; local `.work` content review status is stated per file.
- [x] Include nine explicit NOT RUN scorecard rows and state that medians are unavailable; record exactly what default-root text was removed/retained and that prompt/file-open logs were not verified.
- [x] Preserve ignored memories, vendor references, user prompts and other worktree; list possible later human review without deleting anything.

## Task 8：最终验证与交付

**Files:** all changed files from Tasks 3–7; no unrelated files.

- [x] Run focused Node changelog/text/module-doc tests, PowerShell clean-tree/sync-ui tests, the real-root changelog and agent-text CLIs, the fake Final gate fixture, and `cargo test -p rs-gui --locked --test release_sync --test ui_html` using a fresh task-specific Cargo target. Additional `cargo test -p rs-gui --locked --lib` for Task6d had one existing DPAPI fixture failure (127 pass/1 fail) while relevant `shell_contract` passed; CodeArts 74 and Tuanjie lib 167 pass/1 ignored. The full `verify-cognitive-contracts.ps1` was not run because it writes under protected `.work` and invokes the broad Cargo matrix.
- [x] `git diff --check` passes; root `CLAUDE.md` is 1,858/4,096 bytes. All final edits and test fixtures were confined to the assigned worktree; the pre-existing prompt and other worktree were not modified.
- [x] Did not run `build-rs.ps1 -Final`, push, tag, release, or operate production services.
- [x] Detailed final review report records commands/results, initial stale shared-target artifact and fresh rebuild, prior UI hash repair evidence, unavailable A/B/C medians, preserved ignored/user cleanup candidates, and unverified session-log limits.
