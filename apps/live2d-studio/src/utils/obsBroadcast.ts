/**
 * Zero-Latency Same-Origin OBS Pop-Out Mirror Channel (Mixel Phase V1)
 *
 * Allows the main Live2D Studio tab to run MediaPipe Webcam + 5-Vowel Mic Tracking once,
 * while mirroring live 60 FPS RigParams, Camera Framing, Lighting, Background, and Stickers
 * into a clean frameless 16:9 or 9:16 Pop-Out Window ready for OBS Window Capture!
 */

import type {
  CameraTransform,
  CustomStageProp,
  RigParams,
  StageBackground,
  StageLighting,
  StageStickerId,
  VirtualRoomId,
} from '@mixel/live2d-engine';

export const OBS_CHANNEL_NAME = 'mixel_live2d_obs_v1';

export type ObsSyncMessage =
  | { type: 'obs-hello'; at: number }
  | {
      type: 'obs-frame';
      at: number;
      modelId: string;
      params: RigParams;
      camera: CameraTransform;
      background: StageBackground;
      lighting: StageLighting;
      virtualRoom?: VirtualRoomId;
      roomLightBlend?: number;
      showForegroundDesk?: boolean;
      bgBlur?: number;
      stickers: StageStickerId[];
      customProps?: CustomStageProp[];
    };

export function openObsPopoutWindow(opts: {
  aspect: '16:9' | '9:16';
  bg: 'chroma' | 'ink' | 'scene';
  modelId: string;
}): Window | null {
  if (typeof window === 'undefined') return null;
  const w = opts.aspect === '9:16' ? 540 : 1280;
  const h = opts.aspect === '9:16' ? 960 : 720;
  const base = `${window.location.origin}${window.location.pathname}`;
  const qs = new URLSearchParams({
    clean: '1',
    obs_out: '1',
    bg: opts.bg,
    model: opts.modelId,
  });
  return window.open(
    `${base}?${qs.toString()}`,
    'mixel_live2d_obs_output',
    `popup=yes,width=${w},height=${h},menubar=no,toolbar=no,location=no,status=no`
  );
}
