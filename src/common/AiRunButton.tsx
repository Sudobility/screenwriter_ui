import { UI_PLATFORM } from '@sudobility/ui';
import { Pressable, Text, cn } from '@sudobility/ui/components';
import { useTexts } from '../host';
import { BUTTON_OUTLINE, BUTTON_PRIMARY } from './control-styles';

// React Native's run button is a taller touch target (6pt above and below),
// its outlined variant as wide as the filled one.
const WEB = UI_PLATFORM === 'web';
const RUN_PRIMARY = WEB ? 'hover:bg-primary/90' : 'py-1.5';
const RUN_SECONDARY = WEB ? '' : 'px-3 py-1.5';

export interface OutlineButtonProps {
  label: string;
  onClick(): void;
  disabled?: boolean;
  /** Text size. Default `xs`. */
  size?: 'xs' | 'sm';
  /**
   * Web: the submit button of the `Box as='form'` around it (the
   * form's `onSubmit` does the work, after the browser has checked its
   * `required` fields). React Native: a plain button calling `onClick`.
   */
  submit?: boolean;
  testID?: string;
  /** Extra classes of the button (layout: `flex-1`, `self-start`). */
  className?: string;
}

/** A small outlined button: the secondary action of a panel or section. */
export function OutlineButton({
  label,
  onClick,
  disabled,
  size = 'xs',
  submit,
  testID,
  className,
}: OutlineButtonProps) {
  if (WEB && submit) {
    return (
      <Pressable
        type='submit'
        testID={testID}
        disabled={disabled}
        className={cn(BUTTON_OUTLINE, className)}
      >
        <Text size={size}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      onClick={() => onClick()}
      className={cn(BUTTON_OUTLINE, className)}
    >
      <Text size={size}>{label}</Text>
    </Pressable>
  );
}

export interface AiRunButtonProps {
  label: string;
  onClick(): void;
  /** The action is running: disabled, and shows `busyLabel`. */
  busy?: boolean;
  /** Shown while `busy`. Defaults to the `aiRun.busy` text (an ellipsis). */
  busyLabel?: string;
  disabled?: boolean;
  /** `primary` (default): filled. `secondary`: outlined. */
  variant?: 'primary' | 'secondary';
  /** Text size. Default `sm`. */
  size?: 'xs' | 'sm';
  /** As on `OutlineButton`: the web form's submit button. */
  submit?: boolean;
  testID?: string;
  /** Extra classes of the button (layout: `flex-1`, `self-start`). */
  className?: string;
}

/**
 * The "run this AI action" button of a section, with a busy state. Usual
 * call: `busy={ai.busy} disabled={!ai.available}`. Also the section's
 * "Apply" button (no `busy`).
 */
export function AiRunButton({
  label,
  onClick,
  busy = false,
  busyLabel,
  disabled = false,
  variant = 'primary',
  size = 'sm',
  submit,
  testID,
  className,
}: AiRunButtonProps) {
  const texts = useTexts();
  const primary = variant === 'primary';
  const classes = cn(
    primary ? BUTTON_PRIMARY : BUTTON_OUTLINE,
    primary ? RUN_PRIMARY : RUN_SECONDARY,
    className
  );
  const text = (
    <Text
      size={size}
      className={primary ? 'text-primary-foreground' : undefined}
    >
      {busy ? (busyLabel ?? texts.aiRun.busy) : label}
    </Text>
  );
  if (WEB && submit) {
    return (
      <Pressable
        type='submit'
        testID={testID}
        disabled={busy || disabled}
        className={classes}
      >
        {text}
      </Pressable>
    );
  }
  return (
    <Pressable
      testID={testID}
      // The web button's name is what it shows (the busy text while busy), as
      // the old web buttons'; React Native keeps the action's name.
      label={WEB ? undefined : label}
      disabled={busy || disabled}
      onClick={() => onClick()}
      className={classes}
    >
      {text}
    </Pressable>
  );
}
