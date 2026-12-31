import { useState } from 'react';
import { Text, Box } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import { assignBeatToScene, beatsList } from '@sudobility/screenwriter_lib';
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
import { LabeledSelect, RUN_BUTTON, SceneLine, WEB } from './parts';

export interface AssignBeatSectionProps {
  host: ScriptEditorHost;
  /** The scene the caret is in. */
  scene: { id: string; heading: string } | null;
}

/**
 * AI action: assign scenes to beats. The writer picks the scope (the current
 * scene, or the whole script); the model is given the scene(s) and the beat
 * list and returns, per scene, the best beat, which is written with
 * `scene.setBeat`. Needs beats to exist and the script to have scenes.
 */
export function AssignBeatSection({ host, scene }: AssignBeatSectionProps) {
  useModelTick(host);
  const t = useTexts().assignBeat;
  const ai = useAiActions();
  const [scope, setScope] = useState<'scene' | 'script'>('scene');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const beats = beatsList(host);

  const run = async () => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      if (scope === 'scene') {
        if (!scene) return;
        const ok = await assignBeatToScene(ai, host, scene.id);
        if (ok) {
          const b = host.model.scene(scene.id as never)?.beatId;
          const match = b ? beats.find(x => x.id === String(b)) : null;
          setResult(
            match ? fill(t.assignedOne, { title: match.title }) : t.noFit
          );
        }
      } else {
        const scenes = host.model.scenes().map(s => String(s.id));
        setProgress({ done: 0, total: scenes.length });
        let assigned = 0;
        for (let i = 0; i < scenes.length; i++) {
          const ok = await assignBeatToScene(ai, host, scenes[i]!);
          if (ok) assigned++;
          setProgress({ done: i + 1, total: scenes.length });
          if (!ai.available) break;
        }
        setResult(fill(t.assignedMany, { assigned, total: scenes.length }));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t.failed);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const working = busy || ai.busy;

  return (
    <Section
      testID='ai-assign-beat-section'
      title={t.heading}
      description={t.blurb}
    >
      {beats.length === 0 ? (
        <Box
          testID='ai-assign-beat-no-beats'
          className='flex flex-col rounded border border-warning bg-warning/10 p-2'
        >
          <Text size='xs' color='warning'>
            {t.noBeats}
          </Text>
        </Box>
      ) : (
        <>
          <Text size='xs' color='muted'>
            {plural(beats.length, t.availableOne, t.availableOther)}
          </Text>
          <LabeledSelect
            label={t.scopeLabel}
            testID='ai-assign-beat-scope'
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
            <SceneLine text={t.scene} scene={scene} />
          ) : null}
          <AiRunButton
            testID='ai-assign-beat-run'
            className={RUN_BUTTON}
            label={scope === 'scene' ? t.runScene : t.runScript}
            busy={working}
            busyLabel={t.assigning}
            disabled={!ai.available || (scope === 'scene' && !scene)}
            onClick={() => void run()}
          />
          {progress ? (
            <StatusLine testID='ai-assign-beat-progress'>
              {fill(t.progress, progress)}
            </StatusLine>
          ) : null}
          {result ? (
            <StatusLine testID='ai-assign-beat-result' tone='success'>
              {result}
            </StatusLine>
          ) : null}
        </>
      )}
      {error ? <StatusLine tone='error'>{error}</StatusLine> : null}
      <AiNotices ai={ai} showCredits showTestBanner={false} />
    </Section>
  );
}
