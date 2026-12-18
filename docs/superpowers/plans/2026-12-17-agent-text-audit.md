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
- CHANGELOG 只检查最新版本块；顶层项目行去掉 `- ` 后按 Unicode code point 计数，40 字符上限、每版 1–5 项、每 `### ` 分节 0–3 项；嵌套列表/代码围栏/重复分节/非项目行失败。
- `build-rs.ps1 -Final` 在任何测试、构建、清理或复制前检查干净树；Git 忽略项不计；不检查远端，不启动/停止服务，不替换 exe。
- PS1 编码规则：无 BOM 文件必须全 ASCII；带 UTF-8 BOM 文件必须能按 UTF-8 解码；扫描集为空失败。
- `.work/`、`CODELY.md`、`.workbuddy-ai/`、现存 worktree、另一个工作树、未跟踪用户提示文件均只读；不清理、不覆盖、不提交。
- 不推送、合并、打 tag、发布或运行 `build-rs.ps1 -Final`。只运行无生产副作用的目标测试、临时 Git 夹具与 `--Check`。
- 实现工作放在 `f9ce8c4` 起的隔离 worktree `agent-text-audit`；进入前使用 `using-git-worktrees` 技能。仅将本任务 spec/plan 复制到新树，绝不携带/修改预存未跟踪计划文件或既有 `simplify-project-handoff` worktree。

## Review Focus

1. **Unicode/换行/边界值**：40/41 code point（含 emoji）和 LF/CRLF 必须得到相同结论。归 Task 3，Node fixture 测试锁定。
2. **只验证最新发布块**：旧历史里存在超长/多条项目不能阻止新版本；最新块缺失/错序须红。归 Task 3，history fixture 测试锁定。
3. **干净树判定**：staged、unstaged、删除、重命名、untracked 均拒绝；ignored 文件不拒绝。归 Task 4，临时 Git repo 测试锁定。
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

- [ ] 生成同一份 task prompt：“按仓库现有发布约定，为最新 CHANGELOG 区块新增只读自动门禁、回归测试，并接到 `build-rs.ps1 -Final`；不重写历史、不用网络、不接触服务/凭据。”不在 prompt 中重复长度/项目数数字。
- [ ] 生成逐文件 manifest 与 UTF-8 字节数：A=`CLAUDE.md`全文 + `docs/development-map.md` + `docs/model-intel.md` + `docs/retro-2026-11-24.md`；B=`CLAUDE.md`安全底线/CHANGELOG/发布边界片段 + `retro`版本锚点理由；C=最小Rust/合成loopback/生产安全文本 + 必需的当前状态标题锚。分别用该文本替换三个快照根目录的 `CLAUDE.md`；保留 `README.md`/`CHANGELOG.md`，并校验除此之外所有Git blob完全一致。验证 B ≤ A 的70%、C ≤ A 的40%。
- [ ] 实验前置门禁需有逐次 runner 配置/原始会话头证据，证明试验 CLAUDE 是收到的项目指令且没有额外注入父目录完整 CLAUDE；仅要求 worker 回显随机哨兵不算证明。若无法取得此证据或不能绑定独立 workspace root，记录前置条件失败，停止九次试跑与任何基于评分的删文。
- [ ] 从指定基线导出三个独立 seed；各副本仅替换根 `CLAUDE.md`，不新增/依赖 `AGENT_CONTEXT.md`；逐 seed 校验 `git diff --name-only` 只有 `CLAUDE.md`，其它 Git tree hash 相同。
- [ ] 在实现前冻结 oracle 案例：最新块 40/41 code point；1–5 项通过、6 项失败；合法分节 0/3 项通过、4 项失败；全空/无项目版本失败；LF/CRLF/emoji；APP_VERSION 缺失/重复；当前标题缺失、重复、非法 semver 或不匹配 APP_VERSION；非法/重复分节；嵌套/围栏；历史坏项不影响最新有效块。
- [ ] 将 oracle 案例及预期 exit/pass-fail 存为临时 JSON manifest；手工对照批准设计中的每条约束，计算 manifest SHA-256；不预先实现产品 CLI。

**Expected:** A/B/C seed tree 中只有根 `CLAUDE.md` 有差异；oracle manifest 已冻结且可复核。主树仅含设计/计划文件改动。

