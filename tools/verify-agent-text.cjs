'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { TextDecoder } = require('node:util');
const { spawnSync } = require('node:child_process');

function usage() {
  console.error('Usage: node tools/verify-agent-text.cjs --root <repo>');
  process.exitCode = 2;
}

function parseRoot(args) {
  const index = args.indexOf('--root');
  if (index < 0 || !args[index + 1] || args[index + 1].startsWith('--')) return null;
  return path.resolve(args[index + 1]);
}

function verify(root) {
  if (!fs.statSync(root).isDirectory()) throw new Error(`not a directory: ${root}`);

  const claudePath = path.join(root, 'CLAUDE.md');
  const claudeBytes = fs.readFileSync(claudePath);
  if (claudeBytes.length > 4096) {
    throw new Error(`CLAUDE.md is ${claudeBytes.length} bytes; maximum is 4096`);
  }

  const listing = spawnSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'buffer' });
  if (listing.error) throw listing.error;
  if (listing.status !== 0) {
    throw new Error(`git ls-files failed with exit code ${listing.status}`);
  }
  const trackedPowerShell = listing.stdout
    .toString('utf8')
    .split('\0')
    .filter((file) => file.length > 0 && /\.ps1$/i.test(file));
  if (trackedPowerShell.length === 0) throw new Error('tracked PowerShell file scan is empty');

  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const relativePath of trackedPowerShell) {
    const filePath = path.join(root, relativePath);
    const bytes = fs.readFileSync(filePath);
    const hasBom = bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    if (hasBom) {
      try {
        decoder.decode(bytes.subarray(3));
      } catch {
        throw new Error(`${relativePath}: UTF-8 BOM present but content is not valid UTF-8`);
      }
      continue;
    }

    for (let index = 0; index < bytes.length; index += 1) {
      if (bytes[index] >= 0x80) {
        throw new Error(`${relativePath}: no-BOM PowerShell must be ASCII (non-ASCII byte at offset ${index})`);
      }
    }
  }

  console.log(`verify-agent-text: OK CLAUDE.md=${claudeBytes.length}/4096 bytes, tracked PowerShell files=${trackedPowerShell.length}`);
}

const root = parseRoot(process.argv.slice(2));
if (!root) {
  usage();
} else {
  try {
    verify(root);
  } catch (error) {
    console.error(`verify-agent-text: ${error.message}`);
    process.exitCode = 1;
  }
}
