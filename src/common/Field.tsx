import { useEffect, useRef } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import {
  Checkbox,
  Input,
  TextArea,
  cn,
  type InputHandle,
} from '@sudobility/ui/components';
import { FIELD_SURFACE } from './control-styles';

const WEB = UI_PLATFORM === 'web';

/** The facts about a key press a field reports. */
export interface FieldKeyEvent {
  /** The web's key name: `'Enter'`, `'Escape'`, … */
  key: string;
  shiftKey: boolean;
  preventDefault(): void;
}

/**
 * The one text field of the library: the contract's `Input` (one line) or
 * `TextArea` (`multiline`) without their own look, so the `testID` is on the
 * `input` / `textarea` / `TextInput` itself (the web e2e suite fills fields
 * by test id) and `className` is merged over the library's field surface
 * (`FIELD_SURFACE`: `p-2` replaces the padding, `bg-card` the background),
 * so a caller states its size, width and height.
 */
export interface FieldProps {
  value: string;
  /** The new text (not an event). */
  onChange(value: string): void;
  onFocus?(): void;
  /** The field lost focus. */
  onBlur?(): void;
  /**
   * One-line fields only: Enter on the web (also while an input method is
   * composing: the old web library had no composition guard), the
   * keyboard's action key on React Native.
   */
  onSubmit?(): void;
  /** Escape: the web, and a React Native desktop keyboard. */
  onEscape?(): void;
  /**
   * Web: every key press. React Native: called with `Enter` when the
   * keyboard's action key is pressed in a one-line field, and with nothing
   * else.
   */
  onKeyDown?(e: FieldKeyEvent): void;
  /** Several lines (a `textarea`). Default: one line. */
  multiline?: boolean;
  /**
   * Visible lines of a multiline field. Default 2. On React Native it sets a
   * minimum height of 20 points a row (up to 20 rows), unless `className`
   * states a height (`h-…` / `min-h-…`).
   */
  rows?: number;
  /**
   * One-line fields. `date`: a calendar date as `yyyy-mm-dd`: the browser's
   * date picker on the web, a plain field typed in that form on React Native
   * (which has no date field). `search`: the browser's search field (with
   * its clear button) on the web, a plain field on React Native. Default
   * `text`.
   */
  type?: 'text' | 'date' | 'search';
  placeholder?: string;
  disabled?: boolean;
  /** `data-testid` on the web `input` / `textarea`, `testID` on the React Native `TextInput`. */
  testID?: string;
  /** The accessible name. */
  'aria-label'?: string;
  /** Web only: the `title` attribute (the browser's own tooltip). */
  title?: string;
  autoFocus?: boolean;
  /**
   * Focus the field (and select its text): on mount when a number is given,
   * and again each time the number changes.
   */
  focusSignal?: number;
  /** React Native: select the text whenever the field takes focus. */
  selectOnFocus?: boolean;
  /**
   * Web: the `spellcheck` attribute. React Native: `spellCheck`, and
   * `autoCorrect` unless that is given. Left out: the platform's default.
   */
  spellCheck?: boolean;
  /**
   * Web: the `autocorrect` attribute (`off` / `on`). React Native:
   * `autoCorrect`. Left out: the platform's default (React Native then
   * follows `spellCheck`).
   */
  autoCorrect?: boolean;
  /** React Native: `none` keeps what is typed as typed. */
  autoCapitalize?: 'none' | 'sentences';
  /** The action key of a soft keyboard. */
  enterKeyHint?: 'send' | 'go' | 'done' | 'search';
  /** The most characters the field takes (`maxlength` / `maxLength`). */
  maxLength?: number;
  /**
   * Web only: the `required` attribute. Inside a `Box as='form'` the
   * browser refuses to submit while the field is empty and says so. React
   * Native has no forms: the caller disables its button.
   */
  required?: boolean;
  /** Merged over the field's own classes (see above). */
  className?: string;
}

// The surface is the library's one field surface. The web fades a disabled
// field by its own state; React Native's has a taller touch target.
const BASE = WEB
  ? `min-w-0 ${FIELD_SURFACE} disabled:opacity-50`
  : `min-w-0 ${FIELD_SURFACE} py-1.5`;

const onOff = (value: boolean | undefined) =>
  value === undefined ? undefined : value ? 'on' : 'off';

const HAS_HEIGHT = /(^|\s)(min-)?h-/;
// React Native: about one line of text (20 points) per row, so an empty
// multiline field shows `rows` lines. Written out: the class scanner reads
// whole class names.
const ROWS_MIN_HEIGHT = [
  '',
  'min-h-[20px]',
  'min-h-[40px]',
  'min-h-[60px]',
  'min-h-[80px]',
  'min-h-[100px]',
  'min-h-[120px]',
  'min-h-[140px]',
  'min-h-[160px]',
  'min-h-[180px]',
  'min-h-[200px]',
  'min-h-[220px]',
  'min-h-[240px]',
  'min-h-[260px]',
  'min-h-[280px]',
  'min-h-[300px]',
  'min-h-[320px]',
  'min-h-[340px]',
  'min-h-[360px]',
  'min-h-[380px]',
  'min-h-[400px]',
];

