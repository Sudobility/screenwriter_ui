import type { ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Tooltip, cn, Pressable } from '@sudobility/ui/components';
import { useIcon } from '../host';
import type { IconComponent, ScreenwriterIconName } from '../icons';
import { TOOLBAR_ICON } from './control-styles';

// The web's button is bordered and see-through until hovered; React Native's
// has no border, a larger radius and a pressed tint.
const WEB = UI_PLATFORM === 'web';
const BASE = WEB
  ? TOOLBAR_ICON
  : 'relative flex flex-row h-9 w-9 items-center justify-center rounded-md';
const IDLE = WEB ? 'hover:bg-muted' : 'active:bg-muted';
const DISABLED = WEB ? '' : 'opacity-40';

/**
 * A compact, square icon-only toolbar button with a tooltip and an
 * accessible label. Pass `active` for toggles (announces the pressed state
 * and adds the active look); omit it for plain actions. `badge` draws a
 * small corner badge (e.g. a count); position it with `absolute` classes.
 */
export interface IconButtonProps {
  /** An icon of the library by name (`'eyeSlash'`), or any component taking `className`. */
  icon: IconComponent | ScreenwriterIconName;
  /** Tooltip and accessible name. */
  label: string;
  onClick(): void;
  active?: boolean;
  /** The button's classes while `active`. Default `bg-primary border-primary`. */
  activeClassName?: string;
  /**
   * The icon's colour class while `active` (text colour does not inherit on
   * React Native, so it cannot ride on `activeClassName`). Default
   * `text-primary-foreground`.
   */
  activeIconClassName?: string;
  /**
   * Web: a press with the pointer leaves keyboard focus where it is, so the
   * editor keeps its caret. A React Native press never moves focus.
   */
  keepFocus?: boolean;
  disabled?: boolean;
  testId?: string;
  badge?: ReactNode;
}

function NamedIcon({
  name,
  className,
}: {
  name: ScreenwriterIconName;
  className: string;
}) {
  const Component = useIcon(name);
  return <Component className={className} />;
}

export function IconButton({
  icon,
  label,
  onClick,
  active,
  activeClassName = 'bg-primary border-primary',
  activeIconClassName = 'text-primary-foreground',
  keepFocus,
  disabled,
  testId,
  badge,
}: IconButtonProps) {
  const iconClass = cn(
    'h-5 w-5',
    active ? activeIconClassName : 'text-foreground'
  );
  const Custom = typeof icon === 'string' ? null : icon;
  return (
    <Tooltip content={label} placement='bottom' delayShow={150}>
      <Pressable
        label={label}
        aria-pressed={active}
        disabled={disabled}
        testID={testId}
        keepFocus={keepFocus}
        onClick={onClick}
        className={cn(
          BASE,
          active ? activeClassName : IDLE,
          disabled && DISABLED
        )}
      >
        {Custom ? (
          <Custom className={iconClass} />
        ) : (
          <NamedIcon
            name={icon as ScreenwriterIconName}
            className={iconClass}
          />
        )}
        {badge}
      </Pressable>
    </Tooltip>
  );
}
