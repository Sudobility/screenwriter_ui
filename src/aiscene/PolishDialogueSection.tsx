import { useState } from 'react';
import { Box, Text } from '@sudobility/ui/components';
import type { EntityView } from '@sudobility/writing_core';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  applyLineEdits,
  dialogueOf,
  getOwnSkeleton,
  getStages,
  runPolishDialogue,
  scenesSpokenIn,
  skeletonForAi,
  stageLabel,
  type DialogueLine,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  Check,
  Section,
  StatusLine,
  WordDiff,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill, plural } from '../texts';
import {
  Card,
  ItemList,
  LabeledSelect,
  SecondaryButton,
  WEB,
  toggled,
} from './parts';

const ALL = 'all';
/** Lines sent in one request. */
const LINES_MAX = 100;

type Intensity = 'light' | 'medium' | 'bold';

interface Proposal {
  line: DialogueLine;
  after: string;
}

export interface PolishDialogueSectionProps {
  host: ScriptEditorHost;
  /** The character whose lines are polished. */
  entity: EntityView;
}

/**
 * "Polish dialogue" for one character: all of their lines (or those in one
 * scene) are sent with their skeleton, and come back reworded to fit the
 * personality. Nothing changes until the writer applies the lines they want,
 * each shown as a before / after diff; a line edited in the meantime is
 * skipped, never overwritten. A character with life stages picks which
 * stage's personality to write as.
 */
export function PolishDialogueSection({
  host,
  entity,
}: PolishDialogueSectionProps) {
  const texts = useTexts();
  const t = texts.polishDialogue;
  const ai = useAiActions();
  const stages = getStages(entity);
  const scenes = scenesSpokenIn(host, entity);
  const [scope, setScope] = useState(ALL);
  const [stageId, setStageId] = useState('');
  const [intensity, setIntensity] = useState<Intensity>('medium');
  const [proposals, setProposals] = useState<Proposal[] | null>(null);
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);

  const lines = dialogueOf(host, entity, scope === ALL ? undefined : scope);
  const usable = lines.slice(0, LINES_MAX);
  const stage = stages.find(s => s.id === (stageId || stages[0]?.id));
  const skeleton = skeletonForAi(
    stages.length > 0 ? (stage?.skeleton ?? {}) : getOwnSkeleton(entity)
  );
  const hasSkeleton =
    skeleton.age !== 'unspecified' || Object.keys(skeleton).length > 1;

  const polish = async () => {
    setNote(null);
    setProposals(null);
    const out = await runPolishDialogue(
      ai,
      entity.name,
      skeleton,
      usable,
      intensity
    );
    if (out.status !== 'ok') return;
    setProposals(out.result);
    setUnticked(new Set());
    if (out.result.length === 0) setNote(t.nothing);
  };

  const chosen = (proposals ?? []).filter(p => !unticked.has(p.line.id));
  const apply = () => {
    const r = applyLineEdits(
      host,
      chosen.map(p => ({ id: p.line.id, before: p.line.text, after: p.after }))
    );
    setNote(
      plural(r.applied.length, t.appliedOne, t.appliedOther) +
        (r.stale.length > 0 ? fill(t.stale, { count: r.stale.length }) : '') +
        texts.aiScene.undoHint
    );
    setProposals(null);
  };

  return (
    <Section
      testID='polish-dialogue'
      title={t.heading}
      description={fill(t.blurb, { name: entity.name })}
    >
      {/* The web lays the choices and the button out in one row; React Native stacks them. */}
      <Box
        className={
          WEB
            ? 'flex flex-row flex-wrap items-end gap-2'
            : 'flex flex-col gap-2'
        }
      >
        {scenes.length > 1 ? (
          <LabeledSelect
            label={t.scopeLabel}
            width='w-56'
            triggerClassName='w-full'
            testID='polish-scope'
            value={scope}
            onChange={setScope}
            options={[
              { value: ALL, label: t.allScenes },
              ...scenes.map(s => ({
                value: s.id,
                label: s.heading || texts.aiScene.untitledScene,
              })),
            ]}
          />
        ) : null}
        {stages.length > 0 ? (
          <LabeledSelect
            label={t.stageLabel}
            width='w-40'
            triggerClassName='w-full'
            testID='polish-stage'
            value={stageId || stages[0]!.id}
            onChange={setStageId}
            options={stages.map(s => ({
              value: s.id,
              label: fill(texts.aiScene.ageOption, { age: stageLabel(s) }),
            }))}
          />
        ) : null}
        <LabeledSelect
          label={texts.aiScene.intensityLabel}
          width='w-32'
          triggerClassName='w-full'
          testID='polish-intensity'
          value={intensity}
          onChange={v => setIntensity(v as Intensity)}
          options={[
            { value: 'light', label: texts.aiScene.intensityLight },
            { value: 'medium', label: texts.aiScene.intensityMedium },
            { value: 'bold', label: texts.aiScene.intensityBold },
          ]}
        />
        <AiRunButton
          testID='polish-dialogue-run'
          variant={WEB ? 'secondary' : 'primary'}
          label={plural(usable.length, t.runOne, t.runOther)}
          busy={ai.busy}
          busyLabel={t.busy}
          disabled={usable.length === 0 || !ai.available}
          onClick={() => void polish()}
        />
      </Box>
      {!hasSkeleton ? (
        <Text size='xs' color='warning'>
          {t.noSkeleton}
        </Text>
      ) : null}
      {usable.length === 0 ? (
        <Text size='xs' color='muted'>
          {fill(t.noDialogue, { name: entity.name })}
        </Text>
      ) : null}
      {lines.length > usable.length ? (
        <Text size='xs' color='muted'>
          {fill(t.truncated, { sent: usable.length, total: lines.length })}
        </Text>
      ) : null}

      <AiNotices ai={ai} showCredits />
      {note ? <StatusLine testID='polish-note'>{note}</StatusLine> : null}

      {proposals && proposals.length > 0 ? (
        <Box testID='polish-proposals' className='flex flex-col gap-2'>
          <ItemList>
            {proposals.map(p => (
              <Card
                key={p.line.id}
                as='li'
                testID='polish-proposal'
                data={{ 'line-id': p.line.id }}
              >
                <Box as='label' className='flex flex-row items-center gap-2'>
                  <Check
                    aria-label={t.applyLine}
                    checked={!unticked.has(p.line.id)}
                    onChange={() => setUnticked(u => toggled(u, p.line.id))}
                  />
                  <DynamicText className='text-xs text-muted-foreground'>
                    {p.line.sceneHeading}
                  </DynamicText>
                </Box>
                <WordDiff before={p.line.text} after={p.after} side='before' />
                <WordDiff before={p.line.text} after={p.after} side='after' />
              </Card>
            ))}
          </ItemList>
          <Box className='flex flex-row gap-2'>
            <AiRunButton
              testID='polish-apply'
              label={plural(chosen.length, t.applyOne, t.applyOther)}
              disabled={chosen.length === 0}
              onClick={apply}
            />
            <SecondaryButton
              testID='polish-discard'
              size='sm'
              label={texts.aiScene.discard}
              onClick={() => setProposals(null)}
            />
          </Box>
        </Box>
      ) : null}
    </Section>
  );
}
