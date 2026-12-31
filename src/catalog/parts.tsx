import type { ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, MasterListItem, cn, Pressable } from '@sudobility/ui/components';
import { DynamicText } from '../common/DynamicText';

/** The two platforms keep the sizes of their old libraries. */
export const WEB = UI_PLATFORM === 'web';

/** Small muted text: a count, a hint. */
export const MUTED_XS = WEB
  ? 'text-xs text-muted-foreground'
  : 'text-[11px] text-muted-foreground';

/**
 * A button of the editor sidebar and the entity detail: a `button` with no
 * browser styling on the web, a `Pressable` on React Native, with what the
 * web e2e suite (and the find bar, for the rail) reads: a `title`, and a
 * toggle state on the button itself (`aria-pressed`, with `data-active`).
 */
export interface CatalogButtonProps {
  children?: ReactNode;
  className?: string;
  onClick(): void;
  disabled?: boolean;
  /** The accessible name, when the children do not say it. */
  label?: string;
  /**
   * Web: the `title` attribute (a tooltip; the accessible name stays the
   * children's text unless `label` is given). React Native: the accessible
   * name when there is no `label`.
   */
  title?: string;
  /**
   * A toggle's state: `aria-pressed` and `data-active` on the web, the
   * `selected` accessibility state on React Native. Leave it out for a plain
   * action.
   */
  active?: boolean;
  /** `data-testid` on the web `button`, `testID` on the React Native `Pressable`. */
  testID?: string;
  /**
   * React Native only: extends the pressable area by 6 points on every side.
   */
  hitSlop?: boolean;
  /** Classes while `disabled`. Default `opacity-40`. */
  disabledClassName?: string;
}

// The contract's `Pressable` is a column; a button of the sidebar is laid
// out as a web `button` is (inline, its content in a row) unless its own
// classes say otherwise.
const WEB_BUTTON = 'inline-block flex-row';

export function CatalogButton({
  children,
  className,
  onClick,
  disabled,
  label,
  title,
  active,
  testID,
  hitSlop,
  disabledClassName = 'opacity-40',
}: CatalogButtonProps) {
  const own = [WEB ? WEB_BUTTON : '', disabled ? disabledClassName : ''];
  return (
    <Pressable
      className={[...own, className].filter(Boolean).join(' ')}
      onClick={e => {
        // A row around the button (a `Box onClick`) is not pressed too.
        e.stopPropagation();
        onClick();
      }}
      disabled={disabled}
      hitSlop={hitSlop ? 6 : undefined}
      label={WEB ? label : (label ?? title)}
      title={title}
      aria-pressed={active}
      data={{ active }}
      testID={testID}
    >
      {children}
    </Pressable>
  );
}

/**
 * The small uppercase heading of a list or a block of the detail: an `h3` /
 * `h4` on the web.
 */
export function CatalogHeading({
  as,
  className,
  children,
}: {
  as: 'h3' | 'h4';
  className?: string;
  children: ReactNode;
}) {
  return (
    <DynamicText
      as={as}
      className={cn(
        'uppercase text-muted-foreground',
        WEB ? 'text-xs font-semibold' : 'text-[11px] font-semibold',
        className
      )}
    >
      {children}
    </DynamicText>
  );
}

/**
 * A row of a sidebar list that selects what it names. Web: the contract's
 * `MasterListItem`. React Native: the compact row of its old sidebar (the
 * contract's item is a padded card there).
 */
export function CatalogItem({
  label,
  description,
  selected,
  onClick,
  nested,
}: {
  label: string;
  description?: string;
  selected: boolean;
  onClick(): void;
  /** One level in: a life stage, a subplot. */
  nested?: boolean;
}) {
  if (WEB) {
    return (
      <MasterListItem
        isSelected={selected}
        onClick={() => onClick()}
        label={label}
        description={description}
        className={nested ? 'pl-10' : 'pl-4'}
      />
    );
  }
  return (
    <Box
      onClick={() => onClick()}
      className={cn(
        'flex flex-col py-1.5 pr-3',
        nested ? 'pl-10' : 'pl-4',
        selected ? 'bg-accent' : ''
      )}
    >
      <DynamicText
        numberOfLines={1}
        className={cn(
          'text-sm',
          selected ? 'font-semibold text-accent-foreground' : 'text-foreground'
        )}
      >
        {label}
      </DynamicText>
      {description ? (
        <DynamicText
          numberOfLines={1}
          className='text-xs text-muted-foreground'
        >
          {description}
        </DynamicText>
      ) : null}
    </Box>
  );
}
