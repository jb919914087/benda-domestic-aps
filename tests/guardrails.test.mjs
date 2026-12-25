import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import {
  RULE_SPECS,
  UNVERIFIED_CONTRACTS,
  scanSourceContent,
  scanRepo,
} from '../scripts/check-aps-rules.mjs';
import {
  analyzeDiff,
  isProtectedPath,
} from '../scripts/check-diff.mjs';
import { validateWorkflowContent } from '../scripts/check-workflow-yaml.mjs';

const ROOT = process.cwd();

describe('Rule provenance & AGENTS.md contract', () => {
  it('maps APS rules to valid portfolio rules-registry IDs', () => {
    const allowed = new Set(['R-APS-001', 'R-GLB-001', 'R-GLB-002', 'R-GLB-003', 'R-GLB-004', 'R-GLB-005', 'R-GLB-006', 'R-ROLE-001']);
    assert.ok(RULE_SPECS.length >= 13);
    const seen = new Set();
    for (const r of RULE_SPECS) {
      assert.ok(!seen.has(r.id), `Duplicate rule ID: ${r.id}`);
      seen.add(r.id);
      assert.ok(r.registryIds.length > 0, `Rule ${r.id} missing registryIds`);
      for (const id of r.registryIds) {
        assert.ok(allowed.has(id), `Rule ${r.id} references unknown registry ID ${id}`);
      }
    }
    const labelRule = RULE_SPECS.find((r) => r.id === 'APS-LABEL-001');
    assert.ok(labelRule.registryIds.includes('R-APS-001'));
  });

  it('keeps AGENTS.md <= 100 lines and cites required rule IDs', () => {
    const agentsPath = path.join(ROOT, 'AGENTS.md');
    assert.ok(fs.existsSync(agentsPath), 'AGENTS.md must exist at repo root');
    const content = fs.readFileSync(agentsPath, 'utf8');
    const lineCount = content.split(/\r?\n/).length;
    assert.ok(lineCount <= 100, `AGENTS.md must be <= 100 lines, got ${lineCount}`);
    for (const id of ['R-GLB-001', 'R-GLB-003', 'R-GLB-004', 'R-GLB-005', 'R-ROLE-001', 'R-APS-001']) {
      assert.ok(content.includes(id), `AGENTS.md must cite ${id}`);
    }
    assert.ok(content.includes('UNKNOWN_CONTRACT'));
  });

  it('explicitly records unverified backend/host contracts without mocking them', () => {
    assert.ok(UNVERIFIED_CONTRACTS.length >= 5);
    for (const gap of UNVERIFIED_CONTRACTS) {
      assert.equal(gap.status, 'UNKNOWN_CONTRACT');
      assert.ok(gap.summary.length > 10);
    }
  });
});

