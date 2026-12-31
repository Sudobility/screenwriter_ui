import type { TensionCurveResult } from '@sudobility/screenwriter_types';

/** The drawing's own coordinate space (the web SVG's view box). */
export const TENSION_WIDTH = 320;
export const TENSION_HEIGHT = 120;
const PAD = { top: 10, right: 8, bottom: 8, left: 8 };

/** A scene at or under this intensity is a sag. */
export const TENSION_LOW = 2;

export interface TensionPoint {
  sceneId: string;
  /** 1 (calm) to 5 (peak). */
  intensity: number;
  note: string | undefined;
  x: number;
  y: number;
}

/** The y of an intensity level (1 to 5) in the drawing. */
export function tensionY(intensity: number): number {
  return (
    PAD.top + ((5 - intensity) / 4) * (TENSION_HEIGHT - PAD.top - PAD.bottom)
  );
}

/** The x range the grid lines span. */
export const TENSION_X = { from: PAD.left, to: TENSION_WIDTH - PAD.right };

/** The scored scenes in script order, placed in the drawing; scenes without a score are left out. */
export function tensionPoints(
  sceneIds: readonly string[],
  result: TensionCurveResult | null
): TensionPoint[] {
  if (!result) return [];
  const byId = new Map(result.scenes.map(s => [s.sceneId, s]));
  const scored = sceneIds.flatMap(id => {
    const s = byId.get(id);
    return s ? [s] : [];
  });
  const innerW = TENSION_X.to - TENSION_X.from;
  return scored.map((s, i) => ({
    sceneId: s.sceneId,
    intensity: s.intensity,
    note: s.note || undefined,
    x:
      PAD.left +
      (scored.length <= 1 ? innerW / 2 : (i * innerW) / (scored.length - 1)),
    y: tensionY(s.intensity),
  }));
}