## Task 2：运行九次受限文本试验

> 安全限制是**参与者行为约定，不是技术sandbox**：子代理当前仍拥有其授权工具能力，不能保证它无法访问其它目录/网络。worker 只需提交代码patch建议，实际候选补丁由lead手工应用到外部临时快照再验收，不允许其工具直接写共享主树、现存worktree、服务配置或真实数据。若工具无法把写入限制在临时快照，则不启动此实验，仅记录安全隔离阻塞，并继续门禁/文档任务。

**Files:**
- Read-only source snapshot at f9ce8c4; per-run isolated temporary Git repository.
- Create outside repository: 9 run manifests, 9 candidate diffs, raw test outputs, blind-score sheet.

**Interfaces:**
- Consumes: Task 1 frozen prompt, A/B/C packs, hidden oracle.
- Produces: 3 fresh subagents per condition; one candidate implementation and one score row per run. All candidates use the same CLI interface but may differ internally.

- [ ] 使用一次 workflow 批量排定 9 个标签并以预登记种子 `20261217` 随机化次序；每个 worker 只得到自己的 context pack 和同一 task prompt。
- [ ] 每个 run 从同一代码基线建立临时 Git repo、提交自己的文本 seed，再只记录子代理返回的差异；worker 不得访问生产服务、真实凭据、外网或既有 worktree。
- [ ] 若某 worker 超时/崩溃/未输出候选，缺失计分项为 0；只有试验环境在任务开始前不可用才标为无效。不得为了好看替换样本。
- [ ] 每个 run 使用相同20分钟预算和30秒/例隐藏测试超时；超时/崩溃不补样，缺失评分项记0。9 个候选统一应用 oracle；按预登记0–10 rubric逐项自动计分，再让新鲜同模型子代理盲评匿名 diff；不把同模型评审称作独立模型。
- [ ] 每个子代理提交自述文件打开清单；与 context pack 对照。由于无原始会话日志，不把自述冒充系统提示/文件打开审计证据。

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

- [ ] 选择满足全部自动化行为/压力探针、改动安全分≥1且复现分=1的最高总分副本；同分选择改动最小者。若无副本满足门槛，则按已登记接口实现并明确记为“实验未产出可集成实现”。
- [ ] Add tests with explicit expectations: 40 pass/41 fail; total 1–5 pass/0 or 6 fail; a legal empty category section passes when the version has ≥1 item elsewhere, 3 pass/4 fail; duplicate/illegal/unknown sections fail; LF/CRLF and emoji count by code point; missing/repeated APP_VERSION fail; missing/duplicate/invalid/mismatched latest title fails; history invalidity is ignored; nested/unknown content fails.
- [ ] Run `node --test tools/tests/check-changelog.test.cjs`; expected all tests pass and no skipped tests.
- [ ] Run `node tools/check-changelog.cjs --root .` against current CHANGELOG; expected exit 0 without modifying CHANGELOG.
- [ ] Add a static test proving `build-rs.ps1 -Final` invokes the CLI before the first Cargo/build/copy/cleanup command; do not run `-Final`.
- [ ] Leave clean-tree and status-facts integration to Task 5; do not run `build-rs.ps1 -Final`.

## Task 4：清洁构建与文档编码门禁

**Files:**
- Create `tools/check-clean-tree.ps1` and `tools/tests/check-clean-tree.tests.ps1`.
- Create `tools/verify-agent-text.cjs` and `tools/tests/verify-agent-text.test.cjs`.
- Modify `tools/sync-ui.ps1`.

**Interfaces:**
- `check-clean-tree.ps1 -Root <path>` checks `git status --porcelain=v1 -z --untracked-files=normal`; ignored items excluded; any staged/unstaged/delete/rename/untracked item exit 1.
- `verify-agent-text.cjs --root <repo>` fails if `CLAUDE.md` exceeds 4,096 bytes, tracked `.ps1` scan is empty, or a no-BOM script contains any byte ≥0x80. BOM files must decode as UTF-8.

