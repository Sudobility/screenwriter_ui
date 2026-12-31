import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, cn } from '@sudobility/ui/components';

// The slide of `@sudobility/building_blocks`' `SlidingPanel`, which the web
// editor drew its panels with (the same timing; `duration-300` below).
const SLIDE_MS = 300;

export interface SlideLayerProps {
  /** Stacking order, from 1. */
  order: number;
  /** `in`: entering from the right; `out`: leaving to the right; none: at rest. */
  slide?: 'in' | 'out';
  /** The slide is over. */
  onSlideEnd?(): void;
  children?: ReactNode;
}

/**
 * One layer of a stack of screens, filling the stack, that can slide in
 * from the right or out to the right. Which layers exist and when one
 * slides is the caller's; the layer only moves. (`WizardStack` stacks
 * layers on the web only: React Native shows one screen at a time.)
 *
 * A slide is a transform class, changed once the start position has been
 * painted, and `onSlideEnd` is called when its 300ms are over. With reduced
 * motion nothing moves and a layer that is leaving is not drawn
 * (`motion-reduce:`); `onSlideEnd` still comes after the 300ms.
 */
export function SlideLayer({
  order,
  slide,
  onSlideEnd,
  children,
}: SlideLayerProps) {
  // The slide that has left its start position and animates to its end.
  const [running, setRunning] = useState<'in' | 'out' | null>(null);
  const run = slide !== undefined && running === slide;
  const end = useRef(onSlideEnd);
  end.current = onSlideEnd;

  // Start on the frame after next, so the start position is painted first.
  useEffect(() => {
    if (!slide) {
      setRunning(null);
      return;
    }
    let second: number | undefined;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setRunning(slide));
    });
    return () => {
      cancelAnimationFrame(first);
      if (second !== undefined) cancelAnimationFrame(second);
    };
  }, [slide]);

  // The slide ends after its duration.
  useEffect(() => {
    if (!run) return;
    const timer = setTimeout(() => end.current?.(), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [run]);

  // Off to the right: an entering layer before it runs, a leaving one after.
  const away = slide === 'in' ? !run : run;
  return (
    <Box
      className={cn(
        'absolute inset-0',
        slide ? (away ? 'translate-x-full' : 'translate-x-0') : null,
        slide && run ? 'transition-transform duration-300 ease-out' : null,
        slide
          ? 'motion-reduce:translate-x-0 motion-reduce:transition-none'
          : null,
        slide === 'out' ? 'motion-reduce:hidden' : null
      )}
      dynamicStyle={{ zIndex: order }}
    >
      {children}
    </Box>
  );
}
