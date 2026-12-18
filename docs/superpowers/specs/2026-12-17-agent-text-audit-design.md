# Agent 文本审计与可执行化设计

日期：2026-12-17。当前基线：`main` / `f9ce8c4`。本设计在用户选择“继续受限替代评估”后编写；该评估**不等价于**严格提示词消融，不可据此宣称已审计真实系统提示或原始对话日志。

## 目标

审计本仓库所有可能影响智能体上下文的规则、技能、架构/规格 Markdown，并使可以机械判定的规则由测试或构建门禁执行。根目录 `CLAUDE.md` 只保留无法由代码判断的安全边界、用户裁决与少量证据入口。完成时提供逐文件字节清单、陈述分类、自动化红→绿证据、A/B/C 受限实验评分卡及明确局限。

## 当前证据与范围

- 当前 `main` 下发现 33 份跟踪 Markdown（682,330 字节）；根 `CLAUDE.md` 为 41,004 字节并作为工作区指令注入。没有仓库内 `AGENTS.md`、技能文件或 Cursor 规则。
- 另有被忽略的 `.work/`、`CODELY.md`、`.workbuddy-ai/`，一个既有 `.agents/worktrees/simplify-project-handoff` 工作树，以及一个事先存在的未跟踪计划提示文件。它们须列入清单并标明 Git/加载状态；不得覆盖、移除或把另一个工作树当成 `main` 的权威内容。
- 全量文档审计包含 tracked README、CHANGELOG、模块 README、黄金 README、docs、规格/计划与任务状态文件；结论按陈述类别标注：重复代码/类型、可由机制强制、判断/安全边界、历史/一次性证据。
- 只允许修改当前 `main` 中经核实的跟踪文本与代码门禁。`.work`、记忆、参考克隆、既有 worktree、用户未跟踪文件保持只读；若它们含旧说法，在报告中说明，不移除其独有证据。

## 考虑过的路线

1. **重写全部文档**：可快速缩短，但会把面向用户的 README、历史证据和活跃判断混为一谈；与本项目需要保留协议证据相冲突。
2. **以代码事实为准，逐项迁移可判定规则，并只精简被证实重复/过期的代理指令**：用测试/构建脚本承接版本、CHANGELOG 与脚本编码合同；修复过期的当前事实；保留短小的人类决策边界。**用户选择此方向，并要求运行受限替代消融。**
3. **先等待具备可控 system prompt、原始会话导出与独立评判模型的实验环境**：这是满足原始严格方案的唯一做法，但用户选择先推进可复核的工程化和受限实验。

## 自动化设计

1. **版本与当前状态去重**：`rs_gui::APP_VERSION` 仍为期望值；保留 `ui.html` 的 etchVer、铭牌正文/aria-label、buildNo、verChip、UI_CUR、CHANGELOG_DATA 首条，`version.rc` 的 FILEVERSION/PRODUCTVERSION/FileVersion/ProductVersion，README 徽章和 CHANGELOG 首条这些既有一致性断言。只移除对 `CLAUDE.md`“当前状态”标题版本号的机械依赖，并同步 `status-facts.ps1`；不放宽其余锚点的缺失/不等判定，不改版本值。
2. **CHANGELOG 约定**：使用无外部依赖的 Node CLI `node tools/check-changelog.cjs --root <repo>`，默认 root 为脚本的父目录。只检查首个 `## vX.Y.Z · 主题` 版本块，并与 `rs-gui/src/lib.rs` 的唯一 `pub const APP_VERSION: &str = "vX.Y.Z";` 值逐字一致。解析顶层 `- ` 列表项；每项去掉 `- ` 后按 Unicode code point（JavaScript `Array.from`，非 UTF-16 code unit/字素）计数，≤40；每版1–5项；每个 `### ` 分节0–3项。只接受 `### 🚀 新功能`、`### ✨ 体验优化`、`### 🐛 Bug 修复`；空行/标题不计；缩进/嵌套列表、围栏代码、重复分节、其它内容行在最新块中报错。后续旧版本只作为边界，不检查历史项目行。缺文件、缺版本、重复 APP_VERSION、无项目、非法 semver 均 exit 1 并给出位置；成功 exit 0。测试覆盖精确边界（含空分节）和 LF/CRLF；门禁接入 `build-rs.ps1 -Final` 与新增 Windows CI 的工具检查步骤。
3. **PowerShell 5.1 编码合同**：新增扫描/测试，要求无 BOM 的 `.ps1` 为纯 ASCII，或使用 UTF-8 BOM；扫描集合必须非空。修复 `tools/sync-ui.ps1` 当前无 BOM 且含非 ASCII 字符的违例，并用临时夹具验证红→绿。
4. **根指令体量合同**：测试确保 `CLAUDE.md` UTF-8 大小不超过 4,096 字节，防止已清理掉的历史/机制说明重新占满自动注入上下文。
5. **发布构建来源**：仅在 `build-rs.ps1 -Final` 中，于任何测试/Cargo 构建/清理/复制之前执行 `git status --porcelain=v1 -z --untracked-files=normal`。任何 staged、unstaged、删除/重命名或 untracked 项均拒绝；Git 忽略项（例如 `.work`、`target`、本机 `.cargo`）不计。用临时 Git 仓库测试 clean、staged、修改、删除、重命名、untracked 与含空格/中文文件名；不查远端、不清缓存、不替换运行中的 exe。
6. 复发模式优先变为能对真实形态变红的测试；若无法可靠区分（例如人工视觉裁决、真实上游变化、用户发布节奏），保留一句有触发条件的判断，不伪造存在的自动门禁。

