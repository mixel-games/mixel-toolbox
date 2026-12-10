import React from 'react';
import { getVirtualRoomPreset, type VirtualRoomId } from '@mixel/live2d-engine';

interface ForegroundDeskOverlayProps {
  visible: boolean;
  roomId?: VirtualRoomId;
}

/**
 * Sleek VTuber Foreground Streaming Desk Overlay (`z-[13]`, in front of character waist).
 * Grounds half-body Live2D characters naturally behind a glowing studio desk with RGB edge trim,
 * mechanical keyboard silhouette, mouse pad, and soft broadcast desk reflection.
 */
export const ForegroundDeskOverlay: React.FC<ForegroundDeskOverlayProps> = ({
  visible,
  roomId = 'cyber_desk',
}) => {
  if (!visible) return null;
  const preset = getVirtualRoomPreset(roomId);
  const isWarmWood = roomId === 'sunset_lofi' || roomId === 'rainy_cafe';
  const isPastel = roomId === 'pastel_atelier';
  const deskBg = isPastel
    ? 'linear-gradient(180deg, rgba(46, 32, 44, 0.90) 0%, rgba(24, 16, 26, 0.97) 100%)'
    : isWarmWood
    ? 'linear-gradient(180deg, rgba(36, 22, 16, 0.92) 0%, rgba(18, 11, 8, 0.98) 100%)'
    : 'linear-gradient(180deg, rgba(16, 19, 28, 0.92) 0%, rgba(9, 11, 17, 0.98) 100%)';

  return (
    <div
      aria-hidden="true"
      data-foreground-desk="1"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[13] h-[17%] min-h-[96px] max-h-[168px] overflow-hidden"
    >
      {/* Soft shadow cast onto waist behind desk edge */}
      <div className="absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-transparent to-black/55" />

      {/* Main studio desk surface */}
      <div
        className="absolute inset-x-0 bottom-0 top-3 border-t backdrop-blur-md"
        style={{
          borderTopColor: preset.deskAccentHex,
          background: deskBg,
          boxShadow: `0 -4px 26px ${preset.deskGlowRgba}, inset 0 1px 0 rgba(255,255,255,0.16)`,
        }}
      >
        {/* Subtle center neon glow strip on desk surface */}
        <div
          className="absolute inset-x-[12%] top-0 h-[2px] opacity-85"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${preset.deskAccentHex} 50%, transparent 100%)`,
          }}
        />

        {/* Desk Props SVG (left mic base + center sleek RGB keyboard + right mouse pad) */}
        <svg
          viewBox="0 0 1200 140"
          preserveAspectRatio="xMidYMax slice"
          className="w-full h-full opacity-90"
        >
          {/* Desk mat */}
          <rect
            x="240"
            y="24"
            width="720"
            height="104"
            rx="16"
            fill="rgba(255,255,255,0.03)"
            stroke={preset.deskAccentHex}
            strokeOpacity="0.28"
            strokeWidth="2"
          />

          {/* Compact mechanical keyboard silhouette */}
          <g transform="translate(360 44)">
            <rect
              x="0"
              y="0"
              width="320"
              height="68"
              rx="10"
              fill="#0b0e16"
              stroke={preset.deskAccentHex}
              strokeOpacity="0.55"
              strokeWidth="2"
            />
            {[0, 1, 2].map((row) => (
              <g key={row} transform={`translate(14 ${12 + row * 17})`}>
                {Array.from({ length: 12 }).map((_, col) => (
                  <rect
                    key={col}
                    x={col * 24.5}
                    y="0"
                    width="19"
                    height="11"
                    rx="2.5"
                    fill={
                      row === 0 && (col === 0 || col === 11)
                        ? preset.deskAccentHex
                        : 'rgba(226, 232, 240, 0.16)'
                    }
                    opacity={row === 0 && (col === 0 || col === 11) ? 0.72 : 0.9}
                  />
                ))}
              </g>
            ))}
          </g>

          {/* Wireless ergonomic gaming mouse */}
          <g transform="translate(750 52)">
            <rect
              x="0"
              y="0"
              width="52"
              height="62"
              rx="24"
              fill="#0d111a"
              stroke={preset.deskAccentHex}
              strokeOpacity="0.5"
              strokeWidth="2"
            />
            <rect
              x="23"
              y="12"
              width="6"
              height="14"
              rx="3"
              fill={preset.deskAccentHex}
              opacity="0.85"
            />
          </g>

          {/* Left audio interface / stream deck glow */}
          <g transform="translate(120 46)">
            <rect
              x="0"
              y="0"
              width="92"
              height="56"
              rx="10"
              fill="#0c0f18"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1.5"
            />
            {[0, 1, 2, 3].map((k) => (
              <rect
                key={k}
                x={12 + k * 19}
                y="14"
                width="13"
                height="13"
                rx="3"
                fill={preset.deskAccentHex}
                opacity={k % 2 === 0 ? 0.7 : 0.35}
              />
            ))}
            <rect x="12" y="36" width="68" height="6" rx="3" fill="rgba(255,255,255,0.12)" />
          </g>
        </svg>
      </div>
    </div>
  );
};
