'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
let validateLatestChangelog;
try {
  ({ validateLatestChangelog } = require('../check-changelog.cjs'));
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
  validateLatestChangelog = () => ({ ok: false, errors: ['checker not implemented'] });
}

const APP_VERSION = 'v4.11.0';
const intro = `## ${APP_VERSION} · 示例标题\n\n### 🚀 新功能\n\n`;
const valid = `${intro}- 做一件事情\n\n### ✨ 体验优化\n\n- 优化一件事情\n\n### 🐛 Bug 修复\n`;

function titles(n, title = `## ${APP_VERSION} · 示例标题`) {
  return Array.from({ length: n }, (_, i) => i === 0 ? title : `## v4.10.${i} · 历史`).join('\n\n');
}

function validate(body, version = APP_VERSION) {
  return validateLatestChangelog(body, version);
}

function makeRepo({ changelog = valid, declarations = 'pub const APP_VERSION: &str = "v4.11.0";' } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-changelog-'));
  fs.mkdirSync(path.join(root, 'rs-gui', 'src'), { recursive: true });
  fs.writeFileSync(path.join(root, 'CHANGELOG.md'), changelog);
  fs.writeFileSync(path.join(root, 'rs-gui', 'src', 'lib.rs'), declarations);
  return root;
}

function runCli(root) {
  return spawnSync(process.execPath, [path.resolve(__dirname, '..', 'check-changelog.cjs'), '--root', root], { encoding: 'utf8' });
}

function assertFinalChangelogGateOrdering(script) {
  script = script.replace(/\r\n/g, '\n');
  const releaseMarker = '# -- 0. release gates (FINAL only)';
  const releaseSection = script.indexOf(releaseMarker);
  assert.notEqual(releaseSection, -1, 'release-gate section marker must exist');
  const finalStart = script.indexOf('if ($Final -or $TestReleaseGates) {', releaseSection);
  const finalEndMarker = script.includes('\n}\n\n# -- 1. cargo build')
    ? '\n}\n\n# -- 1. cargo build'
    : '\n}\n\n$cargoArgList';
  const finalEnd = script.indexOf(finalEndMarker, finalStart);
  assert.notEqual(finalStart, -1, 'release-gate if ($Final -or $TestReleaseGates) block must exist');
  assert.notEqual(finalEnd, -1, 'release-gate if ($Final) block must have a stable end marker');

  const gate = script.indexOf("& node (Join-Path $root 'tools/check-changelog.cjs')");
  assert.notEqual(gate, -1, 'Final changelog CLI invocation must exist');
  assert.ok(gate > finalStart && gate < finalEnd, 'CHANGELOG CLI must be inside the Final release-gate block');

  const cargoProbe = script.indexOf('$cargo = Get-Command cargo');
  assert.notEqual(cargoProbe, -1, 'cargo command-availability probe must exist');
  assert.ok(gate < cargoProbe, 'CHANGELOG CLI must precede cargo command resolution');

  const operational = [
    script.indexOf('& cargo test -p rs-gui'),
    script.indexOf("@('build', '--release'"),
    script.indexOf('& cargo @cargoArgList'),
    script.indexOf('Copy-Item -LiteralPath $exe'),
    script.indexOf("@('clean')"),
  ];
  assert.ok(operational.every((index) => index !== -1), 'expected release test, build, copy and cleanup operations in build-rs.ps1');
  assert.ok(operational.every((index) => gate < index), 'CHANGELOG CLI gate must precede build/test/copy/cleanup');
}

function assertFinalCleanTreeGateOrdering(script) {
  script = script.replace(/\r\n/g, '\n');
  const cleanGate = script.indexOf('& pwsh -NoProfile -File $cleanTreeGate -Root $root');
  assert.notEqual(cleanGate, -1, 'Final clean-tree gate invocation must exist');
  const finalCondition = script.lastIndexOf('if ($Final -or $TestReleaseGates) {', cleanGate);
  assert.notEqual(finalCondition, -1, 'clean-tree gate must be conditional on Final or its isolated test mode');

  const operational = [
    script.indexOf("& node (Join-Path $root 'tools/check-changelog.cjs')"),
    script.indexOf("& node (Join-Path $root 'tools/verify-agent-text.cjs')"),
    script.indexOf("& node --test (Join-Path $root 'tools/tests/verify-agent-text.test.cjs')"),
    script.indexOf("& pwsh -NoProfile -File (Join-Path $root 'tools/tests/check-clean-tree.tests.ps1') -Root $root"),
    script.indexOf('& cargo test -p rs-gui --locked --test release_sync --test ui_html'),
    script.indexOf("@('build', '--release'"),
    script.indexOf('Copy-Item -LiteralPath $exe'),
    script.indexOf("@('clean')"),
  ];
  assert.ok(operational.every((index) => index !== -1), 'expected test/build/copy/cleanup operations in build-rs.ps1');
  assert.ok(operational.every((index) => cleanGate < index), 'clean-tree gate must precede tests/build/copy/cleanup');
  assert.ok(cleanGate < script.indexOf('$env:CARGO_TARGET_DIR'), 'clean-tree gate must precede target-dir resolution');
}