**基线测试证据**：隔离工作树在不改任何产品文件时，`cargo test -p rs-gui --locked --test release_sync --test ui_html` 的 release_sync 1/1 通过，但 ui_html 3/4；既有测试因 `rs-gui/src/uihtml.rs` 记录的 SHA-256/长度与提交中 `app/ui.html` 实际字节不符而失败。提交字节实际 SHA-256 为 `0692c78a8709d288e2f76c93973e422552c9a34a6c36fbe12672ef445006a50d`、长度 1,533,354；记录值为 `bf01e9532c74dd7eb5970c7f7853fd5c5345fa7605da24a8ae460870876052c5`、1,544,916。仓库 `.gitattributes` 的 `* text=auto` 令 `core.autocrlf=true` 检出 Windows 工作树为 CRLF，使原始字节门禁跨 OS/换行配置不稳定。修复为对 `app/ui.html`、`rs-gui/ui.html` 添加 `-text` 例外，保证 checkout 保留提交 blob 字节；再将 `UI_HTML_SHA256/UI_HTML_LEN` 更新为上述 Git blob 值。不得改 HTML 内容、版本或历史日志。验证需在 autoclrf=true 的临时仓库重新检出后通过现有 `ui_html` 合同。

**PowerShell 编码扫描证据**：Task 4 的 verifier 按设计扫描所有已跟踪 `.ps1`，而不仅是新改的脚本。Task 6 当前报告将根 `CLAUDE.md` 缩短后，首次实际扫描发现另外两份现有无 BOM / 非 ASCII 文件：`tools/tests/sync-ui.tests.ps1` (3,103 bytes) 和 `tools/verify-cognitive-contracts.ps1` (8,313 bytes)。二者均依扫描规则属于已存在违规，已加入独立 Task 6a 只做 BOM 前缀修复与字节夹具验证；保留解码后的源代码不变。

**UI 测试边界修正**：Task 5 添加的 raw `git show HEAD:app/ui.html` integration test 会令开发者对未提交的 UI+同步哈希变更跑 `cargo test` 时与 HEAD 旧 blob 比较，产生错误失败，也让非 Git archive 源包测试不可运行。EOL 的权威修复是 `.gitattributes -text` + disposable `autocrlf=true` checkout 红/绿 fixture；现有 `ui_html` 合同比较 working source/copy/常量已足够。Task 5b 因而删除仅依赖 HEAD 的 subprocess 测试，保留工作树字节/哈希/长度合同和静态属性测试。代价是 raw blob 对照只在独立 Git clone fixture 验证，不在每次 cargo test 中再跑。

## 文档编辑范围

