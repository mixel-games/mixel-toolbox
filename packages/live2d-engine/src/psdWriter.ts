/**
 * Zero-Dependency Adobe Photoshop / Live2D Cubism Layered PSD Writer (Mixel P4)
 *
 * Writes strict Adobe PSD v1 (8-bit RGB + Straight Alpha, PackBits RLE compressed)
 * with Live2D-ready folder groups (`8BIM lsct`), UTF-16BE Unicode layer names (`8BIM luni`),
 * exact tight sub-rect pixel coordinates, and a full RGBA merged composite thumbnail.
 *
 * Compatible with Live2D Cubism Editor, Adobe Photoshop, Clip Studio Paint, Photopea & GIMP.
 */

import type { PartRole } from './types';

export interface PsdRasterLayerInput {
  name: string;
  /** Group folder name (bottom-to-top grouping in Live2D / Photoshop) */
  group?: string;
  left: number;
  top: number;
  width: number;
  height: number;
  /** Straight RGBA pixel buffer (length = width * height * 4) */
  rgba: Uint8ClampedArray | Uint8Array;
  opacity?: number; // 0..1
  visible?: boolean;
}

export interface PsdDocumentInput {
  width: number;
  height: number;
  /** Layers in bottom-to-top drawing order (lowest zIndex first) */
  layers: PsdRasterLayerInput[];
  /** Optional pre-composited full-canvas straight RGBA buffer (width * height * 4) */
  compositeRgba?: Uint8ClampedArray | Uint8Array;
}

interface InternalPsdRecord {
  kind: 'raster' | 'folder_open' | 'folder_close';
  name: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  opacityByte: number;
  visible: boolean;
  /** Encoded channels in order [-1 (A), 0 (R), 1 (G), 2 (B)] */
  channels: Array<{ id: number; data: Uint8Array }>;
}

/** Map a Mixel PartRole to a clean Live2D Cubism-style PSD folder group. */
export function resolveLive2DPsdGroup(role: PartRole): string {
  if (
    role === 'back_hair' ||
    role === 'back_hair_mid' ||
    role === 'back_hair_low' ||
    role === 'twin_tail_l' ||
    role === 'twin_tail_l_low' ||
    role === 'twin_tail_r' ||
    role === 'twin_tail_r_low' ||
    role === 'wing_back'
  ) {
    return '01_BackHair';
  }
  if (
    role === 'body' ||
    role === 'neck' ||
    role === 'neck_shadow' ||
    role === 'arm_l' ||
    role === 'arm_r' ||
    role === 'socks' ||
    role === 'shoes' ||
    role === 'dress' ||
    role === 'coat' ||
    role === 'necklace' ||
    role === 'skirt_front' ||
    role === 'skirt_back' ||
    role === 'ribbon'
  ) {
    return '02_Body_Outfit';
  }
  if (role === 'head_base' || role === 'ear_l' || role === 'ear_r' || role === 'cheek_blush' || role === 'nose') {
    return '03_Face_Base';
  }
  if (role.startsWith('mouth')) {
    return '04_Mouth';
  }
  if (role.startsWith('eye_')) {
    return '05_Eyes';
  }
  if (role === 'eyebrows' || role === 'brow_l' || role === 'brow_r') {
    return '06_Brows';
  }
  return '07_FrontHair_Props';
}

/**
 * Adobe PackBits RLE encoder for one scanline.
 * Guarantees worst-case output <= len + ceil(len / 128) + 2 and exact lossless round-trip.
 */
export function packBitsEncodeRow(row: Uint8Array): Uint8Array {
  const n = row.length;
  if (n === 0) return new Uint8Array(0);

  const out: number[] = [];
  let i = 0;

  while (i < n) {
    // Check for a run of >= 3 identical bytes
    let runLen = 1;
    while (i + runLen < n && runLen < 128 && row[i + runLen] === row[i]) {
      runLen++;
    }
    if (runLen >= 3) {
      out.push((257 - runLen) & 0xff);
      out.push(row[i]);
      i += runLen;
      continue;
    }

    // Collect literal bytes until next run of >= 3 or 128 bytes
    const litStart = i;
    i++;
    while (i < n && i - litStart < 128) {
      if (i + 2 < n && row[i] === row[i + 1] && row[i] === row[i + 2]) {
        break;
      }
      i++;
    }
    const litLen = i - litStart;
    out.push((litLen - 1) & 0xff);
    for (let k = litStart; k < i; k++) {
      out.push(row[k]);
    }
  }

  return Uint8Array.from(out);
}

