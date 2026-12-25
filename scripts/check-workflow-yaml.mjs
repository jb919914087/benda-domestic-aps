import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/**
 * Validates .github/workflows/aps-ci.yml using PyYAML if available,
 * falling back to js-yaml (installed transitively by ESLint) or strict structural checks.
 */
export function validateWorkflowContent(raw) {
  const errors = [];
  const lines = raw.split(/\r?\n/);

  // Reject tabs for indentation (invalid YAML)
  for (let i = 0; i < lines.length; i++) {
    if (/^\t+/.test(lines[i])) {
      errors.push(`Line ${i + 1}: tab indentation is invalid in YAML.`);
    }
  }

  if (!/^name:\s*.+/m.test(raw)) errors.push('Missing top-level `name:` key.');
  if (!/^on:/m.test(raw)) errors.push('Missing top-level `on:` trigger block.');
  if (!/^permissions:\s*\r?\n\s+contents:\s*read\b/m.test(raw)) {
    errors.push('Workflow must declare read-only `permissions: contents: read`.');
  }
  if (!/^jobs:/m.test(raw)) errors.push('Missing top-level `jobs:` block.');

  // Security guard: forbid auto-merge, write permissions, or deploy steps
  if (/\bcontents:\s*write\b/i.test(raw)) errors.push('Forbidden `contents: write` permission.');
  if (/auto-?merge/i.test(raw.replace(/#.*$/gm, ''))) errors.push('Forbidden auto-merge directive in workflow.');
  if (/\bdeploy\b/i.test(raw.replace(/#.*$/gm, ''))) errors.push('Forbidden deploy action in isolated CI workflow.');
  if (!/Ruleset|Branch Protection/i.test(raw)) {
    errors.push('Workflow must document that remote Ruleset / Branch Protection requires owner approval.');
  }

  // Parse with Python PyYAML or js-yaml for full syntax validation; fail closed if neither succeeds
  let parserUsed = null;
  let yamlErrorFound = false;
  try {
    execFileSync(
      'python',
      ['-c', 'import sys, yaml; data = yaml.safe_load(sys.stdin.read()); assert isinstance(data, dict) and "jobs" in data'],
      { input: raw, stdio: ['pipe', 'pipe', 'pipe'] }
    );
    parserUsed = 'python-pyyaml';
  } catch (pyErr) {
    const pyStderr = pyErr.stderr?.toString() || '';
    if (pyErr.code !== 'ENOENT' && /YAMLError|ScannerError|ParserError/.test(pyStderr)) {
      errors.push(`YAML parse error (python-pyyaml): ${pyStderr.trim()}`);
      yamlErrorFound = true;
    } else {
      // Fall back to js-yaml if resolvable
      try {
        execFileSync(
          process.execPath,
          [
            '--input-type=module',
            '-e',
            "import yaml from 'js-yaml'; import fs from 'node:fs'; const d = yaml.load(fs.readFileSync(0,'utf8')); if(!d || typeof d!=='object' || !d.jobs) throw new Error('missing jobs');",
          ],
          { input: raw, stdio: ['pipe', 'pipe', 'pipe'] }
        );
        parserUsed = 'js-yaml';
      } catch (jsErr) {
        const jsStderr = jsErr.stderr?.toString() || '';
        if (/YAMLException|missing jobs/.test(jsStderr)) {
          errors.push(`YAML parse error (js-yaml): ${jsStderr.trim()}`);
          yamlErrorFound = true;
        }
      }
    }
  }

  if (!parserUsed && !yamlErrorFound) {
    errors.push('No YAML parser available (neither python-pyyaml nor js-yaml succeeded); refusing silent structural-only pass.');
    parserUsed = 'none';
  }

  return { ok: errors.length === 0, parserUsed: parserUsed || 'error', errors };
}

function main() {
  const wfPath = path.resolve(process.cwd(), '.github/workflows/aps-ci.yml');
  if (!fs.existsSync(wfPath)) {
    console.error(`FAIL: Missing workflow file ${wfPath}`);
    process.exit(1);
  }
  const raw = fs.readFileSync(wfPath, 'utf8');
  const res = validateWorkflowContent(raw);
  if (!res.ok) {
    console.error(`FAIL: Workflow validation failed (${res.parserUsed}):`);
    for (const e of res.errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`PASS: .github/workflows/aps-ci.yml valid (parser=${res.parserUsed}).`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) main();