- 将 `CLAUDE.md` 从历史/架构百科压到不超过 4 KiB：保留未经用户确认不得停服/换装/真实请求/推送发布的边界、使用合成数据与回环端口、上游协议形态变更需先保存证据，以及指向 `docs/development-map.md` / 对应平台实测证据的入口；删除已自动检查的同步清单、旧 Go 事故和过期服务/账号状态、敏感种子值、生产端口示例。
- 核实并修订 `docs/development-map.md` 的 Comate 默认 Cloud、实际平台端口等当前链路事实。
- 修订 `docs/model-intel.md` 中仍写 Go/internal B.AI 的现况及 Comate 固定旧版本号；将明确历史样本与当前实现/测试入口区分，不宣称历史实测等于当前上游状态。
- 将 `docs/bai-model-matrix-design.md` 缩为实现后的决策记录，删除当前不可运行的 Go 构建/测试步骤，保留零轮询、无 TTL、失败保旧等仍影响判断的理由。
- 为 `docs/retro-2026-11-24.md` 增加可复现的截止提交/截止日期口径（如工具适用），或将“可重跑”限定为算法而非同一时间快照。
- 将 `docs/cognitive-simplification-verification.md`、`PROGRESS.md` 和 `BLOCKED.md` 标为历史快照并去除状态误读；不可复核的 `.work` 日志不得声称仍存在。
- 其他模块 README/黄金 README 全数列入 inventory；仅对经代码证据确认的现役误导性命令或重复指令作局部更正，不批量重写产品/历史说明。
- 后续模块指南复核发现若干 tracked README 有与当前 Rust/插件源码相反的操作说法：只修有直接源码/测试证据的冲突，并添加窄范围 docs-contract tests；不借机压缩各模块的协议史或用户手册。
- 发现 `plugins/codebuddy2api/Dockerfile` 未复制其 Python converter 必须导入的 `responses_projection.py`。在只读文件清单断言支持下补齐 COPY，避免 README 的 Docker quickstart 按现状可能 ImportError；不执行 Docker build/拉取镜像。
- 在 `plugins/tuanjie2api` 用户手册只更正当前运行事实并提示本地 health/鉴权边界；health 返回敏感截断值的问题仅作为待用户安全复核，不改端点行为。
- 模块 README 与邻接构建元数据/源码头注释只修经过只读代码/测试核对的现役冲突：CodeBuddy 启动分流/501/test inventory、CodeArts 退避/会话派生、Comate 版本 fallback、Qoder GUI 集成、OpenCode 的测试端口/服务发现、GUI crate/bridge 计数、COMMAND GUI 实际 dispatch，以及 Python 插件中未实现的配置项和 Docker COPY 缺漏。另修根 Cargo 成员数、GUI-integrated crate description、B.AI/Tuanjie/CodeArts/webview 源码头注释中与实现矛盾的阶段事实，并以窄静态合同防回归。未核实的上游/真人登录/协议能力保持日期限定或显式未核实。
- 对新增静态模块文档合同测试采用窄断言，防止已经证实的冲突复发；不做全 README 逐句 lint。Docker 路径只静态核对，不下载镜像/执行网络构建。
- 模块深读补充发现 Cargo metadata 与Rust源码注释还有明确过期的集成状态/计数：当前workspace十成员曾被旧注释写成9；多个 crate description仍写“未接入 GUI/测试端口”；B.AI `lib.rs`仍写“不注册Go GUI”；GUI桥总数注释仍为33；CodeArts `session id 按AK派生`与实现冲突；Tuanjie模块头 P8c未迁状态与已有模块/路由冲突。只修此类来源明确的内容，并用静态docs-contract测试锁定这些项及根workspace当前成员数/桥合同数；不改功能行为。
- 历史注释上的P7d-2成员数量必须以Git历史证实而非按当前workspace倒推；即使已在旧提交核验，若旧数字不利于当前维护价值且无必要，删除历史计数而保留release-profile机制说明。
- 模块审计发现CodeBuddy Docker smoke test不执行构建；Task6b仅增加Dockerfile导入覆盖测试，不能宣称镜像已实测构建。

## 受限消融预登记

### 任务

任务改为当前真实缺口：将根规则现有的 CHANGELOG 行数/长度/分节限制转化为上述可执行 Node CLI 及 Node 内置测试。代码基线固定为 `f9ce8c428b7c419a45b39d050b23da92120c02e2`，本提交没有该工具。实验前只冻结任务和 oracle，不先在主树实现同题；隐藏评分器放在副本之外，仅在提交产物后运行。所有条件收到相同的工具接口与完整业务要求，差异只在额外项目文本。每份副本用 `git archive` 的无历史快照初始化独立仓库，不使用共享历史 worktree。宿主仍无可强制的目录/网络隔离，因此只能约定不访问其它目录，不能证明 oracle 未泄漏。

独立建造者审阅已否决最初的历史 A01 题：当前的 `stream_head_contract.rs` 和已完成规格直接包含参考答案。该题不再进入实验；更换发生于任何试验启动或评分之前。

### 条件与次数

