import type { ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, ScrollArea, cn } from '@sudobility/ui/components';

export interface PanelScrollerProps {
  /** The scrolling box (its place in the panel: `min-h-0 flex-1`). */
  className?: string;
  /** The content inside it (padding, gap). */
  contentClassName?: string;
  children?: ReactNode;
}

/**
 * The body of a panel, scrolling under its bar. The web's is the two boxes
 * the panels always had (`overflow-auto` around a column); React Native's is
 * the contract's `ScrollArea`.
 */
export function PanelScroller({
  className,
  contentClassName,
  children,
}: PanelScrollerProps) {
  return UI_PLATFORM === 'web' ? (
    <Box className={cn(className, 'overflow-auto')}>
      <Box className={cn('flex flex-col', contentClassName)}>{children}</Box>
    </Box>
  ) : (
    <ScrollArea className={className}>
      <Box className={contentClassName}>{children}</Box>
    </ScrollArea>
  );
}
