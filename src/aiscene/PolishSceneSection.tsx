import { useMemo, useState } from 'react';
import { Box, Text } from '@sudobility/ui/components';
import type { ScriptElement } from '@sudobility/screenwriter_types';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  getOwnSkeleton,
  getStages,
  readScene,
  replaceSceneBody,
  runPolishScene,
  skeletonForAi,
  speakersIn,
  stageLabel,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  ChipSelect,
  Section,
  StatusLine,
  useAiActions,
  useModelTick,
} from '../common';
import { useTexts } from '../host';
import { fill } from '../texts';
import {
  ItemList,
  LabeledSelect,
  Muted,
  ScriptElements,
  SecondaryButton,
  Strong,
  WEB,
  fillNodes,
} from './parts';

type Intensity = 'light' | 'medium' | 'bold';

interface Proposal {
  before: ScriptElement[];
  after: ScriptElement[];
  sceneId: string;
}

// React Native spaces a block's label from its box as it does the blocks.
const BLOCK = WEB ? 'flex flex-col' : 'flex flex-col gap-2';

/** "Before" / "After" over a block: small, uppercase, regular weight. */
function BlockLabel({ children }: { children: string }) {
  return (
    <Text color='muted' transform='uppercase' className='text-[10px]'>
      {children}
    </Text>
  );
}

export interface PolishSceneSectionProps {
  host: ScriptEditorHost;
  /** The scene the caret is in. */
  scene: { id: string; heading: string } | null;
}

/**
 * "Polish scene with the characters' skeletons": the current scene goes to
 * the AI with a skeleton for every character who speaks in it, and comes back
 * rewritten (dialogue and action) to fit their personalities. The writer sees
 * before and after and chooses to replace the scene or discard; a scene
 * edited in the meantime is never replaced. A character with life stages
 * chooses which stage's personality applies.
 */