/** PackBits RLE decoder (used for automated round-trip verification & tests). */
export function packBitsDecodeRow(encoded: Uint8Array, expectedLen: number): Uint8Array {
  const out = new Uint8Array(expectedLen);
  let i = 0;
  let o = 0;
  while (i < encoded.length && o < expectedLen) {
    const header = encoded[i++];
    if (header === 128) continue; // no-op
    if (header < 128) {
      const count = header + 1;
      for (let k = 0; k < count && i < encoded.length && o < expectedLen; k++) {
        out[o++] = encoded[i++];
      }
    } else {
      const count = 257 - header;
      const val = encoded[i++] ?? 0;
      for (let k = 0; k < count && o < expectedLen; k++) {
        out[o++] = val;
      }
    }
  }
  return out;
}

class BinaryWriter {
  private chunks: Uint8Array[] = [];
  public byteLength = 0;

  public u8(v: number): void {
    const b = new Uint8Array(1);
    b[0] = v & 0xff;
    this.bytes(b);
  }

  public u16(v: number): void {
    const b = new Uint8Array(2);
    const dv = new DataView(b.buffer);
    dv.setUint16(0, v & 0xffff, false);
    this.bytes(b);
  }

  public i16(v: number): void {
    const b = new Uint8Array(2);
    const dv = new DataView(b.buffer);
    dv.setInt16(0, v, false);
    this.bytes(b);
  }

  public u32(v: number): void {
    const b = new Uint8Array(4);
    const dv = new DataView(b.buffer);
    dv.setUint32(0, v >>> 0, false);
    this.bytes(b);
  }

  public i32(v: number): void {
    const b = new Uint8Array(4);
    const dv = new DataView(b.buffer);
    dv.setInt32(0, v | 0, false);
    this.bytes(b);
  }

  public ascii(str: string): void {
    const b = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      b[i] = str.charCodeAt(i) & 0x7f;
    }
    this.bytes(b);
  }

  public bytes(b: Uint8Array): void {
    if (b.length === 0) return;
    this.chunks.push(b);
    this.byteLength += b.length;
  }

  public padTo(multiple: number): void {
    const rem = this.byteLength % multiple;
    if (rem === 0) return;
    this.bytes(new Uint8Array(multiple - rem));
  }

  public finish(): Uint8Array {
    const out = new Uint8Array(this.byteLength);
    let offset = 0;
    for (const c of this.chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  }
}

function encodeRleChannel(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  channelOffset: number
): Uint8Array {
  if (width <= 0 || height <= 0) {
    const empty = new Uint8Array(2);
    // compression = 0 (raw, 0 bytes)
    empty[0] = 0;
    empty[1] = 0;
    return empty;
  }

  const rowBuf = new Uint8Array(width);
  const encodedRows: Uint8Array[] = new Array(height);
  let totalPayload = 0;

  for (let y = 0; y < height; y++) {
    const rowBase = y * width * 4 + channelOffset;
    for (let x = 0; x < width; x++) {
      rowBuf[x] = rgba[rowBase + x * 4];
    }
    const enc = packBitsEncodeRow(rowBuf);
    encodedRows[y] = enc;
    totalPayload += enc.length;
  }

  const out = new Uint8Array(2 + height * 2 + totalPayload);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, 1, false); // PackBits RLE
  for (let y = 0; y < height; y++) {
    dv.setUint16(2 + y * 2, encodedRows[y].length, false);
  }
  let off = 2 + height * 2;
  for (let y = 0; y < height; y++) {
    out.set(encodedRows[y], off);
    off += encodedRows[y].length;
  }
  return out;
}

function encodeEmptyDividerChannels(): Array<{ id: number; data: Uint8Array }> {
  const zero = new Uint8Array([0, 0]);
  return [
    { id: -1, data: zero },
    { id: 0, data: zero },
    { id: 1, data: zero },
    { id: 2, data: zero },
  ];
}

function makePascalNamePadded4(name: string): Uint8Array {
  const asciiChars: number[] = [];
  for (let i = 0; i < name.length && asciiChars.length < 255; i++) {
    const code = name.charCodeAt(i);
    asciiChars.push(code >= 32 && code <= 126 ? code : 0x5f); // '_' for non-ASCII fallback
  }
  const len = asciiChars.length;
  const rawLen = 1 + len;
  const paddedLen = Math.ceil(rawLen / 4) * 4;
  const out = new Uint8Array(paddedLen);
  out[0] = len;
  for (let i = 0; i < len; i++) out[1 + i] = asciiChars[i];
  return out;
}

function makeLuniBlock(name: string): Uint8Array {
  const w = new BinaryWriter();
  const payload = new BinaryWriter();
  payload.u32(name.length);
  for (let i = 0; i < name.length; i++) {
    payload.u16(name.charCodeAt(i));
  }
  payload.padTo(4);
  const bytes = payload.finish();
  w.ascii('8BIM');
  w.ascii('luni');
  w.u32(bytes.length);
  w.bytes(bytes);
  return w.finish();
}

