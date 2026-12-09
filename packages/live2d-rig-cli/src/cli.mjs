#!/usr/bin/env node
/**
 * @mixel/live2d-rig-cli — Universal Live2D Rig Validator & .mixel2d.zip Packager
 *
 * Usage:
 *   node cli.mjs validate <rig.model.json>
 *   node cli.mjs pack <modelDir> <out.mixel2d.zip>
 */

import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const [, , cmd, arg1, arg2] = process.argv;

function validateManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) {
    console.error(`Manifest not found: ${manifestPath}`);
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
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
} else if (cmd === 'pack' && arg1 && arg2) {
  await packDirectory(path.resolve(arg1), path.resolve(arg2));
} else {
  console.log('Usage:\n  mixel-rig validate <rig.model.json>\n  mixel-rig pack <modelDir> <out.mixel2d.zip>');
}
