import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box } from '@sudobility/ui/components';
import { UI_PLATFORM } from '@sudobility/ui';
import { PANEL_SURFACE, PanelBar, PanelScreen } from '../common/PanelParts';
import { SlideLayer } from './SlideLayer';

/**
 * A two-level screen stack in a panel: a root screen and, pushed over it,
 * one detail screen, each under a title bar with Back (on the detail) and
 * Close.
 *
 * - Web: the detail slides in from the right and out again (not with
 *   reduced motion), and the root stays mounted underneath, so `top` tells
 *   a screen whether it is the visible one. Each screen has its own bar.
 * - React Native: one screen at a time under a single bar, no animation.
 */
export interface WizardStackProps {
  /** On the panel's container. */
  testID?: string;
  /** Accessible name of the panel. */
  ariaLabel: string;
  /** The root screen's title. */
  rootTitle: string;
  /** The pushed screen, or null for the root alone. */
  detail: { id: string; title: string } | null;
  /** Back was pressed on the detail: the parent clears `detail`. */
  onBack(): void;
  onClose(): void;
  closeLabel: string;
  /** Accessible name of Back. */
  backLabel: string;
  /** `top`: this screen is the visible one. */
  renderRoot(top: boolean): ReactNode;
  /** `id`: the detail's (while it slides out, the one that is leaving). */
  renderDetail(id: string, top: boolean): ReactNode;
  /** Classes of each screen's content wrapper (a flex column). */
  bodyClassName?: string;
}

type Detail = { id: string; title: string };
/**
 * The slide in flight: `push`, the detail enters from the right; `pop`, the
 * detail that was closed (`leaving`) exits to the right over the root.
 */
type Slide = { kind: 'push' } | { kind: 'pop'; leaving: Detail } | null;

export function WizardStack({
  testID,
  ariaLabel,
  rootTitle,
  detail,
  onBack,
  onClose,
  closeLabel,
  backLabel,
  renderRoot,
  renderDetail,
  bodyClassName,
}: WizardStackProps) {
  const [slide, setSlide] = useState<Slide>(null);

  // A change of `detail` starts a slide (the web only: one screen at a time
  // on React Native), except from one detail straight to another.
  const previous = useRef<Detail | null>(detail);
  const detailId = detail?.id ?? null;
  useEffect(() => {
    const was = previous.current;
    previous.current = detail;
    if ((was?.id ?? null) === detailId) return;
    if (UI_PLATFORM !== 'web' || (was && detail)) {
      setSlide(null);
      return;
    }
    setSlide(was ? { kind: 'pop', leaving: was } : { kind: 'push' });
    // Only the screen's identity starts a slide, not a new title.
  }, [detailId]);

  const screen = (shown: Detail | null, top: boolean) => (
    <PanelScreen
      bodyClassName={bodyClassName}
      bar={
        <PanelBar
          title={shown ? shown.title : rootTitle}
          back={shown ? { label: backLabel, onBack } : undefined}
          closeLabel={closeLabel}
          closeTestID='ai-close'
          onClose={onClose}
        />
      }
    >
      {shown ? renderDetail(shown.id, top) : renderRoot(top)}
    </PanelScreen>
  );

  if (UI_PLATFORM !== 'web')
    return (
      <Box testID={testID} aria-label={ariaLabel} className={PANEL_SURFACE}>
        {screen(detail, true)}
      </Box>
    );

  // Each screen is its own layer, so the root STAYS MOUNTED under the detail
  // (its state survives the visit). During a pop the closed detail is kept
  // as a layer until it has slid away.
  const layers: {
    key: string;
    slide?: 'in' | 'out';
    screen: ReactNode;
  }[] = [{ key: 'root', screen: screen(null, !detail) }];
  if (detail)
    layers.push({
      key: `detail-${detail.id}`,
      slide: slide?.kind === 'push' ? 'in' : undefined,
      screen: screen(detail, true),
    });
  else if (slide?.kind === 'pop')
    layers.push({
      key: `detail-${slide.leaving.id}`,
      slide: 'out',
      screen: screen(slide.leaving, false),
    });

  return (
    <Box
      testID={testID}
      aria-label={ariaLabel}
      className='h-full w-full overflow-hidden bg-background'
    >
      <Box className='relative h-full w-full overflow-hidden bg-card'>
        {layers.map((layer, i) => (
          <SlideLayer
            key={layer.key}
            order={i + 1}
            slide={layer.slide}
            onSlideEnd={() => setSlide(null)}
          >
            <Box className={PANEL_SURFACE}>{layer.screen}</Box>
          </SlideLayer>
        ))}
      </Box>
    </Box>
  );
}