describe('Known APS defect rules — positive & negative fixtures', () => {
  it('APS-BRAND-001: catches missing brand "4" filter and passes when included', () => {
    const bad = `
      if (brand === "1") { list = list.filter(b => b.id === 1) }
      else if (brand === "2") { list = list.filter(b => b.id === 2) }
      else if (brand === "3") { list = list.filter(b => b.id === 3) }
    `;
    const good = `
      if (brand === "1") { list = list.filter(b => b.id === 1) }
      else if (brand === "2") { list = list.filter(b => b.id === 2) }
      else if (brand === "3") { list = list.filter(b => b.id === 3) }
      else if (brand === "4") { list = list.filter(b => b.id === 4) }
    `;
    assert.ok(scanSourceContent('src/utils/brand.js', bad).some((f) => f.ruleId === 'APS-BRAND-001'));
    assert.equal(scanSourceContent('src/utils/brand.js', good).filter((f) => f.ruleId === 'APS-BRAND-001').length, 0);
  });

  it('APS-BRAND-002: catches `brand || undefined` and passes nullish check', () => {
    const bad = `loadMcSeriesModels(brand || undefined)`;
    const good = `loadMcSeriesModels(brand ?? undefined)`;
    assert.ok(scanSourceContent('src/views/Part/index.vue', bad).some((f) => f.ruleId === 'APS-BRAND-002'));
    assert.equal(scanSourceContent('src/views/Part/index.vue', good).filter((f) => f.ruleId === 'APS-BRAND-002').length, 0);
  });

  it('APS-CONST-001: catches debugger statement and ignores comments', () => {
    const bad = `const hasPermission = (p) => {\n  debugger\n  return true\n}`;
    const good = `const hasPermission = (p) => {\n  // debugger removed\n  return true\n}`;
    assert.ok(scanSourceContent('src/api/Constants.js', bad).some((f) => f.ruleId === 'APS-CONST-001'));
    assert.equal(scanSourceContent('src/api/Constants.js', good).filter((f) => f.ruleId === 'APS-CONST-001').length, 0);
  });

  it('APS-CONST-002: catches substring permission check and passes exact includes', () => {
    const bad = `const hasPermission = (p) => { for (const per of all) { if (per.indexOf(p) > -1) return true } }`;
    const good = `const hasPermission = (p) => { return Boolean(p && all && all.includes(p)) }`;
    assert.ok(scanSourceContent('src/api/Constants.js', bad).some((f) => f.ruleId === 'APS-CONST-002'));
    assert.equal(scanSourceContent('src/api/Constants.js', good).filter((f) => f.ruleId === 'APS-CONST-002').length, 0);
  });

  it('APS-IMPORT-001: catches lowercase @/views/part/ import and passes @/views/Part/', () => {
    const bad = `import Part from "@/views/part/Part.vue"`;
    const good = `import Part from "@/views/Part/Part.vue"`;
    assert.ok(scanSourceContent('src/views/Part/index.vue', bad).some((f) => f.ruleId === 'APS-IMPORT-001'));
    assert.equal(scanSourceContent('src/views/Part/index.vue', good).filter((f) => f.ruleId === 'APS-IMPORT-001').length, 0);
  });

  it('APS-LABEL-001/002/003 (R-APS-001): catches PartLabel state leak, unawaited print, duplicate push', () => {
    const bad = `
      const handleClose = () => {
        showDialog.value = false
        tableData.value = []
      }
      const print = async () => {
        printPartLabel(JSON.parse(JSON.stringify(multipleSelection.value)))
        handleClose()
        return // skip receipt
      }
      const getList = async () => {
        const { data } = await queryPartLabel({})
        tableData.value = data || []
        multipleSelection.value.push(row)
      }
    `;
    const good = `
      const handleClose = () => {
        showDialog.value = false
        tableData.value = []
        multipleSelection.value = []
        poIdList.value = []
        partIdList.value = []
        partLabelList.value = []
        Object.keys(searchForm).forEach((k) => delete searchForm[k])
      }
      const print = async () => {
        await printPartLabel(JSON.parse(JSON.stringify(multipleSelection.value)))
        handleClose()
      }
      const getList = async () => {
        const { data } = await queryPartLabel({})
        tableData.value = data || []
        multipleSelection.value = []
        multipleSelection.value.push(row)
      }
    `;
    const badIds = new Set(scanSourceContent('src/components/Label/PartLabel.vue', bad).map((f) => f.ruleId));
    assert.ok(badIds.has('APS-LABEL-001'));
    assert.ok(badIds.has('APS-LABEL-002'));
    assert.ok(badIds.has('APS-LABEL-003'));

    const goodHits = scanSourceContent('src/components/Label/PartLabel.vue', good);
    assert.equal(goodHits.length, 0, `Expected 0 hits, got: ${JSON.stringify(goodHits)}`);
  });

  it('APS-LOG-001: catches unguarded .mcSeriesModel.id and passes optional chaining', () => {
    const bad = `const params = { mcSeriesModelId: part.value.mcSeriesModel.id }`;
    const good = `const params = { mcSeriesModelId: part.value?.mcSeriesModel?.id }`;
    assert.ok(scanSourceContent('src/views/Part/PartLog.vue', bad).some((f) => f.ruleId === 'APS-LOG-001'));
    assert.equal(scanSourceContent('src/views/Part/PartLog.vue', good).filter((f) => f.ruleId === 'APS-LOG-001').length, 0);
  });

  it('APS-EP-001: catches `<el-radio :value=...>` and passes `:label`', () => {
    const bad = `<el-radio :value="true">启用</el-radio>`;
    const good = `<el-radio :label="true">启用</el-radio>`;
    assert.ok(scanSourceContent('src/views/PartDault/PartDaultDialog.vue', bad).some((f) => f.ruleId === 'APS-EP-001'));
    assert.equal(scanSourceContent('src/views/PartDault/PartDaultDialog.vue', good).filter((f) => f.ruleId === 'APS-EP-001').length, 0);
  });

  it('APS-VUE2-001: catches `slot="trigger"` and passes `#trigger`', () => {
    const bad = `<el-button slot="trigger">选取文件</el-button>`;
    const good = `<template #trigger><el-button>选取文件</el-button></template>`;
    assert.ok(scanSourceContent('src/views/Part/Part.vue', bad).some((f) => f.ruleId === 'APS-VUE2-001'));
    assert.equal(scanSourceContent('src/views/Part/Part.vue', good).filter((f) => f.ruleId === 'APS-VUE2-001').length, 0);
  });

  it('APS-REQ-001/002: catches singleton loading and URL-param 401 redirect', () => {
    const bad = `let loading = null\nif(!getUrlParam("token")){ location.href = '#/login' }`;
    const partial = `let loading = null\nlet loadingCount = 0`;
    const good = `let loading = null\nlet loadingCount = 0\nconst loadingConfigs = new WeakSet()\nif(!store.indms){ location.href = '#/login' }`;
    const badIds = new Set(scanSourceContent('src/api/request.js', bad).map((f) => f.ruleId));
    assert.ok(badIds.has('APS-REQ-001'));
    assert.ok(badIds.has('APS-REQ-002'));
    assert.ok(scanSourceContent('src/api/request.js', partial).some((f) => f.ruleId === 'APS-REQ-001'));
    assert.equal(scanSourceContent('src/api/request.js', good).length, 0);
  });
});