function makeLsctBlock(dividerType: 1 | 3): Uint8Array {
  const w = new BinaryWriter();
  w.ascii('8BIM');
  w.ascii('lsct');
  if (dividerType === 1) {
    // Open folder with pass-through blend signature
    w.u32(12);
    w.u32(1);
    w.ascii('8BIM');
    w.ascii('pass');
  } else {
    // Bounding section divider (marks bottom of group)
    w.u32(4);
    w.u32(3);
  }
  return w.finish();
}

function buildCompositeIfMissing(doc: PsdDocumentInput): Uint8Array {
  if (doc.compositeRgba && doc.compositeRgba.length === doc.width * doc.height * 4) {
    return doc.compositeRgba instanceof Uint8Array
      ? doc.compositeRgba
      : new Uint8Array(doc.compositeRgba);
  }
  const W = doc.width;
  const H = doc.height;
  const out = new Uint8Array(W * H * 4);

  for (const layer of doc.layers) {
    if (layer.visible === false) continue;
    const op = Math.max(0, Math.min(1, layer.opacity ?? 1));
    if (op <= 0.004) continue;
    for (let ly = 0; ly < layer.height; ly++) {
      const cy = layer.top + ly;
      if (cy < 0 || cy >= H) continue;
      for (let lx = 0; lx < layer.width; lx++) {
        const cx = layer.left + lx;
        if (cx < 0 || cx >= W) continue;
        const sOff = (ly * layer.width + lx) * 4;
        const sa = (layer.rgba[sOff + 3] / 255) * op;
        if (sa <= 0.002) continue;
        const dOff = (cy * W + cx) * 4;
        const da = out[dOff + 3] / 255;
        const outA = sa + da * (1 - sa);
        if (outA <= 0.001) continue;
        out[dOff] = Math.round((layer.rgba[sOff] * sa + out[dOff] * da * (1 - sa)) / outA);
        out[dOff + 1] = Math.round((layer.rgba[sOff + 1] * sa + out[dOff + 1] * da * (1 - sa)) / outA);
        out[dOff + 2] = Math.round((layer.rgba[sOff + 2] * sa + out[dOff + 2] * da * (1 - sa)) / outA);
        out[dOff + 3] = Math.round(outA * 255);
      }
    }
  }
  return out;
}

/**
 * Encode a multi-layer, folder-grouped Adobe PSD v1 binary file ready for Live2D Cubism & Photoshop.
 */
