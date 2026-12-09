# 04 · Validation CLI, Stage Recording & Mixel H5 Publishing

## CLI Validation & Packing
```bash
node packages/live2d-rig-cli/src/cli.mjs validate apps/live2d-studio/public/models/mixel-chan/rig.model.json
node packages/live2d-rig-cli/src/cli.mjs pack apps/live2d-studio/public/models/mixel-chan ./out/mixel-chan.mixel2d.zip
```

## 1080p Tight-Silhouette Recording
- `StageVideoRecorder` scans the live WebGL2 backbuffer to compute a tight character framing (auto-detecting flat-cut bust portraits so the bottom edge sits flush), records at 1080p 6Mbps (H.264 MP4 preferred, VP9 WebM fallback), and pauses passive cursor hover tracking during recording so clicking Stop never jerks the character's gaze.

## Mixel C-08 & Static Security Checklist
- BYOK API keys default to `sessionStorage` and are never written to logs, exported ZIPs, or Mixel H5 starter templates.
- Custom relay URLs in the Cloudflare Worker enforce HTTPS-only + SSRF private/metadata IP blocklists, and server fallback keys are never sent to untrusted custom hosts.
- Exported Mixel H5 starter ZIPs contain zero external CDNs and avoid flagged browser APIs so they pass `mixel check` cleanly.
