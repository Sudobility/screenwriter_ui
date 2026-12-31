import { useState } from 'react';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  insertShotsIntoScene,
  shotsForScene,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  Section,
  StatusLine,
  useAiActions,
  useModelTick,
} from '../common';
import { useTexts } from '../host';
import { fill, plural } from '../texts';
import { LabeledSelect, Muted, RUN_BUTTON, SceneLine, WEB } from './parts';

export interface InsertShotsSectionProps {
  host: ScriptEditorHost;
  /** The scene the caret is in. */
  scene: { id: string; heading: string } | null;
  /** Called with the scene after shots went into it (current-scene scope only). */
  onJumpTo?(sceneId: string): void;
}

/**
 * AI action: break scenes into shooting-script SHOTs. The scope is the
 * current scene or the whole script. For each scene the model proposes shots,
 * which are inserted as `shot`-role elements plus linked shot records. Scenes
 * that already have shots are skipped in whole-script mode.
 */
export function InsertShotsSection({
  host,
  scene,
  onJumpTo,
}: InsertShotsSectionProps) {
  useModelTick(host);
  const t = useTexts().insertShots;
  const ai = useAiActions();
  const [scope, setScope] = useState<'scene' | 'script'>('scene');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      if (scope === 'scene') {
        if (!scene) return;
        const n = await insertShotsIntoScene(ai, host, scene.id);
        setResult(
          n > 0 ? plural(n, t.insertedOne, t.insertedOther) : t.insertedNone
        );
        if (n > 0) onJumpTo?.(scene.id);
      } else {
        const targets = host.model
          .scenes()
          .filter(s => shotsForScene(host, String(s.id)).length === 0)
          .map(s => String(s.id));
        setProgress({ done: 0, total: targets.length });
        let total = 0;
        for (let i = 0; i < targets.length; i++) {
          total += await insertShotsIntoScene(ai, host, targets[i]!);
          setProgress({ done: i + 1, total: targets.length });
          if (!ai.available) break;
        }
        setResult(
          plural(targets.length, t.acrossScenesOne, t.acrossScenesOther, {
            shots: plural(total, t.acrossShotsOne, t.acrossShotsOther),
          })
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t.failed);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const working = busy || ai.busy;
  const existing = scene ? shotsForScene(host, scene.id).length : 0;

  return (
    <Section
      testID='ai-insert-shots-section'
      title={t.heading}
      description={t.blurb}
    >
      <LabeledSelect
        label={t.scopeLabel}
        testID='ai-insert-shots-scope'
        value={scope}
        onChange={v => setScope(v as 'scene' | 'script')}
        disabled={working}
        options={[
          // The web's menu greys the scene out while the caret is in none.
          { value: 'scene', label: t.scopeScene, disabled: WEB && !scene },
          { value: 'script', label: t.scopeScript },
        ]}
      />
      {scope === 'scene' ? (
        <SceneLine text={t.scene} scene={scene}>
          {scene && existing > 0 ? (
            <Muted size='xs'>
              {plural(existing, t.existingOne, t.existingOther)}
            </Muted>
          ) : null}
        </SceneLine>
      ) : null}
      <AiRunButton
        testID='ai-insert-shots-run'
        className={RUN_BUTTON}
        label={scope === 'scene' ? t.runScene : t.runScript}
        busy={working}
        busyLabel={t.working}
        disabled={!ai.available || (scope === 'scene' && !scene)}
        onClick={() => void run()}
      />
      {progress ? (
        <StatusLine testID='ai-insert-shots-progress'>
          {fill(t.progress, progress)}
        </StatusLine>
      ) : null}
      {result ? (
        <StatusLine testID='ai-insert-shots-result' tone='success'>
          {result}
        </StatusLine>
      ) : null}
      {error ? <StatusLine tone='error'>{error}</StatusLine> : null}
      <AiNotices ai={ai} showCredits showTestBanner={false} />
    </Section>
  );
}