export function PolishSceneSection({ host, scene }: PolishSceneSectionProps) {
  useModelTick(host);
  const texts = useTexts();
  const t = texts.polishScene;
  const ai = useAiActions();
  const [intensity, setIntensity] = useState<Intensity>('medium');
  const [stagePick, setStagePick] = useState<Record<string, string>>({});
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const read = scene ? readScene(host, scene.id) : null;
  const elementCount = read?.elements.length;
  const speakers = useMemo(
    () => (scene ? speakersIn(host, scene.id) : []),
    // Re-read when the scene gains or loses elements.
    [host, scene, elementCount]
  );

  const characters = speakers.map(e => {
    const stages = getStages(e);
    const stage = stages.find(s => s.id === (stagePick[e.id] ?? stages[0]?.id));
    const skeleton = skeletonForAi(
      stages.length > 0 ? (stage?.skeleton ?? {}) : getOwnSkeleton(e)
    );
    return {
      entity: e,
      stages,
      skeleton,
      known: skeleton.age !== 'unspecified' || Object.keys(skeleton).length > 1,
    };
  });
  const blocked =
    !scene ||
    !read ||
    read.elements.length === 0 ||
    read.unsupported > 0 ||
    characters.length === 0;

  const polish = async () => {
    if (!scene || !read) return;
    setNote(null);
    setProposal(null);
    const out = await runPolishScene(
      ai,
      read,
      characters.map(c => ({ name: c.entity.name, skeleton: c.skeleton })),
      intensity
    );
    if (out.status === 'ok') {
      setProposal({
        before: read.elements,
        after: out.result,
        sceneId: scene.id,
      });
    }
  };

  const replace = () => {
    if (!proposal) return;
    const ok = replaceSceneBody(
      host,
      proposal.sceneId,
      proposal.after,
      proposal.before
    );
    setNote(ok ? t.replaced : t.changed);
    setProposal(null);
  };

  const scope = <Strong>{texts.aiScene.currentScene}</Strong>;

  return (
    <Section
      testID='ai-polish-scene-section'
      title={t.heading}
      description={t.blurb}
    >
      <Box testID='ai-polish-scene-scope' className='flex flex-col'>
        {WEB ? (
          <Text size='sm'>
            {scene
              ? fillNodes(t.scopeWithScene, {
                  scope,
                  heading: scene.heading || texts.aiScene.untitledScene,
                })
              : fillNodes(t.scopeNoScene, {
                  scope,
                  hint: <Muted>{texts.aiScene.chooseScene}</Muted>,
                })}
          </Text>
        ) : (
          // React Native: the scope in plain text, or the hint alone.
          <Text className='text-[13px]'>
            {scene
              ? fill(t.scopeWithScene, {
                  scope: texts.aiScene.currentScene,
                  heading: scene.heading || texts.aiScene.untitledScene,
                })
              : texts.aiScene.chooseScene}
          </Text>
        )}
      </Box>

      {scene && characters.length > 0 ? (
        <ItemList testID='ai-scene-characters' className='gap-1'>
          {characters.map(c => (
            <Box
              key={c.entity.id}
              as='li'
              className='flex flex-row flex-wrap items-center gap-2'
            >
              <Text size='xs' weight='medium'>
                {c.entity.name}
              </Text>
              {c.stages.length > 0 ? (
                <ChipSelect
                  className={WEB ? 'w-32' : undefined}
                  triggerClassName='w-full'
                  label={fill(t.ageLabel, { name: c.entity.name })}
                  value={stagePick[c.entity.id] ?? c.stages[0]!.id}
                  onChange={v =>
                    setStagePick(p => ({ ...p, [c.entity.id]: v }))
                  }
                  options={c.stages.map(s => ({
                    value: s.id,
                    label: fill(texts.aiScene.ageOption, {
                      age: stageLabel(s),
                    }),
                  }))}
                />
              ) : null}
              {!c.known ? (
                <Text size='xs' color='warning'>
                  {t.noSkeleton}
                </Text>
              ) : null}
            </Box>
          ))}
        </ItemList>
      ) : null}
      {scene && read && read.unsupported > 0 ? (
        <Box testID='ai-scene-unsupported' className='flex flex-col'>
          <Text size='xs' color='warning'>
            {t.unsupported}
          </Text>
        </Box>
      ) : null}
      {scene && characters.length === 0 ? (
        <Text size='xs' color='muted'>
          {t.noSpeakers}
        </Text>
      ) : null}

      {/* The web puts the choice and the button in one row; React Native stacks them. */}
      <Box
        className={
          WEB ? 'flex flex-row items-end gap-2' : 'flex flex-col gap-2'
        }
      >
        <LabeledSelect
          label={texts.aiScene.intensityLabel}
          ariaLabel={t.intensityAria}
          width='w-28'
          triggerClassName='w-full'
          value={intensity}
          onChange={v => setIntensity(v as Intensity)}
          options={[
            { value: 'light', label: texts.aiScene.intensityLight },
            { value: 'medium', label: texts.aiScene.intensityMedium },
            { value: 'bold', label: texts.aiScene.intensityBold },
          ]}
        />
        <AiRunButton
          testID='ai-polish-scene-button'
          label={t.run}
          busy={ai.busy}
          busyLabel={t.busy}
          disabled={blocked || !ai.available}
          onClick={() => void polish()}
        />
      </Box>
      <AiNotices ai={ai} showCredits showTestBanner={false} />
      {note ? (
        <StatusLine testID='ai-polish-scene-note'>{note}</StatusLine>
      ) : null}

      {proposal ? (
        <Box testID='ai-scene-proposal' className='flex flex-col gap-2'>
          <Box className={BLOCK}>
            <BlockLabel>{t.before}</BlockLabel>
            <Box className='flex flex-col rounded border border-border bg-card p-2'>
              <ScriptElements
                elements={proposal.before}
                testID='ai-scene-before'
              />
            </Box>
          </Box>
          <Box className={BLOCK}>
            <BlockLabel>{t.after}</BlockLabel>
            <Box className='flex flex-col rounded border border-success bg-card p-2'>
              <ScriptElements
                elements={proposal.after}
                testID='ai-scene-after'
              />
            </Box>
          </Box>
          <Box className='flex flex-row gap-2'>
            <AiRunButton
              testID='ai-scene-replace'
              label={t.replace}
              onClick={replace}
            />
            <SecondaryButton
              testID='ai-scene-discard'
              label={texts.aiScene.discard}
              onClick={() => setProposal(null)}
            />
          </Box>
        </Box>
      ) : null}
    </Section>
  );
}