test('accepts a bullet of exactly 40 Unicode code points and rejects 41', () => {
  assert.equal(validate(`${intro}- ${'a'.repeat(40)}`).ok, true);
  const tooLong = validate(`${intro}- ${'a'.repeat(41)}`);
  assert.equal(tooLong.ok, false);
  assert.match(tooLong.errors.join('\n'), /40/);
});

test('uses Unicode code points for emoji bullet length', () => {
  assert.equal(validate(`${intro}- ${'😀'.repeat(40)}`).ok, true);
  assert.equal(validate(`${intro}- ${'😀'.repeat(41)}`).ok, false);
});

test('requires one through five items in a version block', () => {
  assert.equal(validate(`${intro}- one`).ok, true);
  assert.equal(validate(`${intro}- 0\n- 1\n- 2\n\n### ✨ 体验优化\n\n- 3\n- 4`).ok, true);
  assert.equal(validate(intro).ok, false);
  assert.equal(validate(`${intro}${Array.from({ length: 6 }, (_, i) => `- ${i}`).join('\n')}`).ok, false);
});

test('allows empty legal categories alongside items, with section limit zero through three', () => {
  assert.equal(validate(`${intro}### ✨ 体验优化\n\n- only item\n\n### 🐛 Bug 修复\n`).ok, true);
  assert.equal(validate(`${intro}${Array.from({ length: 3 }, (_, i) => `- ${i}`).join('\n')}`).ok, true);
  assert.equal(validate(`${intro}${Array.from({ length: 4 }, (_, i) => `- ${i}`).join('\n')}`).ok, false);
});

test('rejects duplicate and illegal categories', () => {
  assert.equal(validate(`${intro}- item\n\n### 🚀 新功能\n\n- again`).ok, false);
  assert.equal(validate(`${intro}- item\n\n### Other\n\n- other`).ok, false);
});

test('accepts LF and CRLF line endings identically', () => {
  assert.equal(validate(valid).ok, true);
  assert.equal(validate(valid.replace(/\n/g, '\r\n')).ok, true);
});

test('ignores invalid historical blocks but rejects malformed current content', () => {
  const history = `${valid}\n\n## v4.10.0 · Old\n\n### 🚀 新功能\n\n- ${'x'.repeat(80)}\n- another\n- third\n- fourth`;
  assert.equal(validate(history).ok, true);
  assert.equal(validate(`${intro}- item\n  - nested`).ok, false);
  assert.equal(validate(`${intro}- item\n\n\`\`\`js\ncode\n\`\`\``).ok, false);
  assert.equal(validate(`${intro}- item\nunknown text`).ok, false);
});

test('requires an exact valid app version and title matching it', () => {
  const good = validate(valid, APP_VERSION);
  assert.equal(good.ok, true);
  assert.equal(validate(valid, '').ok, false);
  assert.equal(validate(valid, '4.11.0').ok, false);
  assert.equal(validate('### 🚀 新功能\n\n- item', APP_VERSION).ok, false);
  assert.equal(validate(`${valid}\n\n## v4.11.0 · duplicate\n\n### 🚀 新功能\n\n- again`, APP_VERSION).ok, false);
  assert.equal(validate(valid.replace('v4.11.0', 'v4.11.x'), APP_VERSION).ok, false);
  assert.equal(validate(valid.replace('v4.11.0', 'v4.10.9'), APP_VERSION).ok, false);
  assert.equal(validate(valid.replace('v4.11.0', 'v04.11.0'), 'v04.11.0').ok, false);
  assert.equal(validate(valid.replace('v4.11.0', 'v04.11.0'), APP_VERSION).ok, false);
  assert.equal(validate(valid.replace('v4.11.0', 'v0.1.0'), 'v0.1.0').ok, true);
});

