import { UI_PLATFORM } from '@sudobility/ui';
import {
  useEditorSelection,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import { IconButton, useModelTick } from '../common';
import { useTexts } from '../host';
import { KeyShortcut } from '../common/KeyShortcut';

const SPEECH_ROLES = new Set([
  'character',
  'parenthetical',
  'dialogue',
  'lyrics',
]);

/** Why dual dialogue cannot be toggled at the caret. */
export type DualUnavailableReason =
  'needCaret' | 'needBlockBefore' | 'needBlockRightBefore';

export type DualState =
  | { kind: 'off' }
  | { kind: 'on' }
  | {
      kind: 'unavailable';
      /** The reason in English (the toggle shows the host's text for `reason`). */
      why: string;
      reason: DualUnavailableReason;
    };

const WHY: Record<DualUnavailableReason, string> = {
  needCaret: 'Put the caret in a dialogue block',
  needBlockBefore: 'Dual dialogue needs a dialogue block before this one',
  needBlockRightBefore:
    'Dual dialogue needs a dialogue block right before this one',
};

const unavailable = (reason: DualUnavailableReason): DualState => ({
  kind: 'unavailable',
  why: WHY[reason],
  reason,
});

/** Is the element at the caret in a dual pair (`on`), or could `dual.make` pair it with the block before it (`off`)? */
export function dualStateOf(
  host: ScriptEditorHost,
  elementId: string | undefined
): DualState {
  const model = host.model;
  const el = elementId ? model.element(elementId as never) : undefined;
  if (!el) return unavailable('needCaret');
  if (el.dual) return { kind: 'on' };
  const role = model.resolveStyle(el.id).role;
  if (!SPEECH_ROLES.has(role)) return unavailable('needCaret');
  // Walk to this block's cue, then require a dialogue block (cue plus speech) right before it.
  const all = model.elements();
  let i = model.indexOf(el.id);
  while (i >= 0 && model.resolveStyle(all[i]!.id).role !== 'character') {
    if (!SPEECH_ROLES.has(model.resolveStyle(all[i]!.id).role))
      return unavailable('needCaret');
    i--;
  }
  if (i <= 0) return unavailable('needBlockBefore');
  const before = all[i - 1]!;
  if (!SPEECH_ROLES.has(model.resolveStyle(before.id).role))
    return unavailable('needBlockRightBefore');
  return { kind: 'off' };
}

export interface DualDialogueToggleProps {
  host: ScriptEditorHost;
}

/**
 * Toggles dual dialogue for the block at the caret (`dual.make` pairs it
 * with the previous block, `dual.clear` unpairs). On the web also
 * Ctrl/Cmd+Alt+D.
 */
export function DualDialogueToggle({ host }: DualDialogueToggleProps) {
  useModelTick(host);
  const texts = useTexts().dualDialogue;
  const selection = useEditorSelection(host);
  const elementId = selection?.head.elementId;
  const state = dualStateOf(host, elementId);

  const toggle = () => {
    if (!elementId || state.kind === 'unavailable') return;
    host.execute(
      [
        {
          id: state.kind === 'on' ? 'dual.clear' : 'dual.make',
          params: { element: elementId },
        },
      ],
      { kind: 'local-command' }
    );
  };

  return (
    <>
      {/* `code`, not the key's name: Alt+D types a symbol on macOS. */}
      <KeyShortcut keyName='d' mod alt onTrigger={toggle} />
      <IconButton
        icon='viewColumns'
        label={
          state.kind === 'unavailable'
            ? texts[state.reason]
            : UI_PLATFORM === 'web'
              ? texts.labelWithShortcut
              : texts.label
        }
        active={state.kind === 'on'}
        // On is the theme's selected surface (accent), not the primary of the
        // toggles that change the script's state for good.
        activeClassName='bg-accent'
        activeIconClassName='text-accent-foreground'
        disabled={state.kind === 'unavailable'}
        testId='dual-toggle'
        // Keep the caret in the editor: a press must not move the selection.
        keepFocus
        onClick={toggle}
      />
    </>
  );
}
