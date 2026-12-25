import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

function runStep(name, cmd, args = []) {
  console.log(`\n=== [${name}] ===`);
  const res = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: false,
    cwd: process.cwd(),
  });
  const ok = res.status === 0;
  console.log(`--> [${name}] ${ok ? 'PASS' : 'FAIL'} (exit=${res.status})`);
  return { name, ok, status: res.status };
}

function getCommitSha() {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

function main() {
  const args = process.argv.slice(2);
  const withDiff = args.includes('--with-diff');
  const strictRules = args.includes('--strict-rules');
  const sha = getCommitSha();
  console.log(`APS Verify Suite | HEAD=${sha}`);

  const results = [];

  // 1. Portfolio governance check (read-only, local path only)
  const govScript = 'D:/Work/Orca-Projects/Projects/portfolio/check-governance.ps1';
  if (fs.existsSync(govScript)) {
    results.push(
      runStep(
        'governance',
        'pwsh',
        ['-NoProfile', '-File', govScript, '-Scope', 'project:aps']
      )
    );
  } else {
    console.log('\n=== [governance] ===');
    console.log('SKIPPED_EXTERNAL_NOT_PRESENT (running outside portfolio workspace).');
    results.push({ name: 'governance', ok: true, status: 0, skipped: true });
  }

  // 2. ESLint strict on tooling/tests + legacy baseline gate on src/
  const eslintBin = path.resolve(process.cwd(), 'node_modules/eslint/bin/eslint.js');
  results.push(runStep('lint:strict', process.execPath, [eslintBin, 'eslint.config.mjs', 'scripts', 'tests']));
  results.push(runStep('lint:baseline', process.execPath, ['scripts/check-eslint-baseline.mjs']));

  // 3. APS rule & defect scan
  const ruleArgs = ['scripts/check-aps-rules.mjs'];
  if (strictRules) ruleArgs.push('--strict');
  results.push(runStep('check:rules', process.execPath, ruleArgs));

  // 4. Unit & guardrail tests (node:test)
  const testDir = path.resolve(process.cwd(), 'tests');
  const testFiles = fs
    .readdirSync(testDir)
    .filter((f) => f.endsWith('.test.mjs'))
    .map((f) => path.join('tests', f));
  results.push(runStep('test', process.execPath, ['--test', ...testFiles]));

  // 5. Workflow YAML static validation
  results.push(runStep('check:workflow', process.execPath, ['scripts/check-workflow-yaml.mjs']));

  // 6. Existing Vite 2.9 test build (direct bin invocation, no shell interpolation)
  const viteBin = path.resolve(process.cwd(), 'node_modules/vite/bin/vite.js');
  results.push(runStep('build-test', process.execPath, [viteBin, 'build', '--mode', 'test']));

  // 7. Optional fail-closed protected-path / forbidden-diff gate
  if (withDiff) {
    results.push(runStep('check:diff', process.execPath, ['scripts/check-diff.mjs']));
  }

  console.log('\n=== VERIFY SUMMARY ===');
  console.log(`Commit: ${sha}`);
  for (const r of results) {
    const tag = r.skipped ? 'SKIP (external)' : r.ok ? 'PASS' : 'FAIL';
    console.log(`  ${r.name.padEnd(16)} ${tag} (exit=${r.status})`);
  }

  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    console.error(`\nVERIFY FAILED: ${failed.map((f) => f.name).join(', ')}`);
    process.exit(1);
  }
  console.log('\nVERIFY PASSED (fail-closed checks succeeded).');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) main();