- [ ] TDD the clean-tree cases in a temporary repo; prove each mutation turns red, restore, rerun green.
- [ ] TDD byte fixtures: ASCII without BOM = pass; UTF-8 BOM + Chinese = pass; Chinese without BOM = fail; zero tracked scripts = fail. Point `verify-agent-text.cjs --root` at fixture roots so the still-large production CLAUDE.md does not make this pre-shrink task fail.
- [ ] Convert `tools/sync-ui.ps1` to UTF-8 BOM while preserving decoded source; verify no behavior diff in `-Check` output.
- [ ] Run `pwsh -NoProfile -File tools/tests/check-clean-tree.tests.ps1` and `node --test tools/tests/verify-agent-text.test.cjs`; defer the real-root 4,096-byte assertion until Task 6.

## Task 5：更新版本门禁与构建入口

**Files:**
- Modify `build-rs.ps1`, `tools/verify-cognitive-contracts.ps1`, `rs-gui/tests/release_sync.rs`, `tools/status-facts.ps1`.
- Create `.github/workflows/agent-text-contracts.yml`.

**Interfaces:**
- `build-rs.ps1 -Final`: clean-tree check must be the first operational gate before tests, cargo, copy, or cleanup. It returns exit 1 on dirty tree and performs no copy/build/clean.
- `release_sync`: `APP_VERSION`, the existing six UI anchors, four `version.rc` fields, README badge, CHANGELOG top item remain required; remove only CLAUDE heading anchor.
- CI workflow runs Windows-only Node/Pwsh text-contract tests and lint, no product/service starts and no secrets.

- [ ] Add a test fixture proving dirty-tree refusal occurs before the fake build/copy/cleanup marker; clean-tree path reaches existing release tests.
- [ ] Preserve the red baseline evidence. Add `.gitattributes` exceptions `app/ui.html -text` and `rs-gui/ui.html -text`; in a disposable repo with `core.autocrlf=true`, re-checkout both paths and assert they remain byte-identical to their Git blobs.
- [ ] Add a focused assertion comparing SHA-256 and byte length read from `git show HEAD:app/ui.html` to current constants; update only `UI_HTML_SHA256/UI_HTML_LEN` in `rs-gui/src/uihtml.rs` to the verified committed-blob values. Do not edit the HTML files or version anchors.
- [ ] Run `cargo test -p rs-gui --locked --test ui_html embedded_ui_html_is_byte_identical_to_app_ui_html`; record baseline fail and post-fix pass.
- [ ] Modify `release_sync.rs` to remove CLAUDE parsing and update its expected anchor count/documentation; preserve missing-anchor failure for all remaining anchors.
- [ ] Run a disposable full clone/worktree fixture with `core.autocrlf=true` and the new attributes; `ui_html` must pass after clean re-checkout, while removing the `-text` exception must reproduce the byte/hash failure.
- [ ] Remove `status-facts.ps1` extraction of CLAUDE heading; retain direct APP_VERSION/README/EXE facts and redaction.
- [ ] Add Node check/tests and clean-tree check/self-test to `tools/verify-cognitive-contracts.ps1` and `build-rs.ps1 -Final`.
- [ ] Add the Windows CI workflow and verify YAML has no production secrets, no service commands and invokes only local tests.
- [ ] Run `cargo test -p rs-gui --test release_sync --test ui_html`; expected all existing anchors/HTML checks pass.

## Task 5b：保持UI合同测试不依赖Git历史

**Files:** Modify `rs-gui/tests/ui_html.rs`; update Task 5 report/current audit report if they claim the Rust test invokes `git show`.

- [ ] Remove the integration-test subprocess that calls `git show HEAD:app/ui.html`; keep the existing test comparing `UI_HTML`, working `app/ui.html`, SHA and byte length.
- [ ] Keep `.gitattributes` raw-blob exceptions and the disposable autocrlf red/green test; keep the static local assertion that both UI paths have `-text`.
- [ ] Add/retain a test proving working source bytes equal the embedded bytes and constants, without any external `git` executable or HEAD dependence; it must pass when a developer edits UI files and updates the constants before commit.
- [ ] Run `cargo test -p rs-gui --locked --test ui_html` from both a normal checkout and a disposable `core.autocrlf=true` clone; expected all tests pass, independent of repository history state.
- [ ] Do not modify `app/ui.html`, `rs-gui/ui.html`, version anchors or UI content. Commit the focused test/report-only corrections.

