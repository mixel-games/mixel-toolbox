import React from 'react';
import type { CustomStageProp, PropPinTarget } from '@mixel/live2d-engine';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export interface BuiltinStreamerPropTemplate {
  key: string;
  badge: string;
  nameEn: string;
  nameZh: string;
  pinTo: PropPinTarget;
  offsetX: number;
  offsetY: number;
  scale: number;
  rotationDeg: number;
  imageUrl: string;
}

export const BUILTIN_STREAMER_PROPS: BuiltinStreamerPropTemplate[] = [
  {
    key: 'boom_mic',
    badge: '🎙️',
    nameEn: 'Studio Boom Mic',
    nameZh: '直播悬臂麦',
    pinTo: 'stage',
    offsetX: 0.24,
    offsetY: 0.78,
    scale: 0.34,
    rotationDeg: 0,
    imageUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220">
        <defs>
          <linearGradient id="micBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#334155"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
        </defs>
        <path d="M-8 215 L108 135 L154 110" fill="none" stroke="#1e293b" stroke-width="18" stroke-linecap="round"/>
        <path d="M-8 215 L108 135 L154 110" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
        <circle cx="108" cy="135" r="14" fill="#0f172a" stroke="#e6cb99" stroke-width="3"/>
        <g transform="translate(175 88) rotate(-26)">
          <rect x="-32" y="-56" width="64" height="104" rx="30" fill="url(#micBody)" stroke="#0f172a" stroke-width="5"/>
          <rect x="-26" y="-50" width="52" height="58" rx="24" fill="#1e293b"/>
          <g stroke="#64748b" stroke-width="2.6" opacity="0.65">
            <line x1="-22" y1="-34" x2="22" y2="-34"/>
            <line x1="-24" y1="-22" x2="24" y2="-22"/>
            <line x1="-24" y1="-10" x2="24" y2="-10"/>
            <line x1="-22" y1="2" x2="22" y2="2"/>
          </g>
          <rect x="-30" y="14" width="60" height="7" rx="3.5" fill="#45e0c8"/>
          <circle cx="0" cy="34" r="5" fill="#e6cb99"/>
        </g>
      </svg>
    `),
  },
  {
    key: 'gaming_headset',
    badge: '🎧',
    nameEn: 'Prism Headset',
    nameZh: '霓虹电竞耳机',
    pinTo: 'head_top',
    offsetX: 0,
    offsetY: 0.44,
    scale: 1.68,
    rotationDeg: 0,
    imageUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220">
        <path d="M44 134 C44 38 102 16 160 16 C218 16 276 38 276 134" fill="none" stroke="#181822" stroke-width="20" stroke-linecap="round"/>
        <path d="M52 126 C52 44 106 24 160 24 C214 24 268 44 268 126" fill="none" stroke="#45e0c8" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
        <rect x="18" y="102" width="44" height="86" rx="20" fill="#161922" stroke="#e6cb99" stroke-width="4.5"/>
        <rect x="28" y="120" width="14" height="50" rx="7" fill="#45e0c8" opacity="0.9"/>
        <rect x="258" y="102" width="44" height="86" rx="20" fill="#161922" stroke="#e6cb99" stroke-width="4.5"/>
        <rect x="278" y="120" width="14" height="50" rx="7" fill="#45e0c8" opacity="0.9"/>
      </svg>
    `),
  },
  {
    key: 'plush_cat',
    badge: '🐾',
    nameEn: 'Mochi Head Cat',
    nameZh: '头顶团子猫',
    pinTo: 'head_top',
    offsetX: 0,
    offsetY: -0.16,
    scale: 0.84,
    rotationDeg: 0,
    imageUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 150">
        <path d="M34 118 C24 72 46 38 110 38 C174 38 196 72 186 118 C178 134 148 138 110 138 C72 138 42 134 34 118 Z" fill="#fffaf5" stroke="#312e42" stroke-width="5.5" stroke-linejoin="round"/>
        <path d="M48 56 L42 16 L80 42 Z" fill="#fffaf5" stroke="#312e42" stroke-width="5" stroke-linejoin="round"/>
        <path d="M54 48 L50 26 L72 41 Z" fill="#fda4af"/>
        <path d="M172 56 L178 16 L140 42 Z" fill="#fffaf5" stroke="#312e42" stroke-width="5" stroke-linejoin="round"/>
        <path d="M166 48 L170 26 L148 41 Z" fill="#fda4af"/>
        <circle cx="84" cy="84" r="6.5" fill="#1e1b4b"/>
        <circle cx="136" cy="84" r="6.5" fill="#1e1b4b"/>
        <circle cx="82" cy="81.5" r="2.2" fill="#ffffff"/>
        <circle cx="134" cy="81.5" r="2.2" fill="#ffffff"/>
        <ellipse cx="68" cy="96" rx="10" ry="5.5" fill="#fda4af" opacity="0.7"/>
        <ellipse cx="152" cy="96" rx="10" ry="5.5" fill="#fda4af" opacity="0.7"/>
        <path d="M100 94 Q105 101 110 95 Q115 101 120 94" fill="none" stroke="#312e42" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="76" cy="132" rx="15" ry="9" fill="#fffaf5" stroke="#312e42" stroke-width="4.5"/>
        <ellipse cx="144" cy="132" rx="15" ry="9" fill="#fffaf5" stroke="#312e42" stroke-width="4.5"/>
      </svg>
    `),
  },
  {
    key: 'halo_crown',
    badge: '👑',
    nameEn: 'Gold Crown',
    nameZh: '香槟金冠',
    pinTo: 'head_top',
    offsetX: 0.04,
    offsetY: -0.18,
    scale: 0.68,
    rotationDeg: 6,
    imageUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120">
        <defs>
          <linearGradient id="goldC" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="55%" stop-color="#e6cb99"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
        </defs>
        <path d="M24 96 L16 32 L58 62 L90 18 L122 62 L164 32 L156 96 Z" fill="url(#goldC)" stroke="#451a03" stroke-width="4.5" stroke-linejoin="round"/>
        <rect x="24" y="92" width="132" height="16" rx="6" fill="#d97706" stroke="#451a03" stroke-width="4"/>
        <circle cx="90" cy="70" r="9" fill="#45e0c8" stroke="#0f172a" stroke-width="3"/>
        <circle cx="52" cy="78" r="6" fill="#fb7185" stroke="#0f172a" stroke-width="2.5"/>
        <circle cx="128" cy="78" r="6" fill="#fb7185" stroke="#0f172a" stroke-width="2.5"/>
      </svg>
    `),
  },
  {
    key: 'think_bubble',
    badge: '💬',
    nameEn: 'Thinking Bubble',
    nameZh: '深思气泡梗图',
    pinTo: 'temple_r',
    offsetX: 0.45,
    offsetY: -0.34,
    scale: 0.72,
    rotationDeg: 0,
    imageUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 135">
        <rect x="24" y="10" width="174" height="84" rx="28" fill="#ffffff" stroke="#181822" stroke-width="5"/>
        <circle cx="34" cy="108" r="10" fill="#ffffff" stroke="#181822" stroke-width="4"/>
        <circle cx="16" cy="122" r="6" fill="#ffffff" stroke="#181822" stroke-width="3.5"/>
        <text x="111" y="61" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="26" fill="#181822">Thinking...</text>
      </svg>
    `),
  },
  {
    key: 'boba_cup',
    badge: '🧋',
    nameEn: 'Cozy Boba Cup',
    nameZh: '桌面奶茶杯',
    pinTo: 'stage',
    offsetX: 0.8,
    offsetY: 0.82,
    scale: 0.2,
    rotationDeg: -4,
    imageUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 200">
        <rect x="64" y="8" width="14" height="72" rx="6" transform="rotate(10 70 44)" fill="#45e0c8" stroke="#181822" stroke-width="4"/>
        <path d="M26 68 L114 68 L100 184 C99 191 92 194 70 194 C48 194 41 191 40 184 Z" fill="#f5d0a9" stroke="#181822" stroke-width="5" stroke-linejoin="round"/>
        <path d="M20 62 C20 46 120 46 120 62 Z" fill="#fffaf5" stroke="#181822" stroke-width="5"/>
        <rect x="18" y="60" width="104" height="14" rx="7" fill="#fb7185" stroke="#181822" stroke-width="4"/>
        <g fill="#2d1b18">
          <circle cx="52" cy="172" r="8"/>
          <circle cx="70" cy="176" r="8"/>
          <circle cx="88" cy="172" r="8"/>
          <circle cx="60" cy="156" r="7.5"/>
          <circle cx="80" cy="158" r="7.5"/>
        </g>
      </svg>
    `),
  },
];

