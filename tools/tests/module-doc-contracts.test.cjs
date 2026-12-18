const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.resolve(__dirname, '../..');
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8');

function matches(text, pattern, label = pattern.toString()) {
  assert.ok(pattern.test(text), `expected documented contract: ${label}`);
}

function doesNotMatch(text, pattern, label = pattern.toString()) {
  assert.ok(!pattern.test(text), `stale documented contract remains: ${label}`);
}

function stringEntries(source, name) {
  const match = source.match(new RegExp(`pub const ${name}:[\\s\\S]*?= \\[([\\s\\S]*?)\\];`));
  assert.ok(match, `missing Rust string array ${name}`);
  return [...match[1].matchAll(/"([^"]+)"/g)].map((entry) => entry[1]);
}

test('CodeBuddy guide describes the live stats and desensitize contracts', () => {
  const guide = read('rs-codebuddy/README.md');
  const source = read('rs-codebuddy/src/lib.rs');
  const contract = read('rs-codebuddy/tests/http_contract.rs');

  matches(source, /\.route\("\/v1\/stats", any\(handle_stats\)\)/);
  matches(contract, /async fn p5c_stats_endpoint_is_live_and_p5b_endpoints_are_live/);
  matches(contract, /assert_eq!\(r\.status, 200, "\/v1\/stats/);
  matches(contract, /async fn desensitize_flag_is_wired_into_state/);
  matches(guide, /`--desensitize`[^\n]*合法开关/);
  matches(guide, /`\/v1\/stats`[^\n]*真实应答/);
  doesNotMatch(guide, /`--desensitize`\s*\*\*传了就拒绝启动\*\*/);
  doesNotMatch(guide, /`\/v1\/stats`（P5c）仍 501/);
  doesNotMatch(guide, /61 单测[^\n]*= 91/);
});

test('CodeArts guide distinguishes stable sessions from concurrency backoff', () => {
  const guide = read('rs-codearts/README.md');
  const source = read('rs-codearts/src/upstream.rs');
  const retry = read('rs-codearts/src/lib.rs');

  matches(source, /session_id_for\(account: &Account\)/);
  matches(source, /session_id_survives_ak_rotation/);
  matches(retry, /CONCURRENCY_RETRY_SECS: \[u64; 5\] = \[2, 4, 6, 8, 10\]/);
  matches(guide, /TM\.00001041[^\n]*2\/4\/6\/8\/10 秒/);
  matches(guide, /x-ot-session-id[^\n]*稳定账号身份/);
  doesNotMatch(guide, /TM\.00001041[^\n]*冷却 30 秒换下一个/);
  doesNotMatch(guide, /x-ot-session-id 按 AK 派生/);
});

test('Comate guide names the extension-derived plugin version fallback', () => {
  const guide = read('rs-comate/README.md');
  const source = read('rs-comate/src/cloud.rs');
  const discovery = read('rs-comate/src/zulu.rs');

  matches(source, /DEFAULT_PLUGIN_VERSION: &str = "zulucli-4\.13\.4"/);
  matches(source, /detect_extension_version\(\)/);
  matches(discovery, /BaiduComate\.comate/);
  matches(guide, /`COMATE_PLUGIN_VERSION`[^\n]*扩展版本[^\n]*`zulucli-4\.13\.4`/);
  doesNotMatch(guide, /\| `COMATE_PLUGIN_VERSION` \| 默认 `zulucli-1\.8\.1`/);
});

test('Qoder guide reflects the current GUI registration and dispatch', () => {
  const guide = read('rs-qoder/README.md');
  const registry = read('rs-gui/src/plugins.rs');
  const dispatch = read('rs-gui/src/dispatch.rs');

  matches(registry, /PluginDef::new\("qoder", "Qoder"[^\n]*8785/);
  matches(dispatch, /"qoder" \| "qoder-intl" => Some\("rs-qoder"\)/);
  matches(guide, /`rs-gui` 已注册 `qoder` 与/);
  matches(guide, /`qoder-intl` 并将两者分发到/);
  matches(guide, /分发到 `rs-qoder::run`/);
  doesNotMatch(guide, /不注册进 `app\/plugins\.go`、不动 Go 构建/);
  doesNotMatch(guide, /GUI 不会 spawn 本 crate/);
});

test('OpenCode guide reserves 8784 for GUI and isolates local test runs', () => {
  const guide = read('rs-opencode/README.md');
  const source = read('rs-opencode/src/lib.rs');
  const discover = read('rs-opencode/src/discover.rs');
  const registry = read('rs-gui/src/plugins.rs');

  matches(source, /default_value_t = 8784/);
  matches(source, /let adopt = !args\.no_attach/);
  matches(registry, /PluginDef::new\("opencode", "OpenCode"[^\n]*8784/);
  matches(guide, /隔离测试请用 \*\*18784\*\*/);
  matches(guide, /cargo run -p rs-opencode -- --plugin-opencode --port 18784/);
  matches(guide, /默认[^\n]*接管[^\n]*opencode/);
  matches(discover, /默认先尝试接管/);
  matches(discover, /`--no-attach` 才跳过接管/);
  doesNotMatch(discover, /默认永远自己 spawn/);
  doesNotMatch(guide, /测试端口 \*\*8784\*\*/);
});

test('GUI guide counts the current workspace, bridge set, and version mirrors', () => {
  const manifest = read('Cargo.toml');
  const guide = read('rs-gui/README.md');
  const bridge = read('rs-gui/src/bridge.rs');
  const webview = read('rs-gui/src/webview.rs');
  const releaseSync = read('rs-gui/tests/release_sync.rs');
  const members = manifest.match(/members\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(members, 'workspace member list must be explicit');
  const memberNames = [...members[1].matchAll(/"(rs-[^"]+)"/g)]
    .map((entry) => entry[1])
    .sort();
  const bridgeCounts = [
    stringEntries(bridge, 'BINDINGS').length,
    stringEntries(bridge, 'PLUGIN_BINDINGS').length,
    stringEntries(bridge, 'FAX_BINDINGS').length,
  ];

  assert.deepEqual(memberNames, [
    'rs-bai',
    'rs-codearts',
    'rs-codebuddy',
    'rs-comate',
    'rs-gui',
    'rs-opencode',
    'rs-proxy',
    'rs-qoder',
    'rs-tuanjie',
    'rs-vibex',
  ]);
  assert.equal(memberNames.length, 10, 'root workspace must have ten explicit members');
  doesNotMatch(manifest, /P7d-2 初始的 \d+ 个成员/);
  const releaseProfileHeaders = [...manifest.matchAll(/^\[profile\.release\]\s*$/gm)];
  assert.equal(releaseProfileHeaders.length, 1, 'root manifest must define one release profile');
  assert.ok(
    releaseProfileHeaders[0].index > manifest.indexOf('[workspace]'),
    'release profile must be defined at workspace root',
  );
  assert.deepEqual(bridgeCounts, [26, 5, 3]);
  assert.equal(bridgeCounts.reduce((sum, count) => sum + count, 0), 34);
  matches(manifest, /把 10 个 `rs-\*` crate/);
  matches(guide, /workspace[^\n]*10 个 `rs-\*` crate/);
  matches(guide, /当前 34 个绑定（26 个 Go bridge \+ 5 个插件绑定 \+ 3 个传真绑定）/);
  matches(webview, /34 个桥函数（26 个 Go bridge \+ 5 个插件托管 \+ 3 个传真）/);
  matches(webview, /34 个绑定名（26 个 Go-compatible \+ 5 个插件绑定 \+ 3 个传真）/);
  matches(webview, /Go reference baseline: 26 bridge\.go \+ 4 plugin bindings \+ 3 fax/);
  doesNotMatch(webview, /\b33\b/);
  matches(releaseSync, /checked\.len\(\),\s*12/);
  matches(guide, /12 个镜像值/);
});

test('Cargo descriptions distinguish GUI plugins from the headless proxy mode', () => {
  const manifest = read('Cargo.toml');
  const members = manifest.match(/members\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(members, 'workspace member list must be explicit');
  assert.equal([...members[1].matchAll(/"rs-[^"]+"/g)].length, 10);

  const guiPlugins = [
    ['rs-bai', '--plugin-bai'],
    ['rs-codearts', '--plugin-codearts'],
    ['rs-codebuddy', '--plugin-codebuddy'],
    ['rs-comate', '--plugin-comate'],
    ['rs-opencode', '--plugin-opencode'],
    ['rs-qoder', '--plugin-qoder'],
    ['rs-tuanjie', '--plugin-tuanjie'],
    ['rs-vibex', '--plugin-vibex'],
  ];
  for (const [crate, mode] of guiPlugins) {
    const cargo = read(`${crate}/Cargo.toml`);
    const description = cargo.match(/^description\s*=\s*"([^"]+)"/m);
    assert.ok(description, `${crate} must have a package description`);
    doesNotMatch(description[1], /未接入 GUI|测试端口用/, `${crate} description is stale`);
    matches(description[1], /rs-gui/);
    assert.ok(description[1].includes(mode), `${crate} description must name ${mode}`);
  }

  const proxyCargo = read('rs-proxy/Cargo.toml');
  const proxyDescription = proxyCargo.match(/^description\s*=\s*"([^"]+)"/m);
  assert.ok(proxyDescription, 'rs-proxy must have a package description');
  doesNotMatch(proxyDescription[1], /未接入 GUI|测试端口用/, 'rs-proxy description is stale');
  matches(proxyDescription[1], /rs-gui[^"\n]*-headless/);
  doesNotMatch(read('rs-gui/src/plugins.rs'), /PluginDef::new\("proxy"/);
  matches(read('rs-gui/src/dispatch.rs'), /Mode::Proxy\s*=>[\s\S]*?rs_proxy::run\(parsed\)/);
});

test('B.AI source documents its current Rust GUI dispatch registration', () => {
  const source = read('rs-bai/src/lib.rs');
  const registry = read('rs-gui/src/plugins.rs');
  const dispatch = read('rs-gui/src/dispatch.rs');

  matches(registry, /PluginDef::new\("bai", "B\.AI"[^\n]*8891/);
  matches(dispatch, /"bai"\s*=>\s*Some\("rs-bai"\)/);
  matches(dispatch, /"rs-bai"\s*=>\s*match rs_bai::Args::try_parse_from/);
  matches(source, /当前已由 Rust GUI 的 `rs-gui` 注册并分发/);
  doesNotMatch(source, /不注册进 `app\/plugins\.go`/);
  doesNotMatch(source, /本试点不注册进 GUI，仅占位/);
});

test('CodeArts session comment reflects stable identity derivation', () => {
  const source = read('rs-codearts/src/lib.rs');
  const upstream = read('rs-codearts/src/upstream.rs');

  matches(upstream, /session_id_for\(account: &Account\)/);
  matches(upstream, /h\.update\(account\.identity\(\)\.as_bytes\(\)\)/);
  matches(source, /x-ot-session-id[^\n]*稳定账号身份派生/);
  doesNotMatch(source, /x-ot-session-id[^\n]*按 AK 派生/);
});

test('Tuanjie source limits its remaining-surface note to unfinished work', () => {
  const source = read('rs-tuanjie/src/lib.rs');
  const header = source.slice(0, source.indexOf('\npub mod accounts;'))
    .replace(/^\/\/!\s?/gm, '');
  const server = read('rs-tuanjie/src/server.rs');
  const waterHandler = read('rs-tuanjie/src/water_handler.rs');

  matches(source, /pub mod water_handler;/);
  matches(source, /pub mod seedcheck;/);
  matches(source, /pub mod cdp_browser;/);
  matches(server, /\.route\("\/water-probe", any\(crate::water_handler::handle_water_probe\)\)/);
  matches(server, /\.route\("\/model\/info", any\(handle_model_info\)\)/);
  matches(server, /实时拉上游 `\/v1\/models`[\s\S]*?实时拉上游 `\/model\/info`/);
  matches(server, /MODEL_INFO_CACHE_TTL/);
  matches(waterHandler, /action=check/);
  matches(waterHandler, /"deep" \| "baseline"/);
  matches(waterHandler, /"setkey"/);
  matches(waterHandler, /models 未拉取（Rust 侧渠道模型清单未迁）/);
  matches(header, /\/water-probe[\s\S]*?quick[\s\S]*?history[\s\S]*?channels/);
  matches(header, /check[\s\S]*?deep[\s\S]*?baseline[\s\S]*?setkey/);
  matches(header, /channels[\s\S]*?models[\s\S]*?不拉取/);
  matches(header, /\/model\/info[\s\S]*?上游[\s\S]*?缓存/);
  doesNotMatch(header, /剩余面[\s\S]*?`seedcheck\.go`/);
  doesNotMatch(header, /剩余面[\s\S]*?`cdp_browser\.go`/);
  doesNotMatch(header, /剩余面[\s\S]*?`model\/info` 聚合/);
});

test('COMMAND guide documents GUI dispatch and the fake-upstream live-stream contract', () => {
  const guide = read('rs-proxy/README.md');
  const dispatch = read('rs-gui/src/dispatch.rs');
  const testSource = read('rs-proxy/tests/live_stream_contract.rs');

  matches(dispatch, /Mode::Proxy =>/);
  matches(dispatch, /rs_proxy::run\(parsed\)/);
  matches(testSource, /async fn chat_stream_delivers_first_frame_before_upstream_finishes/);
  matches(testSource, /async fn responses_stream_delivers_created_event_before_upstream_finishes/);
  matches(testSource, /async fn anthropic_stream_delivers_message_start_before_upstream_finishes/);
  matches(guide, /已接入 `rs-gui`[^\n]*`-headless`/);
  matches(guide, /`tests\/live_stream_contract\.rs`/);
  doesNotMatch(guide, /未接入 GUI/);
});

test('CodeBuddy Docker image copies every imported local converter module', () => {
  const pluginDir = path.join(ROOT, 'plugins/codebuddy2api');
  const localModules = new Set(
    fs.readdirSync(pluginDir)
      .filter((file) => file.endsWith('.py'))
      .map((file) => path.basename(file, '.py')),
  );
  const sourceFiles = ['converter.py', 'responses_adapter.py', 'anthropic_adapter.py'];
  const imported = new Set();
  for (const file of sourceFiles) {
    const text = fs.readFileSync(path.join(pluginDir, file), 'utf8');
    for (const match of text.matchAll(/^(?:from|import)\s+([A-Za-z_][A-Za-z0-9_]*)/gm)) {
      if (localModules.has(match[1])) imported.add(`${match[1]}.py`);
    }
  }
  const dockerfile = read('plugins/codebuddy2api/Dockerfile');
  const copied = new Set();
  for (const line of dockerfile.matchAll(/^COPY\s+(.+)$/gm)) {
    const tokens = line[1].trim().split(/\s+/);
    tokens.pop();
    for (const token of tokens) copied.add(path.posix.basename(token));
  }
  const missing = [...imported].filter((file) => !copied.has(file)).sort();

  assert.ok(imported.has('responses_projection.py'));
  assert.deepEqual(missing, []);
  const guide = read('plugins/codebuddy2api/README.md');
  matches(guide, /`\/v1\/models`[\s\S]{0,160}候选[\s\S]{0,160}探测[\s\S]{0,160}一小时/);
  matches(guide, /├── Dockerfile/);
  matches(guide, /├── docker-compose\.yml/);
  matches(guide, /├── requirements\.txt/);
});

test('Tuanjie guide documents only consumed auth fields and loopback health exposure', () => {
  const guide = read('plugins/tuanjie2api/README.md');
  const source = read('plugins/tuanjie2api/codely2api.py');
  const batch = read('plugins/tuanjie2api/start_codely.bat');

  matches(source, /OAUTH_CREDS_PATH = os\.path\.expanduser\("~\/\.codely-cli\/oauth_creds\.json"\)/);
  matches(source, /creds\.get\("access_token"\)/);
  matches(source, /creds\.get\("org_id"/);
  matches(source, /creds\.get\("user_id"/);
  matches(source, /accounts\[user_id\]\.get\("currentOrgId"/);
  matches(source, /"cli_api_key": key\[:10\] \+ "\.\.\."/);
  matches(source, /LISTEN_HOST = "127\.0\.0\.1"/);
  matches(source, /"X-Codely-Signature": make_codely_signature/);
  matches(source, /CLI_USER_AGENT = "codely-cli\/1\.0\.0-rc\.58 \(win32; x64\)"/);
  matches(batch, /E:\\codebuddy2api/);

  doesNotMatch(guide, /CODELY_AUTH_DIR/);
  matches(guide, /当前代码仅读取[^\n]*`access_token`/);
  matches(guide, /`cli_api_key`[^\n]*由团结接口获取[^\n]*不从本地 JSON 读取/);
  matches(guide, /codely-cli\/1\.0\.0-rc\.58/);
  matches(guide, /X-Codely-Signature[^\n]*path[^\n]*时间戳/);
  matches(guide, /health[^\n]*前 10 个字符/);
  matches(guide, /127\.0\.0\.1[^\n]*不要将端口暴露到网络/);
  matches(guide, /start_codely\.bat[^\n]*机器本地[^\n]*不可移植/);
});

test('Windows text-contract workflow includes docs and Docker changes in both path filters', () => {
  const workflow = read('.github/workflows/agent-text-contracts.yml');
  const localGate = read('tools/verify-cognitive-contracts.ps1');
  const markdownFilters = [...workflow.matchAll(/^\s+- '\*\*\/\*\.md'$/gm)].length;

  assert.equal(markdownFilters, 2);
  for (const target of [
    "- 'rs-*/README.md'",
    "- 'rs-bai/Cargo.toml'",
    "- 'rs-codearts/Cargo.toml'",
    "- 'rs-codebuddy/Cargo.toml'",
    "- 'rs-comate/Cargo.toml'",
    "- 'rs-opencode/Cargo.toml'",
    "- 'rs-proxy/Cargo.toml'",
    "- 'rs-qoder/Cargo.toml'",
    "- 'rs-tuanjie/Cargo.toml'",
    "- 'rs-vibex/Cargo.toml'",
    "- 'plugins/*/README.md'",
    "- 'plugins/codebuddy2api/Dockerfile'",
    "- 'rs-opencode/src/discover.rs'",
    "- 'rs-bai/src/lib.rs'",
    "- 'rs-codearts/src/lib.rs'",
    "- 'rs-tuanjie/src/lib.rs'",
    "- 'rs-gui/src/webview.rs'",
    "- 'tools/tests/module-doc-contracts.test.cjs'",
    "- 'Cargo.toml'",
  ]) {
    assert.equal(workflow.split(target).length - 1, 2, `${target} must be in pull_request and push paths`);
  }
  matches(workflow, /node --test tools\/tests\/module-doc-contracts\.test\.cjs/);
  matches(localGate, /Invoke-Step 'MODULE-DOC-CONTRACTS' \$node @\('--test','tools\/tests\/module-doc-contracts\.test\.cjs'\)/);
});