describe('Protected paths & forbidden diff gate (R-GLB-001 / R-GLB-003)', () => {
  it('passes clean business-only diff', () => {
    const res = analyzeDiff({
      changedFiles: ['src/views/Part/Part.vue'],
      deletedFiles: [],
      diffText: '+++ b/src/views/Part/Part.vue\n@@ -1,1 +1,1 @@\n-const a = 1;\n+const a = 2;\n',
    });
    assert.equal(res.ok, true);
    assert.equal(res.status, 'PASS');
  });

  it('flags every protected path as NEEDS_INDEPENDENT_REVIEW', () => {
    const protectedSamples = [
      '.github/workflows/aps-ci.yml',
      'scripts/verify.mjs',
      'scripts/check-aps-rules.mjs',
      'AGENTS.md',
      'tests/guardrails.test.mjs',
      'tests/fixtures/eslint-legacy-baseline.json',
      'eslint.config.mjs',
      'vitest.config.ts',
      'package.json',
    ];
    for (const file of protectedSamples) {
      assert.equal(isProtectedPath(file), true, `Expected protected: ${file}`);
      const res = analyzeDiff({ changedFiles: [file] });
      assert.equal(res.ok, false);
      assert.equal(res.status, 'NEEDS_INDEPENDENT_REVIEW');
      assert.ok(res.protectedHits.includes(file));
    }
  });

  it('fails closed on added .skip / .only / comment eslint-disable / deleted test / assertion drop', () => {
    const skipDiff = '+++ b/tests/a.test.mjs\n+it.' + 'skip("x", () => {})\n';
    const onlyDiff = '+++ b/tests/a.test.mjs\n+test.' + 'only("x", () => {})\n';
    const disableDiff = '+++ b/src/a.js\n+// eslint-' + 'disable-next-line no-debugger\n';
    const blockDisableDiff = '+++ b/src/a.js\n+/* eslint-' + 'disable no-debugger */\n';
    const htmlDisableDiff = '+++ b/src/a.vue\n+<!-- eslint-' + 'disable-next-line vue/no-unused-vars -->\n';
    const literalSafeDiff = '+++ b/tests/meta.test.mjs\n+const msg = "mentions eslint-' + 'disable in prose";\n';
    const dropDiff = '+++ b/tests/a.test.mjs\n-assert.equal(1, 1)\n-assert.equal(2, 2)\n+assert.equal(1, 1)\n';

    assert.equal(analyzeDiff({ changedFiles: ['tests/a.test.mjs'], diffText: skipDiff }).ok, false);
    assert.equal(analyzeDiff({ changedFiles: ['tests/a.test.mjs'], diffText: onlyDiff }).ok, false);
    assert.equal(analyzeDiff({ changedFiles: ['src/a.js'], diffText: disableDiff }).ok, false);
    assert.equal(analyzeDiff({ changedFiles: ['src/a.js'], diffText: blockDisableDiff }).ok, false);
    assert.equal(analyzeDiff({ changedFiles: ['src/a.vue'], diffText: htmlDisableDiff }).ok, false);
    assert.equal(analyzeDiff({ changedFiles: ['tests/meta.test.mjs'], diffText: literalSafeDiff }).ok, true);
    assert.equal(analyzeDiff({ changedFiles: ['tests/a.test.mjs'], diffText: dropDiff }).ok, false);

    const delRes = analyzeDiff({
      changedFiles: ['tests/sample.test.mjs'],
      deletedFiles: ['tests/sample.test.mjs'],
    });
    assert.equal(delRes.ok, false);
    assert.equal(delRes.deletedTests.length, 1);
  });
});

