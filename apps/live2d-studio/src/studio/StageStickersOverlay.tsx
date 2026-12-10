import React from 'react';
import type { AttachmentAnchorName, StageStickerId } from '@mixel/live2d-engine';

export interface StickerMeta {
  id: StageStickerId;
  anchor: AttachmentAnchorName;
  offsetXFactor: number; // multiples of anchor.scale (face width)
  offsetYFactor: number; // multiples of anchor.scale
  sizeFactor: number; // width relative to face width
  badge: string;
}

export const STAGE_STICKER_LIST: StickerMeta[] = [
  { id: 'sweat', anchor: 'temple_r', offsetXFactor: 0.14, offsetYFactor: 0.02, sizeFactor: 0.25, badge: '💧' },
  { id: 'anger', anchor: 'temple_l', offsetXFactor: -0.08, offsetYFactor: -0.04, sizeFactor: 0.28, badge: '💢' },
  { id: 'sparkle', anchor: 'temple_r', offsetXFactor: 0.22, offsetYFactor: -0.2, sizeFactor: 0.36, badge: '✨' },
  { id: 'hearts', anchor: 'temple_r', offsetXFactor: 0.22, offsetYFactor: -0.14, sizeFactor: 0.34, badge: '💕' },
  { id: 'question', anchor: 'head_top', offsetXFactor: 0.36, offsetYFactor: -0.18, sizeFactor: 0.28, badge: '❓' },
  { id: 'blush_lines', anchor: 'eyes', offsetXFactor: 0, offsetYFactor: 0.25, sizeFactor: 1.06, badge: '///' },
  { id: 'cat_ears', anchor: 'head_top', offsetXFactor: 0, offsetYFactor: 0.05, sizeFactor: 1.28, badge: '🐱' },
  { id: 'shades', anchor: 'eyes', offsetXFactor: 0, offsetYFactor: 0.01, sizeFactor: 1.12, badge: '🕶️' },
];

export const STICKER_META_BY_ID: Record<StageStickerId, StickerMeta> = Object.fromEntries(
  STAGE_STICKER_LIST.map((s) => [s.id, s])
) as Record<StageStickerId, StickerMeta>;