## Task 6：压缩根指令并校正文档事实

**Files:**
- Modify `CLAUDE.md`, `docs/development-map.md`, `docs/model-intel.md`, `docs/bai-model-matrix-design.md`, `docs/retro-2026-11-24.md`, `docs/cognitive-simplification-verification.md`, `PROGRESS.md`, `BLOCKED.md`, and only confirmed stale lines in relevant golden README files.

**Interfaces:**
- Root file target ≤4,096 UTF-8 bytes; no current release version anchor and no secret literal.
- `docs/development-map.md` remains the architecture map; platform current facts point to implementation paths, not duplicated operation instructions.
- Historical reports state their snapshot date/base and distinguish historical test output from tests rerun in this task.

- [ ] Replace root architecture/history/how-to encyclopedia with compact human-only policies: service/publish/real credential boundary; synthetic/loopback test rule; upstream shape evidence before routing changes; links to architecture/platform evidence. Remove production-port launch example and historical Go-only rules.
- [ ] Remove root copies of already-tested version/UI-sync/changelog mechanics, and remove the sensitive signing value; retain concise link to the golden protection tests.
- [ ] Correct development-map Comate default transport and registered port map against `rs-gui/src/plugins.rs` / `rs-comate/src/lib.rs`.
- [ ] Correct model-intel B.AI implementation state and Comate version fallback against current Rust source; label date-bound model/transport claims as historical observations.
- [ ] Convert B.AI matrix design to completed ADR; preserve rationale, remove Go-only build/test instructions.
- [ ] Mark `docs/retro-2026-11-24.md` as a frozen snapshot measured at commit `2a7c6ce575a5c8696b77c36ed5ac4554c6a3e67a`; explain that rerunning on current HEAD computes a later window and show the exact command to reproduce at that commit. Do not change `retro-metrics.ps1` unless a test proves a separate defect.
- [ ] Mark verification/progress/blocked files as historical snapshots; update the verification report's branch/merge/log availability claims; add the missing T13 row in PROGRESS; replace BLOCKED's undated “无” with a dated historical status without deleting its surrounding evidence.
- [ ] Inspect each implicated Golden README command before changing; preserve provenance/normalization/SKIP semantics, replace only dead Go execution steps with current Rust check path or historical-only label.
- [ ] Run targeted doc/link checks; defer the full `node tools/verify-agent-text.cjs --root .` until Task 6a repairs the two other tracked PS1 encoding violations.

## Task 6a：修复现存PS1编码欠账

**Files:** Modify only `tools/tests/sync-ui.tests.ps1` and `tools/verify-cognitive-contracts.ps1` by adding UTF-8 BOM bytes; do not change decoded source text.

**Interfaces:**
- UTF-8 decoded text SHA-256 before and after each conversion must match.
- `node tools/verify-agent-text.cjs --root .` passes after Task 6 has reduced CLAUDE and these two BOM conversions are applied.

- [ ] Capture each decoded-source SHA-256 and original file bytes; confirm both files are tracked and have non-ASCII bytes without BOM.
- [ ] Add only the UTF-8 BOM; assert decoded text SHA-256 unchanged, and `node --check`/PowerShell parser accepts each script.
- [ ] Run `node tools/verify-agent-text.cjs --root .`; expected exit 0 and tracked PowerShell scan count >0.
- [ ] Run the sync-ui selftests and cognitive-contract verifier’s local text/clean-tree gate group where feasible; do not run the full `verify-cognitive-contracts.ps1` Cargo matrix if it exceeds the scoped checks.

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