export function Field({
  value,
  onChange,
  onFocus,
  onBlur,
  onSubmit,
  onEscape,
  onKeyDown,
  multiline,
  rows = 2,
  type = 'text',
  placeholder,
  disabled,
  testID,
  'aria-label': ariaLabel,
  title,
  autoFocus,
  focusSignal,
  selectOnFocus,
  spellCheck,
  autoCorrect,
  autoCapitalize,
  enterKeyHint,
  maxLength,
  required,
  className,
}: FieldProps) {
  const field = useRef<InputHandle | null>(null);
  useEffect(() => {
    if (focusSignal === undefined) return;
    // React Native's `selectOnFocus` selects the text as the field takes focus.
    if (WEB) field.current?.select();
    else field.current?.focus();
  }, [focusSignal]);

  const keyDown =
    onKeyDown || onSubmit || onEscape
      ? (e: FieldKeyEvent) => {
          if (WEB) {
            onKeyDown?.(e);
            // Enter while an input method is composing counts too, as it
            // did in the old web library (no composition guard).
            if (e.key === 'Enter' && !multiline) onSubmit?.();
            else if (e.key === 'Escape') onEscape?.();
          } else if (e.key === 'Enter') {
            // The keyboard's action key of a one-line field.
            if (!multiline) {
              onKeyDown?.(e);
              onSubmit?.();
            }
          } else if (e.key === 'Escape') {
            onEscape?.();
          }
        }
      : undefined;

  const date = type === 'date' && !multiline;
  // What both fields take the same way. Web-only attributes are left out on
  // React Native and the other way round, as the two old fields had them.
  const shared = {
    unstyled: true,
    handle: field,
    testID,
    'aria-label': ariaLabel,
    title,
    disabled,
    autoFocus,
    spellCheck,
    autoCorrect: WEB
      ? onOff(autoCorrect)
      : // A date is typed as digits and dashes.
        onOff(date ? false : (autoCorrect ?? spellCheck)),
    autoCapitalize: WEB ? undefined : autoCapitalize,
    selectOnFocus: WEB ? undefined : selectOnFocus,
    maxLength,
    required: WEB ? required : undefined,
    value,
    onFocus: onFocus ? () => onFocus() : undefined,
    onBlur: onBlur ? () => onBlur() : undefined,
    onKeyDown: keyDown,
  };

  if (multiline) {
    return (
      <TextArea
        {...shared}
        rows={rows}
        placeholder={placeholder}
        enterKeyHint={WEB ? enterKeyHint : undefined}
        onChange={onChange}
        className={cn(
          BASE,
          !WEB && disabled && 'opacity-50',
          !WEB && !HAS_HEIGHT.test(className ?? '') && ROWS_MIN_HEIGHT[rows],
          className
        )}
      />
    );
  }
  return (
    <Input
      {...shared}
      // React Native has no date or search field: a plain one, a date with
      // the digits and punctuation keyboard.
      type={WEB || date ? type : 'text'}
      // A date field shows the browser's own format, not a placeholder.
      placeholder={WEB && date ? undefined : placeholder}
      enterKeyHint={enterKeyHint}
      onChange={e => onChange(e.target.value)}
      className={cn(BASE, !WEB && disabled && 'opacity-50', className)}
    />
  );
}

/**
 * A check box whose `testID` is on the check box itself: the contract's
 * `Checkbox native` (the browser's own `<input type="checkbox">` on the web,
 * which the e2e suite checks and unchecks by test id; the drawn box on React
 * Native). With a `label` it is a row: the label is drawn beside the box and
 * a press on it toggles the box. Without one it is the bare box.
 */
export interface CheckProps {
  checked: boolean;
  onChange(checked: boolean): void;
  label?: string;
  disabled?: boolean;
  /** `data-testid` on the web `<input type="checkbox">`, `testID` on the React Native checkbox. */
  testID?: string;
  /** The accessible name of a box without a `label`. */
  'aria-label'?: string;
  /** Web only: the `title` attribute. */
  title?: string;
  /** React Native only: the size of the drawn box. */
  size?: 'sm' | 'md' | 'lg';
  /** Extra classes of the row (layout: `pl-6`); of the box itself when there is no `label`. */
  className?: string;
}

export function Check({
  checked,
  onChange,
  label,
  disabled,
  testID,
  'aria-label': ariaLabel,
  title,
  size,
  className,
}: CheckProps) {
  return (
    <Checkbox
      native
      checked={checked}
      onChange={onChange}
      label={label}
      disabled={disabled}
      testID={testID}
      aria-label={ariaLabel}
      title={title}
      size={size}
      className={className}
    />
  );
}