test('CLI accepts harmless multiline APP_VERSION formatting', (t) => {
  const root = makeRepo({ declarations: 'pub const APP_VERSION:\n    &str =\n    "v4.11.0"\n    ;' });
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const result = runCli(root);
  assert.equal(result.status, 0, result.stderr);
});

test('CLI requires one APP_VERSION declaration and reports file and line', (t) => {
  const missing = makeRepo({ declarations: 'pub const OTHER: &str = "v4.11.0";' });
  t.after(() => fs.rmSync(missing, { recursive: true, force: true }));
  const result = runCli(missing);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /rs-gui[\\/]src[\\/]lib\.rs:\d+/);

  const repeated = makeRepo({ declarations: 'pub const APP_VERSION: &str = "v4.11.0";\npub const APP_VERSION: &str = "v4.11.0";' });
  t.after(() => fs.rmSync(repeated, { recursive: true, force: true }));
  const repeatedResult = runCli(repeated);
  assert.equal(repeatedResult.status, 1);
  assert.match(repeatedResult.stderr, /rs-gui[\\/]src[\\/]lib\.rs:\d+/);

  const malformed = makeRepo({ declarations: 'pub const APP_VERSION: &str = "v4.11.x";' });
  t.after(() => fs.rmSync(malformed, { recursive: true, force: true }));
  const malformedResult = runCli(malformed);
  assert.equal(malformedResult.status, 1);
  assert.match(malformedResult.stderr, /rs-gui[\\/]src[\\/]lib\.rs:\d+/);
});

test('CLI succeeds for a valid temporary repo and does not mutate inputs', (t) => {
  const root = makeRepo();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'CHANGELOG.md');
  const before = fs.readFileSync(file);
  const result = runCli(root);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(fs.readFileSync(file), before);
});

test('CLI reports missing changelog with a file and line diagnostic', (t) => {
  const root = makeRepo();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.rmSync(path.join(root, 'CHANGELOG.md'));
  const result = runCli(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /CHANGELOG\.md:\d+/);
});

test('Final mode scopes changelog CLI inside -Final and runs it before cargo/build/copy/cleanup', () => {
  const script = fs.readFileSync(path.resolve(__dirname, '..', '..', 'build-rs.ps1'), 'utf8');
  assertFinalChangelogGateOrdering(script);
});

test('static gate test rejects a changelog invocation moved outside the release-gate block', () => {
  const script = fs.readFileSync(path.resolve(__dirname, '..', '..', 'build-rs.ps1'), 'utf8').replace(/\r\n/g, '\n');
  const releaseMarker = '# -- 0. release gates (FINAL only)';
  const gateStart = script.indexOf("  $node = Get-Command node", script.indexOf(releaseMarker));
  const gateEnd = script.indexOf('  Write-Host "[0/6] release gates', gateStart);
  assert.ok(gateStart > -1 && gateEnd > gateStart, 'gate block must be present for mutation fixture');
  const gateBlock = script.slice(gateStart, gateEnd);
  const moved = script
    .replace(gateBlock, '')
    .replace(releaseMarker, `${gateBlock}${releaseMarker}`);
  assert.throws(() => assertFinalChangelogGateOrdering(moved), /inside the Final release-gate block/);
});

test('Final clean-tree gate precedes tests, build, copy and cleanup', () => {
  const script = fs.readFileSync(path.resolve(__dirname, '..', '..', 'build-rs.ps1'), 'utf8');
  assertFinalCleanTreeGateOrdering(script);
});

test('clean-tree ordering check rejects Node verifier tests moved before the gate', () => {
  const script = fs.readFileSync(path.resolve(__dirname, '..', '..', 'build-rs.ps1'), 'utf8').replace(/\r\n/g, '\n');
  const gateCall = '& pwsh -NoProfile -File $cleanTreeGate -Root $root';
  const nodeTests = "& node --test (Join-Path $root 'tools/tests/verify-agent-text.test.cjs')";
  const moved = script.replace(gateCall, `${nodeTests}\n  ${gateCall}`);
  assert.throws(() => assertFinalCleanTreeGateOrdering(moved), /clean-tree gate must precede tests\/build\/copy\/cleanup/);
});

