import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Rule provenance mapping aligned with:
 * D:\Work\Orca-Projects\Projects\portfolio\rules-registry.json
 */
export const RULE_SPECS = [
  {
    id: 'APS-BRAND-001',
    registryIds: ['R-GLB-004'],
    severity: 'P1',
    description: 'utils/brand.js filters brand "1"/"2"/"3" without filtering brand "4" (发动机).',
    scope: 'src/utils/brand.js',
  },
  {
    id: 'APS-BRAND-002',
    registryIds: ['R-GLB-004'],
    severity: 'P1',
    description: 'brand || undefined swallows numeric brand 0 ("不限制").',
    scope: 'src/**/*.{js,vue}',
  },
  {
    id: 'APS-CONST-001',
    registryIds: ['R-GLB-004'],
    severity: 'P1',
    description: 'debugger statement left in production source.',
    scope: 'src/**/*.{js,vue}',
  },
  {
    id: 'APS-CONST-002',
    registryIds: ['R-GLB-004'],
    severity: 'P1',
    description: 'hasPermission uses substring matching (indexOf > -1) instead of exact permission matching.',
    scope: 'src/api/Constants.js',
  },
  {
    id: 'APS-IMPORT-001',
    registryIds: ['R-GLB-004'],
    severity: 'P1',
    description: 'Lowercase import "@/views/part/..." breaks on case-sensitive Linux CI (real dir: src/views/Part/).',
    scope: 'src/**/*.{js,vue}',
  },
  {
    id: 'APS-LABEL-001',
    registryIds: ['R-APS-001', 'R-GLB-004'],
    severity: 'P0',
    description: 'PartLabel.vue handleClose() does not clear selection/source lists, risking cross-order misprint.',
    scope: 'src/components/Label/PartLabel.vue',
  },
  {
    id: 'APS-LABEL-002',
    registryIds: ['R-APS-001', 'R-GLB-004'],
    severity: 'P0',
    description: 'PartLabel.vue calls printPartLabel(...) without await or has early return bypassing receipt handling.',
    scope: 'src/components/Label/PartLabel.vue',
  },
  {
    id: 'APS-LABEL-003',
    registryIds: ['R-APS-001', 'R-GLB-004'],
    severity: 'P1',
    description: 'PartLabel.vue getList() pushes rows to multipleSelection without clearing first.',
    scope: 'src/components/Label/PartLabel.vue',
  },
  {
    id: 'APS-LOG-001',
    registryIds: ['R-GLB-004'],
    severity: 'P1',
    description: 'Unguarded .mcSeriesModel.id access without optional chaining risks TypeError crash.',
    scope: 'src/**/*.vue',
  },
  {
    id: 'APS-EP-001',
    registryIds: ['R-GLB-004'],
    severity: 'P1',
    description: '<el-radio :value=...> is Element Plus 2.6+ API; package.json declares element-plus@^2.2.0 (use :label).',
    scope: 'src/**/*.vue',
  },
  {
    id: 'APS-VUE2-001',
    registryIds: ['R-GLB-004'],
    severity: 'P2',
    description: 'Legacy Vue 2 attribute slot="trigger" should migrate to <template #trigger>.',
    scope: 'src/**/*.vue',
  },
  {
    id: 'APS-REQ-001',
    registryIds: ['R-GLB-004'],
    severity: 'P0',
    description: 'request.js uses singleton `let loading = null`, causing concurrent loading overwrite/leak.',
    scope: 'src/api/request.js',
  },
  {
    id: 'APS-REQ-002',
    registryIds: ['R-GLB-004'],
    severity: 'P0',
    description: 'request.js 401 redirect checks `!getUrlParam("token")` instead of DMS host state (store.indms).',
    scope: 'src/api/request.js',
  },
];

/**
 * Explicitly unverified backend / host contracts.
 * NEVER fabricate mock contract assertions for these until confirmed with backend/DMS owners.
 */
export const UNVERIFIED_CONTRACTS = [
  {
    id: 'GAP-PRINT-RECEIPT',
    status: 'UNKNOWN_CONTRACT',
    ref: 'Q2 / PartLabel.vue:61,73,86-93',
    summary: 'Real response schema of POST /partLabel/print (success, successCount, message, idempotency / retry).',
  },
  {
    id: 'GAP-MO-STATUS-ENUM',
    status: 'UNKNOWN_CONTRACT',
    ref: 'LEGACY_DIFF_EVALUATION_REPORT / Mo/Mo.vue',
    summary: 'Authoritative backend mo.status enum dictionary (blocks merging archived orderStatusRef fix).',
  },
  {
    id: 'GAP-DMS-HOST-AUTH',
    status: 'UNKNOWN_CONTRACT',
    ref: 'Q7 / request.js:55 / Constants.js',
    summary: 'DMS iframe 401/403 host contract, role permission matrix (/partDault, /partSupplier, PartLog, PartRelation.vue:165).',
  },
  {
    id: 'GAP-BRAND-ZERO-AND-CATEGORY-EXT',
    status: 'UNKNOWN_CONTRACT',
    ref: 'Q1 / brand.js / pageQueryPartCategory / importePartCategory',
    summary: 'Whether brand=1 returns brand=0 records, diagram hotspot count field, and row-level import error details.',
  },
  {
    id: 'GAP-DIAGRAM-NUM-AND-SUPPLIER-STATUS',
    status: 'UNKNOWN_CONTRACT',
    ref: 'Q2 / Diagram.vue / PartDault / PartSupplier / PartParts',
    summary: 'Whether diagram num forbids 0 / leading zero matching, 0/1 vs boolean status contract, and self-referencing assembly rule.',
  },
];