describe('ESLint config positive & negative enforcement', () => {
  const eslintBin = path.resolve(ROOT, 'node_modules/eslint/bin/eslint.js');

  function lintSnippet(filePath, code) {
    try {
      execFileSync(process.execPath, [eslintBin, '--stdin', '--stdin-filename', filePath], {
        input: code,
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe'],
        shell: false,
      });
      return { ok: true, output: '' };
    } catch (err) {
      return { ok: false, output: `${err.stdout || ''}${err.stderr || ''}` };
    }
  }

  it('rejects debugger, const reassignment, and unreachable code', () => {
    const dbg = lintSnippet('src/tmp.js', 'export const x = () => { debugger; return 1; };\n');
    assert.equal(dbg.ok, false);
    assert.match(dbg.output, /no-debugger/);

    const constErr = lintSnippet('src/tmp.js', 'const m = {}; m = { a: 1 }; export { m };\n');
    assert.equal(constErr.ok, false);
    assert.match(constErr.output, /no-const-assign/);

    const unreach = lintSnippet('src/tmp.js', 'export function f() { return 1; const x = 2; return x; }\n');
    assert.equal(unreach.ok, false);
    assert.match(unreach.output, /no-unreachable/);
  });

  it('accepts clean JS and Vue 3 SFC snippets', () => {
    const cleanJs = lintSnippet('src/clean.js', 'export const add = (a, b) => a + b;\n');
    assert.equal(cleanJs.ok, true, cleanJs.output);

    const cleanVue = lintSnippet(
      'src/Clean.vue',
      '<script setup>\nconst msg = "ok";\n</script>\n<template><div>{{ msg }}</div></template>\n'
    );
    assert.equal(cleanVue.ok, true, cleanVue.output);
  });
});

describe('Isolated CI workflow static check', () => {
  it('accepts repo .github/workflows/aps-ci.yml', () => {
    const raw = fs.readFileSync(path.join(ROOT, '.github/workflows/aps-ci.yml'), 'utf8');
    const res = validateWorkflowContent(raw);
    assert.equal(res.ok, true, res.errors.join('; '));
  });

  it('rejects write permissions, auto-merge, and deploy', () => {
    const bad = 'name: X\non: [push]\npermissions:\n  contents: write\njobs:\n  j:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo deploy auto-merge\n';
    const res = validateWorkflowContent(bad);
    assert.equal(res.ok, false);
    assert.ok(res.errors.length >= 3);
  });
});

describe('Live baseline scan (post-Batch-A-0, read-only against src/)', () => {
  it('enforces zero regressions on Batch A-0 fixed rules', () => {
    const scan = scanRepo(ROOT);
    assert.ok(scan.scannedFiles > 50);
    const counts = new Map();
    for (const f of scan.findings) {
      counts.set(f.ruleId, (counts.get(f.ruleId) || 0) + 1);
    }
    for (const fixedId of [
      'APS-BRAND-001',
      'APS-CONST-001',
      'APS-CONST-002',
      'APS-IMPORT-001',
      'APS-REQ-001',
      'APS-REQ-002',
    ]) {
      assert.equal(counts.get(fixedId) || 0, 0, `Expected 0 hits for fixed rule ${fixedId}`);
    }
  });

  it('continues detecting remaining unfixed legacy defects within current baseline caps', () => {
    const scan = scanRepo(ROOT);
    const counts = new Map();
    for (const f of scan.findings) {
      counts.set(f.ruleId, (counts.get(f.ruleId) || 0) + 1);
    }
    const legacyBaselineCaps = {
      'APS-BRAND-002': 5,
      'APS-LABEL-001': 1,
      'APS-LABEL-002': 1,
      'APS-LABEL-003': 1,
      'APS-LOG-001': 1,
      'APS-EP-001': 2,
      'APS-VUE2-001': 9,
    };
    for (const [ruleId, cap] of Object.entries(legacyBaselineCaps)) {
      const actual = counts.get(ruleId) || 0;
      assert.ok(actual > 0, `Expected live scan to still detect legacy rule ${ruleId}`);
      assert.ok(actual <= cap, `Expected ${ruleId} hits (${actual}) <= baseline cap (${cap})`);
    }
  });
});
