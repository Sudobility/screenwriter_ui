import {
  useEditorSelection,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import { IconButton, useModelTick } from '../common';
import { useTexts } from '../host';
import { KeyShortcut } from '../common/KeyShortcut';

/** The scene containing the caret, and whether it is omitted. */
export function currentScene(
  host: ScriptEditorHost,
  elementId: string | undefined
): { id: string; omitted: boolean } | null {
  if (!elementId) return null;
  const scene = host.model.sceneOf(elementId as never);
  return scene ? { id: String(scene.id), omitted: scene.omitted } : null;
}

export interface SceneOmitToggleProps {
  host: ScriptEditorHost;
}

/** Omit / Restore the scene at the caret (`scene.setOmitted`). On the web also Ctrl/Cmd+Alt+O. */
export function SceneOmitToggle({ host }: SceneOmitToggleProps) {
  useModelTick(host);
  const texts = useTexts().sceneOmit;
  const selection = useEditorSelection(host);
  const scene = currentScene(host, selection?.head.elementId);

  const toggle = () => {
    if (!scene) return;
    host.execute(
      [
        {
          id: 'scene.setOmitted',
          params: { scene: scene.id, omitted: !scene.omitted },
        },
      ],
      { kind: 'local-command' }
    );
  };

  return (
    <>
      {/* `code`, not the key's name: Alt+O types a symbol on macOS. */}
      <KeyShortcut keyName='o' mod alt onTrigger={toggle} />
      <IconButton
        icon='eyeSlash'
        label={scene?.omitted ? texts.restore : texts.omit}
        active={scene?.omitted === true}
        // An omitted scene is a warning.
        activeClassName='bg-warning'
        activeIconClassName='text-warning-foreground'
        disabled={!scene}
        testId='omit-toggle'
        keepFocus
        onClick={toggle}
      />
    </>
  );
}
