import type { ReactNode } from 'react';
import { Box } from '@sudobility/ui/components';
import { useTexts } from '../host';
import { PANEL_SURFACE, PanelBar, PanelScreen } from './PanelParts';

/**
 * The chrome of a single-screen side panel: a title bar (title, optional
 * subtitle, Close) over an always-scrollable content area. It does NOT own
 * the sliding drawer: the editor draws one shared drawer and swaps the
 * active panel's frame inside it.
 */
export interface PanelFrameProps {
  title: string;
  subtitle?: string;
  onClose(): void;
  testId?: string;
  /** Accessible name of the panel. Defaults to `title`. */
  ariaLabel?: string;
  /** Tooltip and accessible name of the Close control. Defaults to the `panelFrame.close` text. */
  closeLabel?: string;
  /** Classes of the content wrapper (a flex column). Default `gap-4 p-3`. */
  bodyClassName?: string;
  children: ReactNode;
}

export function PanelFrame({
  title,
  subtitle,
  onClose,
  testId,
  ariaLabel,
  closeLabel,
  bodyClassName = 'gap-4 p-3',
  children,
}: PanelFrameProps) {
  const texts = useTexts();
  return (
    <Box
      testID={testId}
      aria-label={ariaLabel ?? title}
      className={`${PANEL_SURFACE} print:hidden`}
    >
      <PanelScreen
        bodyClassName={bodyClassName}
        bar={
          <PanelBar
            title={title}
            subtitle={subtitle}
            closeLabel={closeLabel ?? texts.panelFrame.close}
            closeTestID='panel-close'
            onClose={onClose}
          />
        }
      >
        {children}
      </PanelScreen>
    </Box>
  );
}
