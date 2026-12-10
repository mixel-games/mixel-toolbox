#!/usr/bin/env node
/**
 * @mixel/live2d-rig-cli — Universal Live2D Rig Validator, Agent QA Refiner & .mixel2d.zip Packager
 *
 * Usage:
 *   node cli.mjs validate <rig.model.json>
 *   node cli.mjs inspect <rig.model.json> [--json]
 *   node cli.mjs fix <rig.model.json> [--out <patched.json>] [--add-ears]
 *   node cli.mjs pack <modelDir> <out.mixel2d.zip>
 */

import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const [, , cmd, arg1, ...rest] = process.argv;

function readJson(filePath) {
  if (!fs.existsSync(filePath)) {
    console.error(`Manifest not found: ${filePath}`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function validateManifest(manifestPath) {
  const raw = readJson(manifestPath);
  const errors = [];
  if (!raw.name) errors.push('Missing `name`');
  if (!Number.isFinite(raw.width) || !Number.isFinite(raw.height)) {
    errors.push('Missing numeric `width` / `height`');
  }
  if (!raw.landmarks?.headPivot || !raw.landmarks?.leftEye || !raw.landmarks?.rightEye) {
    errors.push('Missing required `landmarks` (headPivot, leftEye, rightEye)');
  }
  if (!Array.isArray(raw.parts) || raw.parts.length === 0) {
    errors.push('`parts` must be a non-empty array');
  } else {
    const baseDir = path.dirname(manifestPath);
    for (const p of raw.parts) {
      if (!p.id || !p.role) errors.push(`Part missing id/role: ${JSON.stringify(p)}`);
      const rel = p.file || p.imageUrl;
      if (rel && !rel.startsWith('data:') && !rel.startsWith('http')) {
        const resolved = path.resolve(baseDir, rel);
        if (!fs.existsSync(resolved)) {
          errors.push(`Missing part file for "${p.id}": ${rel}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error('Validation failed:\n- ' + errors.join('\n- '));
    process.exit(1);
  }
  console.log(`OK: ${raw.name} (${raw.parts.length} parts, ${raw.width}x${raw.height})`);
}

async function runInspect(manifestPath, asJson) {
  const { inspectLive2DRig } = await import('./rigRefiner.ts');
  const raw = readJson(manifestPath);
  const report = inspectLive2DRig(raw);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  console.log(`${report.name} — QA Score ${report.score}/100 (${report.layerCount} layers, ${report.canvas.width}x${report.canvas.height})`);
  if (report.issues.length === 0) {
    console.log('No issues detected.');
  } else {
    for (const iss of report.issues) {
      console.log(`  [${iss.severity.toUpperCase()}] ${iss.code}${iss.partId ? ` (${iss.partId})` : ''}: ${iss.message}`);
    }
  }
}

async function runFix(manifestPath, outPath, addEars) {
  const { patchLive2DRig } = await import('./rigRefiner.ts');
  const raw = readJson(manifestPath);
  const res = patchLive2DRig(raw, { autoRepair: true, addSoftCheeks: true, addSoftEars: addEars });
  const target = outPath ? path.resolve(outPath) : manifestPath;
  fs.writeFileSync(target, JSON.stringify(res.patched, null, 2));
  console.log(
    JSON.stringify(
      {
        written: target,
        beforeScore: res.beforeScore,
        afterScore: res.afterScore,
        changes: res.diff.length,
        diff: res.diff,
      },
      null,
      2
    )
  );
}

async function packDirectory(modelDir, outZip) {
  const manifestPath = path.join(modelDir, 'rig.model.json');
  validateManifest(manifestPath);

  const zip = new JSZip();
  const walk = (dir, prefix = '') => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(full, rel);
      else zip.file(rel, fs.readFileSync(full));
    }
  };
  walk(modelDir);

  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  fs.mkdirSync(path.dirname(path.resolve(outZip)), { recursive: true });
  fs.writeFileSync(outZip, buf);
  console.log(`Packed ${outZip} (${(buf.length / 1024).toFixed(1)} KB)`);
}

if (cmd === 'validate' && arg1) {
  validateManifest(path.resolve(arg1));
} else if (cmd === 'inspect' && arg1) {
  await runInspect(path.resolve(arg1), rest.includes('--json'));
} else if (cmd === 'fix' && arg1) {
  const outIdx = rest.indexOf('--out');
  const outPath = outIdx >= 0 ? rest[outIdx + 1] : undefined;
  await runFix(path.resolve(arg1), outPath, rest.includes('--add-ears'));
} else if (cmd === 'pack' && arg1 && rest[0]) {
  await packDirectory(path.resolve(arg1), path.resolve(rest[0]));
} else {
  console.log(
    'Usage:\n' +
      '  mixel-rig validate <rig.model.json>\n' +
      '  mixel-rig inspect <rig.model.json> [--json]\n' +
      '  mixel-rig fix <rig.model.json> [--out <patched.json>] [--add-ears]\n' +
      '  mixel-rig pack <modelDir> <out.mixel2d.zip>'
  );
}
