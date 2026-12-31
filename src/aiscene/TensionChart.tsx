import { UI_PLATFORM } from '@sudobility/ui';
import {
  Svg,
  SvgCircle,
  SvgLine,
  SvgPolyline,
} from '@sudobility/ui/components';
import { TENSION_HEIGHT, TENSION_WIDTH, TENSION_X, tensionY } from './tension';

const WEB = UI_PLATFORM === 'web';

/** One scored scene, already placed in the drawing's 320 x 120 space (`tension.ts`). */
export interface TensionChartPoint {
  sceneId: string;
  /** 1 to 5. */
  intensity: number;
  x: number;
  y: number;
  /** What the point says: the web's tooltip, React Native's accessible name. */
  title: string;
  /** A low-tension scene, drawn red. */
  low: boolean;
}

export interface TensionChartProps {
  points: readonly TensionChartPoint[];
  /** Accessible name of the drawing. */
  label: string;
  onSelect(sceneId: string): void;
}

// The theme's colours: the border colour for the grid, the primary colour
// for the curve and its dots, the destructive one for a low-tension scene.
// The web paints with the stroke and fill classes; React Native has none, so
// a shape there takes its text colour (`currentColor`).
const GRID = WEB
  ? { className: 'stroke-border' }
  : { className: 'text-border', stroke: 'currentColor' };
const CURVE = WEB
  ? { className: 'stroke-primary' }
  : { className: 'text-primary', stroke: 'currentColor' };
const DOT = WEB
  ? { className: 'cursor-pointer fill-primary' }
  : { className: 'text-primary', fill: 'currentColor' };
const LOW = WEB
  ? { className: 'cursor-pointer fill-destructive' }
  : { className: 'text-destructive', fill: 'currentColor' };

/**
 * The tension curve: five grid lines, a line through the points, and one
 * pressable dot per scene (`ai-tension-point`, on the web with
 * `data-scene-id` and `data-intensity`). The web's drawing scales to the
 * width and its dots have radius 3.5; React Native's is 120 points high and
 * its dots have radius 5 (easier to hit).
 */
export function TensionChart({ points, label, onSelect }: TensionChartProps) {
  return (
    <Svg
      viewBox={`0 0 ${TENSION_WIDTH} ${TENSION_HEIGHT}`}
      className={WEB ? 'w-full' : undefined}
      width={WEB ? undefined : '100%'}
      height={WEB ? undefined : TENSION_HEIGHT}
      testID={WEB ? undefined : 'ai-tension-chart'}
      role='img'
      aria-label={label}
    >
      {[1, 2, 3, 4, 5].map(level => (
        <SvgLine
          key={level}
          x1={TENSION_X.from}
          y1={tensionY(level)}
          x2={TENSION_X.to}
          y2={tensionY(level)}
          strokeWidth={1}
          {...GRID}
        />
      ))}
      {points.length > 0 ? (
        <SvgPolyline
          fill='none'
          strokeWidth={1.5}
          points={points.map(p => `${p.x},${p.y}`).join(' ')}
          {...CURVE}
        />
      ) : null}
      {points.map(p => (
        <SvgCircle
          key={p.sceneId}
          testID='ai-tension-point'
          data={{ 'scene-id': p.sceneId, intensity: p.intensity }}
          // The web's tooltip (an SVG `<title>`); React Native's accessible name.
          title={p.title}
          cx={p.x}
          cy={p.y}
          r={WEB ? 3.5 : 5}
          onClick={() => onSelect(p.sceneId)}
          {...(p.low ? LOW : DOT)}
        />
      ))}
    </Svg>
  );
}