export function createPropFromTemplate(tpl: BuiltinStreamerPropTemplate): CustomStageProp {
  return {
    id: `prop_${tpl.key}_${Date.now().toString(36)}`,
    name: tpl.nameEn,
    imageUrl: tpl.imageUrl,
    pinTo: tpl.pinTo,
    offsetX: tpl.offsetX,
    offsetY: tpl.offsetY,
    scale: tpl.scale,
    rotationDeg: tpl.rotationDeg,
    flipX: false,
    visible: true,
    opacity: 1,
  };
}

interface CustomPropsOverlayProps {
  props: CustomStageProp[];
  selectedPropId: string | null;
  cleanMode?: boolean;
  propElsRef: React.MutableRefObject<Map<string, HTMLDivElement>>;
  onSelectProp?: (id: string) => void;
  onStartDragProp?: (id: string, e: React.PointerEvent) => void;
}

export const CustomPropsOverlay: React.FC<CustomPropsOverlayProps> = ({
  props,
  selectedPropId,
  cleanMode = false,
  propElsRef,
  onSelectProp,
  onStartDragProp,
}) => {
  const visibleProps = props.filter((p) => p.visible);
  if (visibleProps.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden">
      {visibleProps.map((prop) => {
        const isSelected = !cleanMode && selectedPropId === prop.id;
        return (
          <div
            key={prop.id}
            data-custom-prop-id={prop.id}
            ref={(el) => {
              if (el) propElsRef.current.set(prop.id, el);
              else propElsRef.current.delete(prop.id);
            }}
            onPointerDown={(e) => {
              if (cleanMode) return;
              e.stopPropagation();
              onSelectProp?.(prop.id);
              onStartDragProp?.(prop.id, e);
            }}
            className={`absolute top-0 left-0 will-change-transform ${
              cleanMode
                ? 'pointer-events-none'
                : 'pointer-events-auto cursor-move'
            } ${
              isSelected
                ? 'ring-1 ring-dashed ring-[var(--mx-cyan)] rounded-lg bg-cyan-400/5'
                : ''
            }`}
            style={{
              transform: 'translate3d(-9999px, -9999px, 0)',
              opacity: prop.opacity ?? 1,
            }}
          >
            <img
              src={prop.imageUrl}
              alt={prop.name}
              draggable={false}
              className="w-full h-auto block select-none"
              style={{
                transform: prop.flipX ? 'scaleX(-1)' : undefined,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