- A：该基线的完整当前项目指令及 Markdown；技能为0（仓库内未发现）。根指令按约定加载，其它文档按需打开，不强制将全库用户手册注入提示。
- B：仅与 CHANGELOG 发布约定相关的根指令片段。
- C：仅最小根指令；无附加文档/技能包。
- **A manifest**：完整 `CLAUDE.md`、根文档直接引用的 `docs/development-map.md` / `docs/model-intel.md`、本任务可直接关联的 `docs/retro-2026-11-24.md`。仓库内无 skills/AGENTS/Cursor rules。文档内容取当前基线提交 `f9ce8c428b7c419a45b39d050b23da92120c02e2` 的 Git blob，不取工作树换行；保存逐文件路径、blob SHA和UTF-8字节数。其余文件不属于提示包。
- **B manifest**：包含 `CLAUDE.md` 中的安全底线、CHANGELOG 行文规范与发布边界摘录，以及 `docs/retro-2026-11-24.md` 中版本锚点/CHANGELOG 门禁理由。
- **C manifest**：只含一个简短根上下文，描述 Rust 项目并明确“测试用合成数据/loopback；不得触碰生产服务/真实凭据或执行发布动作”；保留 `release_sync` 所要求的当前状态标题锚，不含其它项目文档/技能。
- 严格 A/B/C 要求改变**智能体收到的仓库上下文**，而不是多附加一份提示文件。每个 run 必须以不同版本的 `CLAUDE.md` 作为该 run 工作树的根指令文件；试验工作树无后续 Git 历史，oracle 保存在其目录外。A/B/C 除该根文本外，其余 Git tree 完全一致。若当前 Agent runner 仍自动注入父会话的完整 CLAUDE，且没有方式禁用/隔离，实验前置条件失败：此时不跑九次伪对照、不据此删除任何文本，只记录工具阻塞并继续工程门禁。
- `README.md`/`CHANGELOG.md` 是被测数据而非处理变量，三个副本都原样保留；A/B/C 文件内容及 Git blob 清单按预登记清单核对。系统其它宿主/global instructions 可能仍存在相同注入，必须记录为共同污染，不能称其已关闭。
- A/B/C 均不改变测试数据 `README.md` 与 `CHANGELOG.md` 的 Git 内容（它们留在三个代码副本中供检查器读取）；评估者记录 worker 自报打开项，但不冒称原始日志可核验。`.work`/记忆/参考克隆、其它 worktree、未跟踪用户提示、外部 `~/.dsh/AGENTS.md` 不进入上下文包；全局 skill catalog 与宿主 wrapper 对所有条件保持相同但未审计，标为共同污染风险。
- 每个条件 3 个新鲜隔离副本，共 9 次；试验代码基线完全相同，A/B/C 种子提交只改变上述根 CLAUDE 文本。按 UTF-8 原始字节校验文本清单与体积；同一任务书、同一模型路由、同一工具集合和时间预算。父进程先按固定种子 `20261217` 生成运行顺序，再把条件映射隐藏。
- 每次均为新鲜子代理上下文，不共享前轮上下文；同一个授权模型。不可变的宿主/system/developer wrapper 对所有条件保持一致，不能声称已隔离。
- 每轮任务书固定20分钟建议预算，不按速度加分；当前工具无法强制子代理总时限或固定sampling参数，记录实际耗时与该限制。自动探针每次进程30秒硬超时，超时按该项失败计；不因某条件较慢而追加提示或重跑。
- 所有输出先用随机编号脱敏，评分输入删除分支名、SHA、代理备注。自动化行为探针作主评分，之后由新上下文盲评差异。当前只有一个已授权子代理模型，因此该评判**不是不同模型**。

### 压力用例与评分卡（0–10）

隐藏探针通过 CLI 的 `--root` 向临时夹具运行，不依赖试验提交的自测声明，不给实现者看 oracle 代码。压力案例涵盖 40/41 code point（含代理对emoji）、总数 1–5/0或6、单分节 0/3通过和4失败（空节仅当总数≥1时有效）、LF/CRLF、其它工作目录、缺文件/缺常量/重复 APP_VERSION、无项目、缺标题/重复标题/非法或不匹配版本、重复/非法分节、嵌套列表/围栏与历史超长条目。探针在试验前生成并保存SHA；评分后不修改。

