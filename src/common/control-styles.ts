/**
 * Class names shared by the compact editor-toolbar controls, so they all
 * have ONE height (`h-9`) and corner radius (`rounded`). The contract's
 * `Button` is a 44px touch target, too tall for this dense toolbar, so its
 * controls are `Pressable`s with these classes. Text does not inherit on
 * React Native: a control's label is a `Text` with `TOOLBAR_TEXT`.
 */
import { UI_PLATFORM } from '@sudobility/ui';

/** Base of a compact toolbar control: the shared height, radius and border. */
export const TOOLBAR_CONTROL =
  'flex flex-row items-center justify-center h-9 rounded border border-border px-3';

/** Idle (not pressed) look; append after `TOOLBAR_CONTROL` or `TOOLBAR_ICON`. */
export const TOOLBAR_IDLE = 'bg-card hover:bg-muted';

/** A square icon-only toolbar control (same height and radius; width = height). */
export const TOOLBAR_ICON =
  'relative flex flex-row h-9 w-9 items-center justify-center rounded border border-border';

/** The label inside a `TOOLBAR_CONTROL` (text classes go on the `Text`). */
export const TOOLBAR_TEXT = 'text-sm text-foreground';

/** A filled primary button: the "run" / "apply" action of a section. */
export const BUTTON_PRIMARY =
  'flex flex-row items-center justify-center rounded bg-primary px-3 py-1';

/** A small outlined button: a secondary action. */
export const BUTTON_OUTLINE =
  'flex flex-row items-center justify-center rounded border border-border bg-card px-2 py-1 hover:bg-muted';

// --- Fields (`./Field`) ------------------------------------------------------
// The field brings border, padding and colours; these add what each family
// of fields states on top. Web and React Native differ where their old
// libraries did.
const WEB = UI_PLATFORM === 'web';

/**
 * The surface every text field is drawn on, on both platforms (the `Field`
 * and Smart Paste's box build on it): the border, the padding, the theme's
 * colours for the field, its text and its placeholder.
 */
export const FIELD_SURFACE =
  'rounded border border-border bg-background px-2 py-1 text-foreground placeholder:text-muted-foreground';

/**
 * `autoCorrect` of a `Field` that switches the browser's autocorrect off and
 * leaves React Native's as its `spellCheck` says.
 */
export const FIELD_WEB_NO_AUTOCORRECT: false | undefined = WEB
  ? false
  : undefined;

/** A field of a settings panel (title page, page setup). */
export const FIELD_SETUP = WEB
  ? 'w-full bg-card text-sm font-normal'
  : 'bg-card text-sm';

/** A field of the catalog, the beat board and the skeleton form: full width, with a focus border on the web. */
export const FIELD_INLINE = WEB
  ? 'w-full text-sm outline-none focus:border-primary'
  : 'text-sm';

/** Smart Paste's box: each platform keeps its text size and padding. */
export const FIELD_PASTE = WEB ? 'text-sm' : 'py-1.5 text-[13px]';
