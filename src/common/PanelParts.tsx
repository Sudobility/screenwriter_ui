import type { ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Tooltip, Box, Pressable } from '@sudobility/ui/components';
import { Icon } from '../host';
import { DynamicText } from './DynamicText';
import { PanelScroller } from './PanelScroller';

// The parts every side panel is drawn with, on both platforms: the bar
// (Back, title, subtitle, Close) and the body that scrolls under it. The bar
// is that of `@sudobility/building_blocks`' `NavBar`, which the web editor
// drew these panels with (the same elements and classes; the Playwright
// suite reads them, and `tests/panel-markup.test.tsx` holds them still).

const WEB = UI_PLATFORM === 'web';

/**
 * A panel fills the place the editor gives it. The web's is a sized block
 * (and is left out of print); React Native's is a flex child.
 */
export const PANEL_SURFACE = WEB
  ? 'flex h-full w-full flex-col overflow-hidden bg-background'
  : 'flex flex-1 flex-col bg-background';

// A bar button is an 8 x 8 square around its icon. The web's takes its
// colour from the button and answers the pointer; React Native's icon
// carries the colour, and the button answers a press.
const CLOSE = WEB
  ? 'inline-flex h-8 w-8 flex-row items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground'
  : 'h-8 w-8 items-center justify-center rounded-md active:bg-muted';
const BACK = WEB
  ? 'inline-flex h-8 flex-row items-center gap-0.5 rounded pl-0.5 pr-1.5 text-muted-foreground transition hover:opacity-70'
  : 'h-8 w-8 items-center justify-center rounded-md active:bg-muted';
const BAR_ICON = WEB ? 'h-5 w-5' : 'h-5 w-5 text-muted-foreground';

export interface PanelBarProps {
  title: string;
  subtitle?: string;
  /** Back, before the title (a pushed screen). */
  back?: { label: string; onBack(): void };
  /** Tooltip (web) and accessible name of Close. */
  closeLabel: string;
  /** On the Close control. */
  closeTestID: string;
  onClose(): void;
}

/** The title bar of a panel: Back (if any), the title over its subtitle, Close. */
export function PanelBar({
  title,
  subtitle,
  back,
  closeLabel,
  closeTestID,
  onClose,
}: PanelBarProps) {
  const close = (
    <Pressable
      className={CLOSE}
      testID={closeTestID}
      label={closeLabel}
      onClick={onClose}
    >
      <Icon name='xMark' className={BAR_ICON} aria-hidden='true' />
    </Pressable>
  );
  return (
    <Box className='flex h-12 shrink-0 flex-row items-center gap-1 border-b border-border bg-card px-2'>
      {back ? (
        <Pressable
          className={BACK}
          // The web's Back is found by its name.
          testID={WEB ? undefined : 'ai-back'}
          label={back.label}
          onClick={back.onBack}
        >
          <Icon name='chevronLeft' className={BAR_ICON} aria-hidden='true' />
        </Pressable>
      ) : null}
      <Box className='min-w-0 flex-1 px-1'>
        <Box className='min-w-0'>
          {title ? (
            <DynamicText
              as='div'
              numberOfLines={1}
              className='text-base font-semibold text-foreground'
            >
              {title}
            </DynamicText>
          ) : null}
          {subtitle ? (
            <DynamicText
              as='div'
              numberOfLines={1}
              className='text-xs text-muted-foreground'
            >
              {subtitle}
            </DynamicText>
          ) : null}
        </Box>
      </Box>
      <Box className='flex shrink-0 flex-row items-center gap-1'>
        {WEB ? (
          // A pointer's tooltip; React Native names the button only.
          <Tooltip content={closeLabel} placement='bottom' delayShow={150}>
            {close}
          </Tooltip>
        ) : (
          close
        )}
      </Box>
    </Box>
  );
}

/** A bar over a body that scrolls inside the panel. */
export function PanelScreen({
  bar,
  bodyClassName,
  children,
}: {
  bar: ReactNode;
  /** Classes of the content wrapper (a flex column). */
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <>
      {bar}
      <PanelScroller
        className='min-h-0 flex-1'
        contentClassName={bodyClassName}
      >
        {children}
      </PanelScroller>
    </>
  );
}
