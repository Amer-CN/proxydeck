'use strict';

const fs = require('node:fs');
const path = require('node:path');

const APP_VERSION_RE = /^v\d+\.\d+\.\d+$/;
const RELEASE_TITLE_RE = /^## (v\S+) · (.+)$/;
const CATEGORY_NAMES = new Set(['🚀 新功能', '✨ 体验优化', '🐛 Bug 修复']);
const APP_VERSION_DECLARATION_RE = /^\s*pub\s+const\s+APP_VERSION\s*:/;
const APP_VERSION_VALUE_RE = /^\s*pub\s+const\s+APP_VERSION\s*:\s*&str\s*=\s*"([^"]+)"\s*;\s*$/;

function validateLatestChangelog(text, appVersion) {
  const errors = [];
  if (typeof text !== 'string') {
    return { ok: false, errors: ['line 1: CHANGELOG content must be text'] };
  }
  if (typeof appVersion !== 'string' || !APP_VERSION_RE.test(appVersion)) {
    errors.push('line 1: APP_VERSION must be a valid vX.Y.Z version');
  }

  const lines = text.split(/\r?\n/);
  const versionHeadings = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (/^##\s+v/.test(lines[index])) {
      versionHeadings.push({ line: index + 1, text: lines[index] });
    }
  }

  if (versionHeadings.length === 0) {
    errors.push('line 1: missing latest version title');
    return { ok: false, errors };
  }

  const first = versionHeadings[0];
  const titleMatch = RELEASE_TITLE_RE.exec(first.text);
  if (!titleMatch || !APP_VERSION_RE.test(titleMatch[1]) || !titleMatch[2].trim()) {
    errors.push(`line ${first.line}: invalid latest version title; expected "## vX.Y.Z · title"`);
  } else if (typeof appVersion === 'string' && APP_VERSION_RE.test(appVersion) && titleMatch[1] !== appVersion) {
    errors.push(`line ${first.line}: latest version ${titleMatch[1]} does not match APP_VERSION ${appVersion}`);
  }

  if (typeof appVersion === 'string' && APP_VERSION_RE.test(appVersion)) {
    for (const heading of versionHeadings.slice(1)) {
      const versionToken = (/^##\s+(v\S+)/.exec(heading.text) || [])[1];
      if (versionToken === appVersion) {
        errors.push(`line ${heading.line}: duplicate latest version title ${appVersion}`);
      }
    }
  }

  const endLine = versionHeadings.length > 1 ? versionHeadings[1].line - 1 : lines.length;
  let currentCategory = null;
  const categoriesSeen = new Set();
  const categoryCounts = new Map();
  const categoryLines = new Map();
  let totalItems = 0;

  for (let index = first.line + 1; index <= endLine; index += 1) {
    const line = lines[index - 1];
    if (line.trim() === '') continue;

    if (line.startsWith('### ')) {
      const category = line.slice(4);
      if (!CATEGORY_NAMES.has(category)) {
        errors.push(`line ${index}: illegal category "${category}"`);
        currentCategory = null;
        continue;
      }
      if (categoriesSeen.has(category)) {
        errors.push(`line ${index}: duplicate category "${category}"`);
      }
      categoriesSeen.add(category);
      categoryCounts.set(category, categoryCounts.get(category) || 0);
      if (!categoryLines.has(category)) categoryLines.set(category, index);
      currentCategory = category;
      continue;
    }

    if (/^- /.test(line)) {
      if (!currentCategory) {
        errors.push(`line ${index}: changelog item is outside a legal category section`);
        continue;
      }
      const itemText = line.slice(2);
      const codePoints = Array.from(itemText).length;
      totalItems += 1;
      categoryCounts.set(currentCategory, categoryCounts.get(currentCategory) + 1);
      if (codePoints > 40) {
        errors.push(`line ${index}: changelog item has ${codePoints} Unicode code points; maximum is 40`);
      }
      continue;
    }

    if (/^##\s+/.test(line)) {
      errors.push(`line ${index}: unknown heading content in latest version block`);
    } else {
      errors.push(`line ${index}: unknown content in latest version block`);
    }
  }

  if (totalItems < 1 || totalItems > 5) {
    errors.push(`line ${first.line}: latest version must contain 1–5 items; found ${totalItems}`);
  }
  for (const [category, count] of categoryCounts) {
    if (count > 3) {
      errors.push(`line ${categoryLines.get(category)}: category "${category}" has ${count} items; maximum is 3`);
    }
  }

  return { ok: errors.length === 0, errors };
}

function formatDiagnostic(file, line, message) {
  return `${file}:${line}: ${message}`;
}

function readAppVersion(root) {
  const relative = path.join('rs-gui', 'src', 'lib.rs');
  const fullPath = path.join(root, relative);
  let source;
  try {
    source = fs.readFileSync(fullPath, 'utf8');
  } catch (error) {
    return { error: formatDiagnostic(relative, 1, `cannot read APP_VERSION source: ${error.message}`) };
  }

  const lines = source.split(/\r?\n/);
  const declarations = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (APP_VERSION_DECLARATION_RE.test(lines[index])) declarations.push({ line: index + 1, text: lines[index] });
  }
  if (declarations.length !== 1) {
    const line = declarations.length > 1 ? declarations[1].line : 1;
    return { error: formatDiagnostic(relative, line, `expected exactly one APP_VERSION declaration; found ${declarations.length}`) };
  }

  const declaration = declarations[0];
  const match = APP_VERSION_VALUE_RE.exec(declaration.text);
  if (!match || !APP_VERSION_RE.test(match[1])) {
    return { error: formatDiagnostic(relative, declaration.line, 'APP_VERSION declaration must contain a valid vX.Y.Z string') };
  }
  return { value: match[1] };
}

function getRoot(args) {
  if (args.length === 0) return path.resolve(__dirname, '..');
  if (args.length !== 2 || args[0] !== '--root' || !args[1]) {
    return { error: formatDiagnostic('CHANGELOG.md', 1, 'usage: node tools/check-changelog.cjs [--root <repo>]') };
  }
  return path.resolve(args[1]);
}

function runCli(args) {
  const parsedRoot = getRoot(args);
  if (typeof parsedRoot !== 'string') {
    console.error(parsedRoot.error);
    return 1;
  }
  const root = parsedRoot;
  const changelogRelative = 'CHANGELOG.md';
  const changelogPath = path.join(root, changelogRelative);
  let text;
  try {
    text = fs.readFileSync(changelogPath, 'utf8');
  } catch (error) {
    console.error(formatDiagnostic(changelogRelative, 1, `cannot read CHANGELOG: ${error.message}`));
    return 1;
  }

  const version = readAppVersion(root);
  if (version.error) {
    console.error(version.error);
    return 1;
  }

  const result = validateLatestChangelog(text, version.value);
  if (!result.ok) {
    for (const error of result.errors) {
      const match = /^line (\d+): (.*)$/.exec(error);
      const line = match ? Number(match[1]) : 1;
      const message = match ? match[2] : error;
      console.error(formatDiagnostic(changelogRelative, line, message));
    }
    return 1;
  }

  console.log(`check-changelog: ${changelogRelative} latest block matches ${version.value}`);
  return 0;
}

module.exports = { validateLatestChangelog };

if (require.main === module) {
  process.exitCode = runCli(process.argv.slice(2));
}