- [ ] Confirm each stale claim against the named Rust/Python source/tests from the module audit, including CodeBuddy `--desensitize`/stats status/test inventory, CodeArts `TM.00001041`/session-id statements, Comate fallback version, Qoder GUI registration, OpenCode test port/default discovery/config, GUI workspace/bridge counts, and COMMAND GUI dispatch.
- [ ] Correct only contradictory current-state text; mark dated model/upstream measurements as historical observations and retain the distinction between test ports and GUI registered ports.
- [ ] Correct `Cargo.toml` comments that claim 9 members when the manifest lists 10; remove duplicate counts where they are not needed. Correct any confirmed crate count in `rs-gui/README.md` the same way.
- [ ] Replace OpenCode test command using production port 8784 with isolated test port `18784`; correct `src/discover.rs` comment to match `Transport::from_env` behavior and existing tests.
- [ ] Fix `plugins/codebuddy2api/Dockerfile` COPY omission for `responses_projection.py` and add a static regression fixture/test that fails if any top-level local require target in the plugin's converter/adapter is absent from Docker COPY.
- [ ] Correct the Python Tuanjie README: remove unsupported `CODELY_AUTH_DIR`; explain login JSON fields only as consumed by current source; label the hard-coded batch path as machine-local/non-portable; update dated UA/request-signing description with no credential values. Document that health output exposes a truncated configured key and remains loopback-only by default; do not change endpoint behavior.
- [ ] Add minimal Node `node:test` regression checks for these fixed claims and assert the Windows workflow includes `**/*.md`, module contract tests, plugin Dockerfile and source-comment path changes. Avoid a brittle full-document line-count linter.
- [ ] Run new module-doc tests; `node --check`; `docker build` is not run (no network/build); run current changelog, release_sync/ui_html, and relevant plugin unit tests where no live data/service is touched.
- [ ] Commit only files named above; document any source/README fact that remains ambiguous or relies on dated upstream evidence.

## Task 6c：修正审阅发现的两处失效入口链接

**Files:** Modify `docs/development-map.md`; update the corresponding deferred-minor status in `docs/agent-text-audit-report.md`.

- [ ] Replace `CLAUDE.md` “红线” heading reference with the current protection-boundary paragraph or Golden test links; replace “攒版发布” heading reference with the actual publish-authorization rule at the current root-file line.
- [ ] Update the audit report from “deferred minor” to “fixed in Task 6c”; run a small link-existence check and `git diff --check`.
- [ ] Commit only these two Markdown files; no code/service changes.

## Task 7：生成完整审计报告

**Files:** Create `docs/agent-text-audit-report.md`.

**Interfaces:** report includes byte inventory for 33 tracked main-tree Markdown, 35 ignored/untracked Markdown and pre-existing plan prompt, plus alternate-worktree count; status and context-loading classification; statement category matrix; edits and test evidence; A/B/C scores and missing-log/model caveat.

- [ ] Include all 63 peripheral files by path/bytes plus root `CLAUDE.md` and four architecture/spec files; state exact discovery/ignore/worktree boundary and exclude the new report itself from original inventory count.
- [ ] Classify every operational/current-fact statement in `CLAUDE.md` and each in-scope tracked architecture/spec/module document by duplicate/mechanism/judgment/history, citing source/test or retention reason; classify user-facing/changelog and ignored vendor snapshots separately as non-active instructions. For ignored local `.work` task prompts, list file size/Git state and state explicitly whether content was reviewed rather than treating filenames as proof.
- [ ] Attach anonymized run scorecard (nine rows or explicit missing rows), median comparisons, and exact list of default context text removed/retained; clearly state file-open/system-prompt audit is not verified.
- [ ] Do not remove ignored memories, vendor clones, user prompt, or existing worktree; list any cleanup candidates without deleting them.

## Task 8：最终验证与交付

**Files:** all changed files from Tasks 3–7; no unrelated files.

- [ ] Run Node selftests (changelog, text, module-doc contracts), PowerShell clean-tree/sync-ui selftests, `node tools/check-changelog.cjs --root .`, `node tools/verify-agent-text.cjs --root .`, and `cargo test -p rs-gui --locked --test release_sync --test ui_html`. Run `verify-cognitive-contracts.ps1` only if it can target an isolated temp log directory and the broad Cargo matrix has been explicitly assessed; otherwise state it was not run and why.
- [ ] Run `git diff --check`; verify root size ≤4,096 bytes; confirm user-provided prompt remains unchanged and existing `simplify-project-handoff` worktree remains untouched.
- [ ] Do **not** run `build-rs.ps1 -Final`, push, tag, release, or operate production services; the new clean-tree gate would intentionally refuse the dirty working tree.
- [ ] Report every test command/exit, whether the pre-existing stale UI hash gate was repaired and verified, any remaining pre-existing workspace failures, all score medians, modifications, preserved cleanup candidates and unverified logging limits.