test('clean-tree ordering check rejects clean-tree self-test moved before the gate', () => {
  const script = fs.readFileSync(path.resolve(__dirname, '..', '..', 'build-rs.ps1'), 'utf8').replace(/\r\n/g, '\n');
  const gateCall = '& pwsh -NoProfile -File $cleanTreeGate -Root $root';
  const cleanTreeTests = "& pwsh -NoProfile -File (Join-Path $root 'tools/tests/check-clean-tree.tests.ps1') -Root $root";
  const moved = script.replace(gateCall, `${cleanTreeTests}\n  ${gateCall}`);
  assert.throws(() => assertFinalCleanTreeGateOrdering(moved), /clean-tree gate must precede tests\/build\/copy\/cleanup/);
});

test('release_sync retains the required version anchors without a CLAUDE heading', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '..', '..', 'rs-gui', 'tests', 'release_sync.rs'), 'utf8');
  for (const anchor of [
    'ui.html etchVer',
    '铭牌无障碍标注',
    '铭牌正文',
    'ui.html 铭牌',
    'ui.html buildNo',
    'ui.html verChip',
    'ui.html UI_CUR',
    'ui.html CHANGELOG_DATA 首条',
    'version.rc FILEVERSION',
    'version.rc PRODUCTVERSION',
    'version.rc FileVersion',
    'version.rc ProductVersion',
    'README 版本徽章',
    'CHANGELOG.md 顶条',
    'rs_gui::APP_VERSION',
  ]) {
    assert.ok(source.includes(anchor), `release_sync.rs must retain ${anchor}`);
  }
  assert.match(source, /assert_eq!\(\s*checked\.len\(\),\s*12/);
  assert.doesNotMatch(source, /CLAUDE\.md|当前状态/);
  assert.match(source, /unwrap_or_else\(\|\| panic!\("找不到锚点/);
});

test('status-facts keeps direct APP_VERSION and README facts without CLAUDE parsing', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '..', '..', 'tools', 'status-facts.ps1'), 'utf8');
  const code = source.split(/\r?\n/).filter((line) => !line.trimStart().startsWith('#')).join('\n');
  assert.match(source, /APP_VERSION/);
  assert.match(source, /README badge/);
  assert.match(source, /disk exe/);
  assert.doesNotMatch(code, /CLAUDE\.md|当前状态/);
});

test('Windows text-contract workflow runs only local Node and PowerShell checks', () => {
  const workflow = fs.readFileSync(path.resolve(__dirname, '..', '..', '.github', 'workflows', 'agent-text-contracts.yml'), 'utf8');
  assert.match(workflow, /runs-on:\s*windows-latest/);
  assert.match(workflow, /tools\/verify-agent-text\.cjs/);
  assert.match(workflow, /tools\/tests\/verify-agent-text\.test\.cjs/);
  assert.match(workflow, /tools\/tests\/check-clean-tree\.tests\.ps1/);
  assert.match(workflow, /node tools\/check-changelog\.cjs --root \./);
  assert.doesNotMatch(workflow, /secrets\./i);
  assert.doesNotMatch(workflow, /(^|\s)(cargo|ProxyDeck|Start-Service|Start-Process|taskkill)\b/i);
});

test('local cognitive verifier runs real-root changelog validation', () => {
  const verifier = fs.readFileSync(path.resolve(__dirname, '..', 'verify-cognitive-contracts.ps1'), 'utf8');
  assert.match(verifier, /Invoke-Step 'CHANGELOG' \$node @\(\(Join-Path \$Root 'tools\/check-changelog\.cjs'\),'--root',\$Root\)/);
});

test('Windows text-contract workflow watches embedded UI and UI contract test paths', () => {
  const workflow = fs.readFileSync(path.resolve(__dirname, '..', '..', '.github', 'workflows', 'agent-text-contracts.yml'), 'utf8');
  for (const trigger of ['pull_request', 'push']) {
    const block = workflow.match(new RegExp(`^  ${trigger}:\\r?\\n([\\s\\S]*?)(?=^  [\\w-]+:|^permissions:)`, 'm'));
    assert.ok(block, `${trigger} trigger must exist`);
    for (const file of ['rs-gui/ui.html', 'rs-gui/tests/ui_html.rs']) {
      assert.ok(block[1].split(/\r?\n/).includes(`      - '${file}'`), `${trigger} paths must include ${file}`);
    }
  }
});

test('embedded UI paths disable Git text conversion', () => {
  const attributes = fs.readFileSync(path.resolve(__dirname, '..', '..', '.gitattributes'), 'utf8');
  assert.match(attributes, /^app\/ui\.html\s+-text$/m);
  assert.match(attributes, /^rs-gui\/ui\.html\s+-text$/m);
});