export function encodeLayeredPsd(doc: PsdDocumentInput): Uint8Array {
  const W = Math.max(1, Math.min(30000, Math.round(doc.width)));
  const H = Math.max(1, Math.min(30000, Math.round(doc.height)));

  // Group contiguous or categorized layers cleanly in bottom-to-top order
  const records: InternalPsdRecord[] = [];
  const hasGroups = doc.layers.some((l) => Boolean(l.group));

  const pushRasterLayer = (layer: PsdRasterLayerInput) => {
    const lw = Math.max(0, Math.round(layer.width));
    const lh = Math.max(0, Math.round(layer.height));
    const left = Math.round(layer.left);
    const top = Math.round(layer.top);
    const opacityByte = Math.round(Math.max(0, Math.min(1, layer.opacity ?? 1)) * 255);
    const channels =
      lw > 0 && lh > 0
        ? [
            { id: -1, data: encodeRleChannel(layer.rgba, lw, lh, 3) },
            { id: 0, data: encodeRleChannel(layer.rgba, lw, lh, 0) },
            { id: 1, data: encodeRleChannel(layer.rgba, lw, lh, 1) },
            { id: 2, data: encodeRleChannel(layer.rgba, lw, lh, 2) },
          ]
        : encodeEmptyDividerChannels();
    records.push({
      kind: 'raster',
      name: layer.name || 'Layer',
      left,
      top,
      right: left + lw,
      bottom: top + lh,
      opacityByte,
      visible: layer.visible !== false,
      channels,
    });
  };

  if (!hasGroups) {
    for (const l of doc.layers) pushRasterLayer(l);
  } else {
    // Emit folder groups while preserving bottom-to-top z-order of first group appearance
    const groupOrder: string[] = [];
    const byGroup = new Map<string, PsdRasterLayerInput[]>();
    for (const l of doc.layers) {
      const g = l.group || '07_FrontHair_Props';
      if (!byGroup.has(g)) {
        groupOrder.push(g);
        byGroup.set(g, []);
      }
      byGroup.get(g)!.push(l);
    }

    for (const groupName of groupOrder) {
      const children = byGroup.get(groupName)!;
      // PSD stores layers bottom-to-top: bounding divider FIRST, children in middle, open folder header LAST
      records.push({
        kind: 'folder_close',
        name: '</Layer group>',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        opacityByte: 255,
        visible: true,
        channels: encodeEmptyDividerChannels(),
      });
      for (const child of children) {
        pushRasterLayer(child);
      }
      records.push({
        kind: 'folder_open',
        name: groupName,
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        opacityByte: 255,
        visible: true,
        channels: encodeEmptyDividerChannels(),
      });
    }
  }

  // Build Layer Info block
  const layerInfo = new BinaryWriter();
  // Negative layer count tells Photoshop/Cubism merged image has alpha transparency
  layerInfo.i16(-records.length);

  for (const rec of records) {
    layerInfo.i32(rec.top);
    layerInfo.i32(rec.left);
    layerInfo.i32(rec.bottom);
    layerInfo.i32(rec.right);
    layerInfo.u16(rec.channels.length);
    for (const ch of rec.channels) {
      layerInfo.i16(ch.id);
      layerInfo.u32(ch.data.length);
    }
    layerInfo.ascii('8BIM');
    layerInfo.ascii('norm');
    layerInfo.u8(rec.opacityByte);
    layerInfo.u8(0); // clipping: base
    const hiddenBit = rec.visible ? 0 : 0x02;
    const dividerFlag = rec.kind === 'raster' ? 0 : 0x18; // bit 3 + bit 4 for divider irrelevant data
    layerInfo.u8(hiddenBit | dividerFlag);
    layerInfo.u8(0); // filler

    const extra = new BinaryWriter();
    extra.u32(0); // layer mask data length
    extra.u32(0); // layer blending ranges length
    extra.bytes(makePascalNamePadded4(rec.name));
    extra.bytes(makeLuniBlock(rec.name));
    if (rec.kind === 'folder_open') {
      extra.bytes(makeLsctBlock(1));
    } else if (rec.kind === 'folder_close') {
      extra.bytes(makeLsctBlock(3));
    }
    const extraBytes = extra.finish();
    layerInfo.u32(extraBytes.length);
    layerInfo.bytes(extraBytes);
  }

  // Channel image data for every layer in identical order
  for (const rec of records) {
    for (const ch of rec.channels) {
      layerInfo.bytes(ch.data);
    }
  }
  layerInfo.padTo(2);
  const layerInfoBytes = layerInfo.finish();

  // Build Layer & Mask Info section
  const layerMaskSection = new BinaryWriter();
  layerMaskSection.u32(layerInfoBytes.length);
  layerMaskSection.bytes(layerInfoBytes);
  layerMaskSection.u32(0); // Global layer mask info length
  layerMaskSection.padTo(2);
  const layerMaskBytes = layerMaskSection.finish();

  // Build Merged Composite Image Data (planar R, G, B, A with PackBits RLE)
  const composite = buildCompositeIfMissing(doc);
  const imageData = new BinaryWriter();
  imageData.u16(1); // PackBits RLE
  const rowBuf = new Uint8Array(W);
  const allRows: Uint8Array[] = [];
  const channelOrder = [0, 1, 2, 3]; // R, G, B, A

  for (const chOffset of channelOrder) {
    for (let y = 0; y < H; y++) {
      const rowBase = y * W * 4 + chOffset;
      for (let x = 0; x < W; x++) {
        rowBuf[x] = composite[rowBase + x * 4];
      }
      allRows.push(packBitsEncodeRow(rowBuf));
    }
  }
  for (const r of allRows) {
    imageData.u16(r.length);
  }
  for (const r of allRows) {
    imageData.bytes(r);
  }
  const imageDataBytes = imageData.finish();

  // Assemble full PSD file
  const psd = new BinaryWriter();
  // 1. Header (26 bytes)
  psd.ascii('8BPS');
  psd.u16(1); // Version 1 (PSD)
  psd.bytes(new Uint8Array(6)); // Reserved
  psd.u16(4); // Channels: R, G, B, A
  psd.u32(H);
  psd.u32(W);
  psd.u16(8); // 8 bits per channel
  psd.u16(3); // RGB Color mode

  // 2. Color Mode Data Section
  psd.u32(0);

  // 3. Image Resources Section
  psd.u32(0);

  // 4. Layer & Mask Information Section
  psd.u32(layerMaskBytes.length);
  psd.bytes(layerMaskBytes);

  // 5. Image Data Section (Merged Composite)
  psd.bytes(imageDataBytes);

  return psd.finish();
}
