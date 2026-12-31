import { insertShot, shotStyleId } from '@sudobility/screenwriter_lib';
import {
  useEditorSelection,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import { IconButton, useModelTick } from '../common';
import { useTexts } from '../host';

export interface InsertShotButtonProps {
  host: ScriptEditorHost;
}

/**
 * Script-toolbar action: insert a SHOT heading at the caret. Adds a
 * `shot`-role element (empty, for the writer to type the heading) plus a
 * linked shot record, so the shot can be storyboarded. Disabled if the caret
 * is not in a scene or the template has no shot style.
 */
export function InsertShotButton({ host }: InsertShotButtonProps) {
  useModelTick(host);
  const texts = useTexts().insertShot;
  const selection = useEditorSelection(host);
  const caretId = selection?.head.elementId
    ? String(selection.head.elementId)
    : null;
  const scene = caretId ? host.model.sceneOf(caretId as never) : null;
  const canInsert = !!scene && !!caretId && !!shotStyleId(host);

  const insert = () => {
    if (!scene || !caretId) return;
    // After the caret line (the heading itself when the caret is on it).
    insertShot(host, String(scene.id), caretId, { label: '' });
  };

  return (
    <IconButton
      icon='film'
      label={texts.label}
      disabled={!canInsert}
      testId='insert-shot'
      keepFocus
      onClick={insert}
    />
  );
}