function renderStickerArtwork(id: StageStickerId): React.ReactNode {
  switch (id) {
    case 'sweat':
      return (
        <svg viewBox="0 0 64 88" className="w-full h-auto drop-shadow-[0_3px_8px_rgba(56,189,248,0.45)] mx-sticker-bob">
          <defs>
            <linearGradient id="mxSweatGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e0f7ff" />
              <stop offset="52%" stopColor="#67e8f9" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <path
            d="M32 6 C36 22 54 44 54 58 C54 71 44 82 32 82 C20 82 10 71 10 58 C10 44 28 22 32 6 Z"
            fill="url(#mxSweatGrad)"
            stroke="#0f172a"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <ellipse cx="24" cy="54" rx="5.5" ry="11" transform="rotate(-14 24 54)" fill="#ffffff" opacity="0.88" />
          <circle cx="28" cy="70" r="3" fill="#ffffff" opacity="0.72" />
        </svg>
      );
    case 'anger':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-auto drop-shadow-[0_2px_10px_rgba(244,63,94,0.55)] mx-sticker-pulse">
          <g fill="none" stroke="#1f0a12" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 28 Q30 30 28 14" />
            <path d="M66 28 Q50 30 52 14" />
            <path d="M14 52 Q30 50 28 66" />
            <path d="M66 52 Q50 50 52 66" />
          </g>
          <g fill="none" stroke="#fb4d6a" strokeWidth="6.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 28 Q30 30 28 14" />
            <path d="M66 28 Q50 30 52 14" />
            <path d="M14 52 Q30 50 28 66" />
            <path d="M66 52 Q50 50 52 66" />
          </g>
          <g fill="none" stroke="#ffd4dc" strokeWidth="1.8" strokeLinecap="round">
            <path d="M17 26 Q28 28 27 17" />
            <path d="M63 26 Q52 28 53 17" />
          </g>
        </svg>
      );
    case 'sparkle':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-auto drop-shadow-[0_0_12px_rgba(253,224,71,0.75)] mx-sticker-twinkle">
          <path
            d="M48 8 L56 38 L86 46 L56 54 L48 84 L40 54 L10 46 L40 38 Z"
            fill="#fef08a"
            stroke="#b45309"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M78 14 L81 24 L91 27 L81 30 L78 40 L75 30 L65 27 L75 24 Z"
            fill="#ffffff"
            stroke="#eab308"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="76" r="4.5" fill="#fef9c3" />
        </svg>
      );
    case 'hearts':
      return (
        <svg viewBox="0 0 96 90" className="w-full h-auto drop-shadow-[0_3px_10px_rgba(244,114,182,0.55)] mx-sticker-bob">
          <path
            d="M36 74 C36 74 10 56 10 36 C10 24 19 16 29 16 C36 16 41 20 44 26 C47 20 52 16 59 16 C69 16 78 24 78 36 C78 56 52 74 44 79 C41 77 38 75 36 74 Z"
            fill="#fb7185"
            stroke="#4c0519"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <ellipse cx="26" cy="31" rx="5" ry="7.5" transform="rotate(-24 26 31)" fill="#ffe4e6" opacity="0.85" />
          <path
            d="M75 28 C75 28 64 20 64 12 C64 7 68 4 72 4 C75 4 77 6 78 8 C79 6 81 4 84 4 C88 4 92 7 92 12 C92 20 81 28 78 30 Z"
            fill="#f472b6"
            stroke="#4c0519"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'question':
      return (
        <svg viewBox="0 0 68 94" className="w-full h-auto drop-shadow-[0_3px_10px_rgba(251,191,36,0.45)] mx-sticker-bob">
          <path
            d="M17 31 C17 16 28 10 38 11 C49 12 56 19 55 29 C54 39 44 43 39 48 C35 52 34 55 34 61"
            fill="none"
            stroke="#1e1b4b"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M17 31 C17 16 28 10 38 11 C49 12 56 19 55 29 C54 39 44 43 39 48 C35 52 34 55 34 61"
            fill="none"
            stroke="#fcd34d"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <circle cx="34" cy="79" r="7.5" fill="#fcd34d" stroke="#1e1b4b" strokeWidth="3.5" />
        </svg>
      );
    case 'blush_lines':
      return (
        <svg viewBox="0 0 220 52" className="w-full h-auto opacity-90">
          <g stroke="#fb7185" strokeWidth="4.2" strokeLinecap="round" opacity="0.88">
            <line x1="22" y1="36" x2="34" y2="16" />
            <line x1="36" y1="38" x2="48" y2="18" />
            <line x1="50" y1="36" x2="62" y2="16" />
            <line x1="158" y1="36" x2="170" y2="16" />
            <line x1="172" y1="38" x2="184" y2="18" />
            <line x1="186" y1="36" x2="198" y2="16" />
          </g>
        </svg>
      );
    case 'cat_ears':
      return (
        <svg viewBox="0 0 260 124" className="w-full h-auto drop-shadow-[0_6px_14px_rgba(15,23,42,0.42)] overflow-visible">
          <defs>
            <linearGradient id="mxEarOuter" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#efeaf6" />
              <stop offset="100%" stopColor="#d8d0e8" />
            </linearGradient>
            <linearGradient id="mxEarInner" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fecdd3" />
              <stop offset="100%" stopColor="#fb7185" />
            </linearGradient>
          </defs>
          {/* Sleek gold-trimmed headband arc */}
          <path
            d="M48 110 Q130 68 212 110"
            fill="none"
            stroke="#2a2838"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M52 108 Q130 69 208 108"
            fill="none"
            stroke="#e6cb99"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.82"
          />
          {/* Left twitching fluffy ear */}
          <g data-ear-l="1" style={{ transformOrigin: '68px 92px' }}>
            <path
              d="M38 96 C28 58 36 24 51 15 C69 26 88 50 97 79 Z"
              fill="url(#mxEarOuter)"
              stroke="#332f44"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <path
              d="M49 85 C44 58 48 36 56 28 C68 38 80 55 86 74 Z"
              fill="url(#mxEarInner)"
              opacity="0.88"
            />
            <path d="M54 78 Q62 63 72 72 Q77 66 82 74" fill="none" stroke="#fff7f9" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* Right twitching fluffy ear */}
          <g data-ear-r="1" style={{ transformOrigin: '192px 92px' }}>
            <path
              d="M222 96 C232 58 224 24 209 15 C191 26 172 50 163 79 Z"
              fill="url(#mxEarOuter)"
              stroke="#332f44"
              strokeWidth="3.8"
              strokeLinejoin="round"
            />
            <path
              d="M211 85 C216 58 212 36 204 28 C192 38 180 55 174 74 Z"
              fill="url(#mxEarInner)"
              opacity="0.88"
            />
            <path d="M206 78 Q198 63 188 72 Q183 66 178 74" fill="none" stroke="#fff7f9" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'shades':
      return (
        <svg viewBox="0 0 240 84" className="w-full h-auto drop-shadow-[0_6px_14px_rgba(15,23,42,0.55)]">
          <defs>
            <linearGradient id="mxLensGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="48%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#0891b2" />
            </linearGradient>
          </defs>
          {/* Bridge & frames */}
          <path d="M12 22 L228 22" stroke="#e6cb99" strokeWidth="4.5" strokeLinecap="round" />
          <path
            d="M18 18 L106 18 L100 58 C97 68 86 74 72 74 L42 74 C27 74 18 65 16 52 Z"
            fill="url(#mxLensGrad)"
            stroke="#e6cb99"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path
            d="M222 18 L134 18 L140 58 C143 68 154 74 168 74 L198 74 C213 74 222 65 224 52 Z"
            fill="url(#mxLensGrad)"
            stroke="#e6cb99"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          {/* Cyber prism lens reflections */}
          <path d="M32 28 L52 28 L34 62 L24 62 Z" fill="#67e8f9" opacity="0.48" />
          <path d="M58 28 L66 28 L48 62 L40 62 Z" fill="#ffffff" opacity="0.45" />
          <path d="M148 28 L168 28 L150 62 L140 62 Z" fill="#67e8f9" opacity="0.48" />
          <path d="M174 28 L182 28 L164 62 L156 62 Z" fill="#ffffff" opacity="0.45" />
        </svg>
      );
  }
}

interface StageStickersOverlayProps {
  activeStickers: StageStickerId[];
  autoSticker: StageStickerId | null;
  stickerElsRef: React.MutableRefObject<Map<StageStickerId, HTMLDivElement>>;
}

export const StageStickersOverlay: React.FC<StageStickersOverlayProps> = ({
  activeStickers,
  autoSticker,
  stickerElsRef,
}) => {
  const merged = React.useMemo(() => {
    const set = new Set<StageStickerId>(activeStickers);
    if (autoSticker) set.add(autoSticker);
    return [...set];
  }, [activeStickers, autoSticker]);

  if (merged.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {merged.map((id) => (
        <div
          key={id}
          data-sticker-id={id}
          ref={(el) => {
            if (el) stickerElsRef.current.set(id, el);
            else stickerElsRef.current.delete(id);
          }}
          className="absolute top-0 left-0 will-change-transform"
          style={{
            transform: 'translate3d(-9999px, -9999px, 0)',
          }}
        >
          {renderStickerArtwork(id)}
        </div>
      ))}
    </div>
  );
};
