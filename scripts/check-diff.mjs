import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const PROTECTED_PATTERNS = [
  /^\.github\/workflows\//,
  /^scripts\/verify/,
  /^scripts\/check-/,
  /^package\.json$/,
  /(^|\/)AGENTS\.md$/,
  /^tests\/guardrails/,
  /^tests\/fixtures\/eslint-legacy-baseline\.json$/,
  /^vitest\.config\./,
  /^eslint\.config\./,
  /(^|\/)rules-registry\.json$/,
  /(^|\/)check-governance\.ps1$/,
  /(^|\/)G0_G3_SOP\.md$/,
  /(^|\/)BUSINESS_RULES\.md$/,
];

const FORBIDDEN_ADDED_PATTERNS = [
  { id: 'TEST-SKIP', re: /\b(?:it|test|describe)\.skip\s*\(|\bx(?:it|test|describe)\s*\(|\{\s*skip\s*:\s*true\s*\}/, label: 'Skipped test (.skip / xtest / skip: true)' },
  { id: 'TEST-ONLY', re: /\b(?:it|test|describe)\.only\s*\(|\{\s*only\s*:\s*true\s*\}/, label: 'Focused test (.only / only: true)' },
  { id: 'ESLINT-DISABLE', re: /(?:\/\/|\/\*|<!--)\s*eslint-disable(?:-next-line|-line)?\b/, label: 'Inline eslint-disable directive' },
];

function normalize(p) {
  return p.trim().replace(/\\/g, '/').replace(/^\.\//, '');
}

export function isProtectedPath(filePath) {
  const norm = normalize(filePath);
  return PROTECTED_PATTERNS.some((re) => re.test(norm));
}

export function analyzeDiff({ changedFiles = [], deletedFiles = [], diffText = '' }) {
  const protectedHits = [];
  for (const raw of changedFiles) {
    const file = normalize(raw);
    if (file && isProtectedPath(file)) {
      protectedHits.push(file);
    }
  }

  const deletedTests = [];
  for (const raw of deletedFiles) {
    const file = normalize(raw);
    if (/^tests\/.+\.(test|spec)\.(js|mjs|cjs|ts)$/.test(file)) {
      deletedTests.push(file);
    }
  }

  const forbiddenHits = [];
  if (diffText) {
    let currentFile = '<unknown>';
    let removedAssertions = 0;
    let addedAssertions = 0;
    for (const line of diffText.split(/\r?\n/)) {
      if (line.startsWith('+++ b/')) {
        currentFile = normalize(line.slice(6));
        continue;
      }
      if (line.startsWith('--- ') || line.startsWith('@@')) continue;
      if (line.startsWith('-') && !line.startsWith('--')) {
        if (/\b(?:assert\.|expect\(|test\()/.test(line)) removedAssertions++;
        continue;
      }
      if (!line.startsWith('+')) continue;
      const body = line.slice(1);
      if (/\b(?:assert\.|expect\(|test\()/.test(body)) addedAssertions++;

      // Ignore checker/test fixture definition files? No — fail-closed, callers decide scope.
      for (const rule of FORBIDDEN_ADDED_PATTERNS) {
        if (rule.re.test(body)) {
          forbiddenHits.push({
            id: rule.id,
            file: currentFile,
            label: rule.label,
            snippet: body.trim().slice(0, 120),
          });
        }
      }
    }

    if (removedAssertions > addedAssertions) {
      forbiddenHits.push({
        id: 'ASSERT-DROP',
        file: '<diff-total>',
        label: `Net assertion/test decrease (${removedAssertions} removed vs ${addedAssertions} added)`,
        snippet: '',
      });
    }
  }

  const needsReview =
    protectedHits.length > 0 || deletedTests.length > 0 || forbiddenHits.length > 0;

  return {
    ok: !needsReview,
    status: needsReview ? 'NEEDS_INDEPENDENT_REVIEW' : 'PASS',
    protectedHits,
    deletedTests,
    forbiddenHits,
  };
}

function getArg(args, name) {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) return null;
  return args[idx + 1];
}

function gitOutput(args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function main() {
  const args = process.argv.slice(2);
  const reportOnly = args.includes('--report-only');
  const range = getArg(args, '--range');
  const filesArg = getArg(args, '--files');
  const diffArg = getArg(args, '--diff-text');

  let changedFiles = [];
  let deletedFiles = [];
  let diffText = '';

  if (filesArg) {
    changedFiles = fs
      .readFileSync(filesArg, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (diffArg) diffText = fs.readFileSync(diffArg, 'utf8');
  } else if (diffArg) {
    diffText = fs.readFileSync(diffArg, 'utf8');
    changedFiles = [...diffText.matchAll(/^\+\+\+ b\/(.+)$/gm)].map((m) => m[1]);
  } else {
    const baseRange = range || 'origin/master...HEAD';
    try {
      const nameStatus = gitOutput(['diff', '--name-status', baseRange]);
      for (const line of nameStatus.split(/\r?\n/).filter(Boolean)) {
        const [status, ...rest] = line.split('\t');
        const file = rest[rest.length - 1];
        changedFiles.push(file);
        if (status.startsWith('D')) deletedFiles.push(file);
      }
      diffText = gitOutput(['diff', '-U0', baseRange]);
    } catch {
      const wt = gitOutput(['status', '--porcelain']);
      for (const line of wt.split(/\r?\n/).filter(Boolean)) {
        const status = line.slice(0, 2);
        const file = line.slice(3).trim();
        changedFiles.push(file);
        if (status.includes('D')) deletedFiles.push(file);
      }
      diffText = gitOutput(['diff', '-U0', 'HEAD']);
    }
  }

  const result = analyzeDiff({ changedFiles, deletedFiles, diffText });
  console.log(`Diff Guard Status: ${result.status} (changed=${changedFiles.length})`);
  if (result.protectedHits.length > 0) {
    console.log('\nProtected paths touched (NEEDS_INDEPENDENT_REVIEW):');
    for (const f of result.protectedHits) console.log(`  - ${f}`);
  }
  if (result.deletedTests.length > 0) {
    console.log('\nDeleted test files (R-GLB-003):');
    for (const f of result.deletedTests) console.log(`  - ${f}`);
  }
  if (result.forbiddenHits.length > 0) {
    console.log('\nForbidden diff patterns (R-GLB-003):');
    for (const h of result.forbiddenHits) {
      console.log(`  - [${h.id}] ${h.file}: ${h.label}${h.snippet ? ` -> ${h.snippet}` : ''}`);
    }
  }

  if (!result.ok && !reportOnly) {
    console.error('\nFAIL: Diff requires independent QA/Release Guard review (exit 1).');
    process.exit(1);
  }
  if (result.ok) {
    console.log('PASS: No protected paths or forbidden diff patterns detected.');
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) main();
