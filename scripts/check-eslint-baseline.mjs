import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const BASELINE_PATH = path.resolve(process.cwd(), 'tests/fixtures/eslint-legacy-baseline.json');

function runEslintJson(targets) {
  const bin = path.resolve(
    process.cwd(),
    'node_modules/.bin',
    process.platform === 'win32' ? 'eslint.cmd' : 'eslint'
  );
  try {
    const out = execFileSync(bin, ['--format', 'json', ...targets], {
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024,
      shell: process.platform === 'win32',
    });
    return { results: JSON.parse(out), exitCode: 0 };
  } catch (err) {
    if (err.stdout) {
      return { results: JSON.parse(err.stdout), exitCode: err.status || 1 };
    }
    throw err;
  }
}

function summarizeErrors(results) {
  const errorsByFileRule = {};
  let totalErrors = 0;
  let totalWarnings = 0;
  const byRule = {};

  for (const fileResult of results) {
    const rel = path.relative(process.cwd(), fileResult.filePath).replace(/\\/g, '/');
    for (const msg of fileResult.messages) {
      const ruleId = msg.ruleId || 'parse-error';
      if (msg.severity === 2) {
        totalErrors++;
        const key = `${rel}::${ruleId}`;
        errorsByFileRule[key] = (errorsByFileRule[key] || 0) + 1;
        byRule[ruleId] = (byRule[ruleId] || 0) + 1;
      } else if (msg.severity === 1) {
        totalWarnings++;
      }
    }
  }
  return { totalErrors, totalWarnings, byRule, errorsByFileRule };
}

function main() {
  const args = process.argv.slice(2);
  const mode = args.includes('--report')
    ? 'report'
    : args.includes('--write-baseline')
      ? 'write'
      : 'check';

  const { results } = runEslintJson(['src']);
  const summary = summarizeErrors(results);

  console.log(
    `ESLint src/ scan: ${summary.totalErrors} error(s), ${summary.totalWarnings} warning(s) across ${results.length} file(s).`
  );
  const sortedRules = Object.entries(summary.byRule).sort((a, b) => b[1] - a[1]);
  for (const [rule, count] of sortedRules) {
    console.log(`  [error] ${rule}: ${count}`);
  }

  if (mode === 'report') {
    console.log('\nDetailed error locations:');
    for (const fileResult of results) {
      const rel = path.relative(process.cwd(), fileResult.filePath).replace(/\\/g, '/');
      for (const msg of fileResult.messages) {
        if (msg.severity === 2) {
          console.log(`  ${rel}:${msg.line}:${msg.column} [${msg.ruleId || 'parse-error'}] ${msg.message}`);
        }
      }
    }
    return;
  }

  if (mode === 'write') {
    const payload = {
      generatedFrom: 'bd260a7',
      note: 'Legacy ESLint error baseline for src/. Do NOT expand this baseline without independent QA review (R-GLB-001 / R-GLB-003).',
      totalErrors: summary.totalErrors,
      totalWarnings: summary.totalWarnings,
      errorsByFileRule: Object.fromEntries(
        Object.entries(summary.errorsByFileRule).sort(([a], [b]) => a.localeCompare(b))
      ),
    };
    fs.mkdirSync(path.dirname(BASELINE_PATH), { recursive: true });
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    console.log(`Wrote baseline to ${BASELINE_PATH}`);
    return;
  }

  if (!fs.existsSync(BASELINE_PATH)) {
    console.error(`FAIL: Baseline file missing: ${BASELINE_PATH}`);
    process.exit(1);
  }
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  const regressions = [];
  for (const [key, count] of Object.entries(summary.errorsByFileRule)) {
    const allowed = baseline.errorsByFileRule[key] || 0;
    if (count > allowed) {
      regressions.push({ key, count, allowed });
    }
  }

  if (regressions.length > 0) {
    console.error('\nFAIL: New ESLint error(s) exceed legacy baseline:');
    for (const r of regressions) {
      console.error(`  - ${r.key}: actual=${r.count} > baseline=${r.allowed}`);
    }
    process.exit(1);
  }
  console.log(`PASS: Zero new ESLint errors vs baseline (${baseline.generatedFrom}, legacy errors=${summary.totalErrors}).`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) main();
