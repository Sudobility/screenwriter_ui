// The `common` area: what every other area builds on. One line per export.

// --- Buttons and chrome -----------------------------------------------------
/** Square icon-only toolbar button with tooltip. Props: icon (component or icon NAME), label, onClick, active, activeClassName, activeIconClassName, onMouseDown (web only), disabled, testId, badge. */
export { IconButton, type IconButtonProps } from './IconButton';
/** A side panel's chrome: title bar with Close (`panel-close`) over a scrolling body. Props: title, subtitle, onClose, testId, ariaLabel, closeLabel, bodyClassName, children. */
export { PanelFrame, type PanelFrameProps } from './PanelFrame';
/** Filled "run this AI action" / "Apply" button with a busy state. Props: label, onClick, busy, busyLabel, disabled, variant ('primary'|'secondary'), size ('xs'|'sm'), testID, className. */
export { AiRunButton, type AiRunButtonProps } from './AiRunButton';
/** Small outlined secondary button. Props: label, onClick, disabled, size ('xs'|'sm'), testID, className. */
export { OutlineButton, type OutlineButtonProps } from './AiRunButton';
/** Pick one of a short list: a dropdown on web, a row of chips on React Native. Props: options (string | {value,label})[], value, onChange(value), disabled, label, testID, as ('menu'|'chips'), className. */
export {
  ChipSelect,
  type ChipSelectProps,
  type ChipOption,
} from './ChipSelect';

// --- Section building blocks ------------------------------------------------
/** A titled block of a panel (old `<section className="space-y-2" data-testid>` + h3 + p). Props: testID, title, description, className, children. */
export { Section, type SectionProps } from './Section';
/** The small uppercase muted heading of a section (old `<h3 className="text-xs font-semibold uppercase …">`). Props: children, className. */
export { SectionHeading, type SectionHeadingProps } from './Section';
/** One small feedback line with a test id (old `<p className="text-xs …" data-testid>`). Props: testID, tone ('muted'|'error'|'success'), data, className, children. */
export { StatusLine, type StatusLineProps } from './Section';

// --- AI ---------------------------------------------------------------------
/** The status lines of every AI action: test banner, unavailable, consent, error, credits. Props: ai, showCredits, showTestBanner. */
export { AiNotices, type AiNoticesProps } from './AiNotices';
/** One side of a word-level before/after diff (`ai-diff-before` / `ai-diff-after`). Props: before, after, side. */
export { WordDiff, type WordDiffProps } from './WordDiff';
/** `useAiActions()`: the AI-action engine of screenwriter_lib, wired to the credit paywall. `explainAiError(e)`: plain text for a failed action. */
export { useAiActions, explainAiError, type AiActions } from './useAiActions';
/** The paywall seam: the app mounts `<CreditPaywallProvider value={{ openPaywall, closePaywall }}>`; `useCreditPaywall()` reads it (no-ops without a provider). */
export {
  CreditPaywallProvider,
  useCreditPaywall,
  type CreditPaywallContextValue,
} from './CreditPaywall';

// --- Hooks and class names --------------------------------------------------
/** `useModelTick(host)`: re-renders when the host's document changes; read `host.model` during render. */
export { useModelTick } from './useModelTick';
/** Class names of the compact toolbar controls (h-9, one radius) and of the two button looks; text classes go on the `Text` (`TOOLBAR_TEXT`). */
export {
  TOOLBAR_CONTROL,
  TOOLBAR_IDLE,
  TOOLBAR_ICON,
  TOOLBAR_TEXT,
  BUTTON_PRIMARY,
  BUTTON_OUTLINE,
  FIELD_WEB_NO_AUTOCORRECT,
  FIELD_SETUP,
  FIELD_INLINE,
} from './control-styles';

// --- Leaves an app page can use too ------------------------------------------
/** Renders nothing: a window-wide keyboard shortcut (the contract's `useKeyboardShortcut`; on React Native the keys of the app's `KeyboardShortcutRoot`, macOS and Windows). Props: keyName, mod, alt, shift (true = held, false = not held, omitted = either), disabled, onTrigger({ shiftKey }). */
export { KeyShortcut, shortcutCombos } from './KeyShortcut';
export type { KeyShortcutProps, KeyShortcutEvent } from './KeyShortcut';
/** `DynamicText`: a run of text whose classes are its whole look (an element with a test id on the web, inline text on React Native). Props: className, children, color (data), testID, as, title, data, numberOfLines, role, aria-label, aria-hidden. */
export { DynamicText } from './DynamicText';
export type { DynamicTextProps, DynamicTextElement } from './DynamicText';
/** `Field`: the library's text field (the contract's `Input` / `TextArea` without their look) with its `testID` on the field itself. Props: value, onChange(text), onFocus, onBlur, onSubmit, onEscape, onKeyDown, multiline, rows, type ('text'|'date'|'search'), placeholder, disabled, testID, aria-label, title (web), autoFocus, focusSignal, selectOnFocus (RN), spellCheck, autoCorrect, autoCapitalize (RN), enterKeyHint, className (merged over the field's own). `Check`: the contract's `Checkbox native`, its `testID` on the box. Props: checked, onChange(checked), label, disabled, testID, aria-label, title (web), size (RN), className. */
export { Field, Check } from './Field';
export type { FieldProps, FieldKeyEvent, CheckProps } from './Field';