function normalizePath(p) {
  return p.replace(/\\/g, '/');
}

function lineNumberAt(content, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (content.charCodeAt(i) === 10) line++;
  }
  return line;
}

function extractFunctionBody(content, funcName) {
  const re = new RegExp(`(?:const|let|var)\\s+${funcName}\\s*=\\s*(?:async\\s*)?\\([^)]*\\)\\s*=>\\s*\\{`);
  const match = re.exec(content);
  if (!match) return null;
  const start = match.index + match[0].length - 1;
  let depth = 0;
  for (let i = start; i < content.length; i++) {
    if (content[i] === '{') depth++;
    else if (content[i] === '}') {
      depth--;
      if (depth === 0) {
        return {
          body: content.slice(start, i + 1),
          line: lineNumberAt(content, match.index),
        };
      }
    }
  }
  return null;
}

export function scanSourceContent(relPath, content) {
  const file = normalizePath(relPath);
  const findings = [];
  const push = (ruleId, line, message) => {
    const spec = RULE_SPECS.find((r) => r.id === ruleId);
    findings.push({
      ruleId,
      registryIds: spec ? spec.registryIds : [],
      severity: spec ? spec.severity : 'P2',
      file,
      line,
      message,
    });
  };

  // APS-BRAND-001: brand.js missing brand === "4" filter
  if (file.endsWith('utils/brand.js')) {
    const hasFilter123 =
      /brand\s*===\s*["']1["']/.test(content) &&
      /brand\s*===\s*["']2["']/.test(content) &&
      /brand\s*===\s*["']3["']/.test(content);
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (/else\s+if\s*\(\s*brand\s*===\s*["']3["']\s*\)/.test(lines[i])) {
        const nearby = lines.slice(i, i + 6).join('\n');
        if (hasFilter123 && !/brand\s*===\s*["']4["']/.test(nearby)) {
          push('APS-BRAND-001', i + 1, 'Brand filter handles "1"/"2"/"3" but misses "4" (发动机).');
        }
      }
    }
  }

  // APS-BRAND-002: brand || undefined swallows 0
  {
    const re = /\bbrand\s*\|\|\s*undefined\b/g;
    let m;
    while ((m = re.exec(content)) !== null) {
      push('APS-BRAND-002', lineNumberAt(content, m.index), 'Use nullish check instead of `brand || undefined` to avoid swallowing 0.');
    }
  }

  // APS-CONST-001: debugger statement (skip comments/strings conservatively via line check)
  {
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue;
      if (/^\s*debugger\b\s*;?\s*(?:\/\/.*)?$/.test(lines[i])) {
        push('APS-CONST-001', i + 1, 'Remove `debugger` statement from production source.');
      }
    }
  }

  // APS-CONST-002: substring permission check in Constants.js
  if (file.endsWith('api/Constants.js')) {
    const fn = extractFunctionBody(content, 'hasPermission');
    if (fn && /\.indexOf\s*\(\s*p\s*\)\s*>\s*-1/.test(fn.body)) {
      push('APS-CONST-002', fn.line, 'hasPermission uses substring `indexOf(p) > -1`; prefer exact match.');
    }
  }

  // APS-IMPORT-001: lowercase @/views/part/ import
  {
    const re = /from\s+["']@\/views\/part\/[^"']+["']/g;
    let m;
    while ((m = re.exec(content)) !== null) {
      push('APS-IMPORT-001', lineNumberAt(content, m.index), `Case-sensitive import mismatch: ${m[0]} (directory is Part/).`);
    }
  }

  // PartLabel.vue rules (R-APS-001)
  if (file.endsWith('components/Label/PartLabel.vue')) {
    const closeFn = extractFunctionBody(content, 'handleClose');
    if (closeFn) {
      const requiredClears = ['multipleSelection', 'poIdList', 'partIdList', 'partLabelList', 'searchForm'];
      const missing = requiredClears.filter((name) => !closeFn.body.includes(name));
      if (missing.length > 0) {
        push('APS-LABEL-001', closeFn.line, `handleClose() does not clear: ${missing.join(', ')}.`);
      }
    }

    const printFn = extractFunctionBody(content, 'print');
    if (printFn) {
      const hasUnawaited = /(^|[^\w$])(?<!await\s)printPartLabel\s*\(/m.test(printFn.body);
      const hasEarlyReturn = /\breturn\s*\/\//.test(printFn.body) || /handleClose\(\)\s*\r?\n\s*return\b/.test(printFn.body);
      if (hasUnawaited || hasEarlyReturn) {
        push('APS-LABEL-002', printFn.line, 'print() fires printPartLabel without await or returns early before receipt handling.');
      }
    }

    const getListFn = extractFunctionBody(content, 'getList');
    if (getListFn) {
      const pushesSelection = /multipleSelection\.value\.push\s*\(/.test(getListFn.body);
      const clearsSelection = /multipleSelection\.value\s*=\s*\[\s*\]/.test(getListFn.body);
      if (pushesSelection && !clearsSelection) {
        push('APS-LABEL-003', getListFn.line, 'getList() pushes to multipleSelection without resetting it to [] first.');
      }
    }
  }

  // APS-LOG-001: unguarded .mcSeriesModel.id
  if (file.endsWith('.vue')) {
    const re = /\.mcSeriesModel\.id\b/g;
    let m;
    while ((m = re.exec(content)) !== null) {
      push('APS-LOG-001', lineNumberAt(content, m.index), 'Unguarded `.mcSeriesModel.id`; use optional chaining (`?.mcSeriesModel?.id`).');
    }
  }

  // APS-EP-001: <el-radio :value=...>
  if (file.endsWith('.vue')) {
    const re = /<el-radio\b[^>]*\s:value=/g;
    let m;
    while ((m = re.exec(content)) !== null) {
      push('APS-EP-001', lineNumberAt(content, m.index), '`<el-radio :value=...>` is incompatible with declared element-plus@^2.2.0 (use `:label`).');
    }
  }

  // APS-VUE2-001: slot="trigger"
  if (file.endsWith('.vue')) {
    const re = /\bslot="trigger"/g;
    let m;
    while ((m = re.exec(content)) !== null) {
      push('APS-VUE2-001', lineNumberAt(content, m.index), 'Legacy Vue 2 `slot="trigger"`; migrate to `<template #trigger>`.');
    }
  }

  // request.js rules
  if (file.endsWith('api/request.js')) {
    const hasRefCountLoading = /\bloadingCount\b/.test(content) && /\bnew\s+WeakSet\s*\(/.test(content);
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (!hasRefCountLoading && /\blet\s+loading\s*=\s*null\b/.test(lines[i])) {
        push('APS-REQ-001', i + 1, 'Singleton `let loading = null` risks concurrent loading overwrite/leak.');
      }
      if (/if\s*\(\s*!\s*getUrlParam\s*\(\s*["']token["']\s*\)\s*\)/.test(lines[i])) {
        push('APS-REQ-002', i + 1, '401 redirect checks `!getUrlParam("token")` instead of DMS host state (store.indms).');
      }
    }
  }

  return findings;
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (/\.(js|mjs|vue)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

export function scanRepo(rootDir = process.cwd()) {
  const srcDir = path.join(rootDir, 'src');
  const files = walkFiles(srcDir);
  const findings = [];
  for (const full of files) {
    const rel = path.relative(rootDir, full);
    const content = fs.readFileSync(full, 'utf8');
    findings.push(...scanSourceContent(rel, content));
  }
  return {
    scannedFiles: files.length,
    findings,
    unverifiedContracts: UNVERIFIED_CONTRACTS,
  };
}

function main() {
  const args = process.argv.slice(2);
  const strict = args.includes('--strict');
  const asJson = args.includes('--json');
  const result = scanRepo(process.cwd());

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
    if (strict && result.findings.length > 0) process.exit(1);
    return;
  }

  const byRule = new Map();
  for (const f of result.findings) {
    byRule.set(f.ruleId, (byRule.get(f.ruleId) || 0) + 1);
  }

  console.log(`APS Rule Scan: scanned ${result.scannedFiles} files under src/`);
  console.log(`Rules registered: ${RULE_SPECS.length} | Findings in current tree: ${result.findings.length}`);
  console.log('\n--- Rule Summary ---');
  for (const spec of RULE_SPECS) {
    const count = byRule.get(spec.id) || 0;
    console.log(`  [${spec.severity}] ${spec.id} (${spec.registryIds.join(',')}): ${count} hit(s)`);
  }

  if (result.findings.length > 0) {
    console.log('\n--- Exact Locations (read-only report) ---');
    for (const f of result.findings) {
      console.log(`  ${f.file}:${f.line} [${f.ruleId}/${f.severity}] ${f.message}`);
    }
  }

  console.log('\n--- Unverified Contracts (UNKNOWN_CONTRACT / GAP) ---');
  for (const gap of result.unverifiedContracts) {
    console.log(`  [${gap.status}] ${gap.id} (${gap.ref}): ${gap.summary}`);
  }

  if (strict && result.findings.length > 0) {
    console.error(`\nFAIL (--strict): ${result.findings.length} finding(s) detected.`);
    process.exit(1);
  }
  console.log('\nPASS (scan completed; legacy defects reported without mutating src/).');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) main();
