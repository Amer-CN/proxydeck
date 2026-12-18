'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const verifier = path.join(__dirname, '..', 'verify-agent-text.cjs');

function fixture(t, { claudeBytes = Buffer.alloc(128, 0x41), scripts = [['tools/check.ps1', Buffer.from("Write-Output 'ok'\n", 'ascii')]] } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-agent-text fixture-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  fs.writeFileSync(path.join(root, 'CLAUDE.md'), claudeBytes);
  for (const [relativePath, contents] of scripts) {
    const fullPath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, contents);
  }

  const init = spawnSync('git', ['-C', root, 'init', '--quiet'], { encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  const add = spawnSync('git', ['-C', root, 'add', '--all'], { encoding: 'utf8' });
  assert.equal(add.status, 0, add.stderr);
  return root;
}

function runVerifier(root) {
  return spawnSync(process.execPath, [verifier, '--root', root], { encoding: 'utf8' });
}

test('passes tracked ASCII PowerShell without a BOM', (t) => {
  const root = fixture(t);
  const result = runVerifier(root);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('passes tracked UTF-8 BOM PowerShell containing Chinese', (t) => {
  const script = Buffer.concat([
    Buffer.from([0xef, 0xbb, 0xbf]),
    Buffer.from("Write-Output '中文'\n", 'utf8'),
  ]);
  const root = fixture(t, { scripts: [['tools/chinese.ps1', script]] });
  const result = runVerifier(root);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('rejects non-ASCII bytes in PowerShell without a BOM', (t) => {
  const script = Buffer.from("Write-Output '中文'\n", 'utf8');
  const root = fixture(t, { scripts: [['tools/chinese.ps1', script]] });
  const result = runVerifier(root);
  assert.notEqual(result.status, 0, result.stdout);
  assert.match(result.stderr, /no-BOM PowerShell must be ASCII/);
});

test('rejects malformed UTF-8 after a BOM', (t) => {
  const script = Buffer.from([0xef, 0xbb, 0xbf, 0xc3, 0x28]);
  const root = fixture(t, { scripts: [['tools/bad-utf8.ps1', script]] });
  const result = runVerifier(root);
  assert.notEqual(result.status, 0, result.stdout);
  assert.match(result.stderr, /not valid UTF-8/);
});

test('rejects a repository with no tracked PowerShell scripts', (t) => {
  const root = fixture(t, { scripts: [] });
  const result = runVerifier(root);
  assert.notEqual(result.status, 0, result.stdout);
  assert.match(result.stderr, /tracked PowerShell file scan is empty/);
});

test('accepts CLAUDE.md at exactly 4096 bytes', (t) => {
  const root = fixture(t, { claudeBytes: Buffer.alloc(4096, 0x41) });
  const result = runVerifier(root);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('rejects CLAUDE.md over 4096 bytes', (t) => {
  const root = fixture(t, { claudeBytes: Buffer.alloc(4097, 0x41) });
  const result = runVerifier(root);
  assert.notEqual(result.status, 0, result.stdout);
  assert.match(result.stderr, /maximum is 4096/);
});
