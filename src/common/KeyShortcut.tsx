import { Fragment } from 'react';
import { useKeyboardShortcut } from '@sudobility/ui/components';

/** What `onTrigger` receives: the only fact about the key press a caller needs. */
export interface KeyShortcutEvent {
  /** Shift was held (e.g. Cmd/Ctrl+G is "next", with Shift "previous"). */
  shiftKey: boolean;
}

/**
 * A window-wide keyboard shortcut. Renders nothing. It is the contract's
 * `useKeyboardShortcut`: a `keydown` listener on the web, and on React
 * Native the keys an app's `KeyboardShortcutRoot` receives (macOS and
 * Windows; a phone has no such keys, and the action stays on its button).
 * The shortcut also runs while a text field or the editor has the focus,
 * and the platform's own action for the key does not.
 *
 * Each of `mod`, `alt` and `shift` is three-valued: `true` = must be held,
 * `false` = must not be held, left out = does not matter. `mod` is Ctrl or
 * Cmd, either one on every platform.
 *
 *     <KeyShortcut keyName='o' mod alt onTrigger={toggle} />          // Ctrl/Cmd+Alt+O
 *     <KeyShortcut keyName='f' mod alt={false} onTrigger={open} />    // Ctrl/Cmd+F
 *     <KeyShortcut keyName='g' mod alt={false} onTrigger={e => (e.shiftKey ? prev() : next())} />
 *     <KeyShortcut keyName='F3' onTrigger={e => (e.shiftKey ? prev() : next())} />
 */
export interface KeyShortcutProps {
  /**
   * The key: a letter, or a name as `KeyboardEvent.key` (`'F3'`, `'Escape'`).
   * A letter also matches by its physical key when the character typed is
   * another one (Alt+O types a symbol on macOS).
   */
  keyName: string;
  /** Ctrl or Cmd (either one). */
  mod?: boolean;
  /** Alt / Option. */
  alt?: boolean;
  /** Shift. Leave it out and read `e.shiftKey` when both directions are handled. */
  shift?: boolean;
  /** Stops listening without unmounting. */
  disabled?: boolean;
  /** Called on a match. The latest function is always the one called. */
  onTrigger(e: KeyShortcutEvent): void;
}

/**
 * The combinations of the contract's hook that the props stand for. The hook
 * matches the modifiers exactly, so "does not matter" is one combination with
 * the modifier and one without, and "Ctrl or Cmd" is one of each.
 */
export function shortcutCombos({
  keyName,
  mod,
  alt,
  shift,
}: Pick<KeyShortcutProps, 'keyName' | 'mod' | 'alt' | 'shift'>): string[] {
  const mods =
    mod === true
      ? ['ctrl+', 'meta+']
      : mod === false
        ? ['']
        : ['', 'ctrl+', 'meta+'];
  const either = (want: boolean | undefined, name: string) =>
    want === true ? [name] : want === false ? [''] : ['', name];
  const combos: string[] = [];
  for (const m of mods)
    for (const a of either(alt, 'alt+'))
      for (const s of either(shift, 'shift+'))
        combos.push(`${m}${a}${s}${keyName}`);
  return combos;
}

function Combo({
  combo,
  disabled,
  onTrigger,
}: {
  combo: string;
  disabled: boolean;
  onTrigger(e: KeyShortcutEvent): void;
}) {
  useKeyboardShortcut(combo, e => onTrigger({ shiftKey: e.shiftKey }), {
    enabled: !disabled,
    allowInInputs: true,
  });
  return null;
}

export function KeyShortcut({
  disabled = false,
  onTrigger,
  ...keys
}: KeyShortcutProps) {
  return (
    <Fragment>
      {shortcutCombos(keys).map(combo => (
        <Combo
          key={combo}
          combo={combo}
          disabled={disabled}
          onTrigger={onTrigger}
        />
      ))}
    </Fragment>
  );
}