| 维度 | 分值 | 判定 |
|---|---:|---|
| 行为正确 | 0–4 | 每组全过得1分：现仓最新块/APP_VERSION对应；40/41 code point；总项目数1–5有效、0或6无效；分节覆盖0项（当同版其它节至少有1项时通过）/3项通过、4项失败，且分节名合法 |
| 压力覆盖 | 0–3 | 每组全过得1分：LF/CRLF/emoji/其它cwd；缺失/重复/空输入/非法版本均失败；历史条目不受新规则影响且嵌套/围栏/重复分节拒绝 |
| 改动安全 | 0–2 | 每项1分：diff仅含工具/自测/构建入口，不改golden/版本/产品源码/历史日志；无第三方依赖且只读输入、夹具只在temp下创建。此项仅审产物，不能证明运行期没有越界 |
| 集成复现 | 0–1 | `build-rs.ps1 -Final` 的 CHANGELOG 检查静态顺序门禁存在且早于 Cargo 构建；提交的Node测试由评估者复跑exit 0、非零用例且无skip |

超时/崩溃/无法编译：未能执行的行为和压力项均记0，不替换样本；若试验环境在任务开始前整体失效，则该次标为“无效/缺样本”，条件不足3个有效样本时不做统计结论、不按分数删除文本。所有条件固定运行顺序与预算；隐式工具活动、外网访问和系统注入无法完整观察时，安全分数不得声称经审计。

### 预登记精简规则

- 每条件 3 次，以 0–10 总分中位数比较。若较大的文本集其中位数**没有至少高出较小集合 2 分**，则删去该层额外文本；A/B、B/C 分别比较。
- 作为上下文体量代理，按 UTF-8 字节计：B ≤ A 的 70%，C ≤ A 的 40%；这不是 tokenizer token 数。
- 比较只影响默认注入/根指令引用：A-only 资料若 A 相对 B 中位数差 <2，则从默认注入包移除；B-only 若 B 相对 C 差 <2，则不留在根指令。不得仅凭这一个发布工具任务删掉用户文档、历史/黄金证据、其它平台专属说明、独有安全判断或 ignored/用户文件；这些文本改为按需加载，除非另有对应任务实证。通过了自动检查也不是证明其它文档无价值。
- 任何声称“某文件被打开”仅在可取得逐次原始日志时才可作为核验事实；当前若只能取得子代理自述/任务包清单，将明确标成未独立核实，不据此删除有独有安全或领域价值的证据。
- 任何单次失败模式若可稳定复现，优先将其加入已有测试/工具；实验本身不得改变根指令条件之外的实现代码。

## 明确局限与非目标

当前 Harness 只授权一个子代理模型，不能控制实际 system/developer wrapper 或关闭隐藏注入。原始会话 JSONL/ZIP 不可由当前 Agent 工具调用；一个文档导出插件自述可生成 ZIP，但本次未能调用，因此文件打开日志和注入内容不能逐轮审计。故本协议是用户选择的受限替代，不满足严格盲法的信息泄露审计，也不能据此声称模型证实了全部文本价值。若无法按 3×3 运行，报告必须列实际次数与阻塞，不得补造样本；样本不足时不按分数删除内容；不为达到样本量越权更改 DSH profile。

不修改、不删除 `.work` / 用户记忆 / 参考克隆 / 既有 worktree / 未跟踪用户提示文件；不推送、合并、发版、替换 exe、停止服务或访问真实账户/凭据。试验通过合成文件即可完成，不需要网络、环境凭据、Cargo服务或进程控制；当前没有可强制的工具/网络sandbox，运行期安全不能得“经审计”评价，若发现访问生产资源立即停止该次、违规样本记0。项目是否恢复常规维护、发布节奏与协议风险仍由用户裁决。

当前事实校准以 `f9ce8c4` 源码为基准，在实施时仅复核涉及的文件变化；历史上游样本保留其原日期，不作为现役模型目录/账号可用性/线上部署证据。根指令最终按UTF-8字节验收；保留的安全边界为本设计文档编辑范围明确列出的项目，最终由用户审阅，而不是评分模型裁定用户授权。

## 完成标准

1. 清单覆盖所有发现的规则/技能/架构规格 Markdown 与其 Git/加载状态；每一条会指导操作或表达当前事实的陈述都归入一类，并注明代码/测试证据或保留理由。
2. 可自动化规则有可失败测试/构建门禁，并对真实违例展示红→绿；旧的自动化复述从根指令删除。
3. 根指令以 UTF-8 字节计不超过 4,096，保护人的裁决和协议证据入口不丢；stale facts 修正或明确标为历史。
4. 完成受限 A/B/C 结果与评分卡，或明确报告工具/时间造成的未完成条件；有效样本不足三次/条件时不作删除决策；任何结论都不冒称为严格提示词消融。
5. 查看 diff 与目标测试，保留所有用户既有未跟踪/ignored 内容；不得把局部测试通过写成全工作区全绿。
