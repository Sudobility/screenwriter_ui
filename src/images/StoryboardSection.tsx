import { useEffect, useState } from 'react';
import { Box, Text } from '@sudobility/ui/components';
import {
  applyShotStoryboard,
  cameraNote,
  getShotStoryboard,
  readSceneForShots,
  runStoryboardFromShot,
  shotsForScene,
  useScreenwriter,
  type ShotView,
  type StoryboardScene,
} from '@sudobility/screenwriter_lib';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  AiNotices,
  AiRunButton,
  OutlineButton,
  Section,
  StatusLine,
  useAiActions,
  useModelTick,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill, plural } from '../texts';
import { DescriptionField, TextLink, WEB } from './sheet-parts';

type ShotStatus = 'idle' | 'busy' | 'done' | 'error';

export interface StoryboardSectionProps {
  host: ScriptEditorHost;
  documentId: string;
  scene: { id: string; heading: string } | null;
  onView?(sceneId: string): void;
}

/** The caption a shot's storyboard gets when the shot has no label (stored in the document, not a UI text). */
export const shotCaption = (shot: ShotView) =>
  shot.label || `Shot ${shot.number}`;

/**
 * The AI "Generate storyboard" options screen. Storyboards are per SHOT: the scene must have shots first (use
 * "Break scene into shots" or the script toolbar). For each shot the AI proposes line-art frames (one per fixed
 * camera, more when the camera moves) and draws them; frames REPLACE any existing storyboard for that shot.
 */
export function StoryboardSection({
  host,
  documentId,
  scene,
  onView,
}: StoryboardSectionProps) {
  useModelTick(host);
  const t = useTexts().storyboardSection;
  const sw = useScreenwriter();
  const ai = useAiActions();
  const [instructions, setInstructions] = useState('');
  const [status, setStatus] = useState<Record<string, ShotStatus>>({});
  const [error, setError] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);

  const sceneId = scene?.id ?? null;
  const shots = sceneId ? shotsForScene(host, sceneId) : [];

  useEffect(() => {
    setStatus({});
    setError(null);
  }, [sceneId]);

  const anyBusy =
    ai.busy || runningAll || Object.values(status).some(s => s === 'busy');

  const boardShot = async (
    shot: ShotView,
    sceneCtx: StoryboardScene
  ): Promise<boolean> => {
    setStatus(cur => ({ ...cur, [shot.id]: 'busy' }));
    try {
      const out = await runStoryboardFromShot(
        ai,
        shot,
        sceneCtx,
        instructions.trim() || undefined
      );
      if (out.status !== 'ok') {
        setStatus(cur => ({ ...cur, [shot.id]: 'idle' }));
        return false; // consent needed, or an error surfaced by AiNotices
      }
      await applyShotStoryboard(
        sw,
        host,
        documentId,
        shot.id,
        shotCaption(shot),
        out.result,
        sceneCtx,
        instructions.trim() || undefined
      );
      setStatus(cur => ({ ...cur, [shot.id]: 'done' }));
      return true;
    } catch (e) {
      setStatus(cur => ({ ...cur, [shot.id]: 'error' }));
      setError(e instanceof Error && e.message ? e.message : t.error);
      return false;
    }
  };

  const sceneContext = (): StoryboardScene | null => {
    if (!sceneId) return null;
    const read = readSceneForShots(host, sceneId);
    return read
      ? { heading: read.heading || undefined, elements: read.elements }
      : null;
  };

  const generateOne = async (shot: ShotView) => {
    const ctx = sceneContext();
    if (!ctx) return;
    setError(null);
    await boardShot(shot, ctx);
  };

  const generateAll = async () => {
    const ctx = sceneContext();
    if (!ctx) return;
    setError(null);
    setRunningAll(true);
    try {
      for (const shot of shots) {
        if (status[shot.id] === 'done') continue;
        const ok = await boardShot(shot, ctx);
        if (!ok && !ai.available) break; // stop on a hard stop (consent/unavailable)
      }
    } finally {
      setRunningAll(false);
    }
  };

  const doneCount = Object.values(status).filter(s => s === 'done').length;
  const canView =
    !!onView &&
    !!sceneId &&
    (doneCount > 0 ||
      shots.some(s => (getShotStoryboard(host, s.id)?.images.length ?? 0) > 0));

  return (
    <Section
      testID='ai-storyboard-section'
      title={t.heading}
      description={t.blurb}
      className='gap-3'
    >
      <DynamicText
        as='p'
        testID='ai-storyboard-scope'
        className={
          WEB ? 'text-sm text-foreground' : 'text-[13px] text-foreground'
        }
      >
        {t.scene}{' '}
        {scene ? (
          <DynamicText
            as='strong'
            className={WEB ? undefined : 'font-semibold text-foreground'}
          >
            {scene.heading || t.untitledScene}
          </DynamicText>
        ) : (
          <DynamicText className={WEB ? 'text-muted-foreground' : undefined}>
            {t.noScene}
          </DynamicText>
        )}
      </DynamicText>

      {scene && shots.length === 0 ? (
        <DynamicText
          as='p'
          testID='ai-storyboard-needs-shots'
          className={
            WEB
              ? 'rounded border border-warning bg-warning/10 p-2 text-xs text-warning'
              : 'rounded-md border border-warning bg-warning/10 p-2 text-xs text-warning'
          }
        >
          {t.needsShots}
        </DynamicText>
      ) : null}

      {shots.length > 0 ? (
        <>
          <DescriptionField
            testID='ai-storyboard-instructions'
            look='panel'
            rows={2}
            label={t.instructions}
            value={instructions}
            onChange={setInstructions}
            placeholder={t.instructionsPlaceholder}
            disabled={anyBusy}
          />

          <Box
            as='ul'
            testID='ai-storyboard-shots'
            className='flex flex-col gap-2'
          >
            {shots.map(shot => {
              const st = status[shot.id] ?? 'idle';
              const existing =
                getShotStoryboard(host, shot.id)?.images.length ?? 0;
              const camera = cameraNote(shot.camera);
              return (
                <Box
                  as='li'
                  key={shot.id}
                  testID='ai-storyboard-shot'
                  data={{ status: st }}
                  className={
                    WEB
                      ? 'flex flex-col gap-1 rounded border border-border bg-card p-2'
                      : 'flex flex-col gap-1 rounded-md border border-border bg-card p-2'
                  }
                >
                  <Box className='flex flex-row items-center gap-2'>
                    <DynamicText className='text-[10px] font-semibold uppercase text-muted-foreground'>
                      {fill(t.shot, { number: shot.number })}
                    </DynamicText>
                    <Box className='flex min-w-0 flex-1 flex-col'>
                      <Text size='xs' numberOfLines={1}>
                        {shot.label || shot.description || t.untitledShot}
                      </Text>
                    </Box>
                    {existing > 0 && st !== 'done' ? (
                      <DynamicText className='text-[10px] text-muted-foreground'>
                        {plural(existing, t.framesOne, t.framesOther)}
                      </DynamicText>
                    ) : null}
                    {st === 'done' ? (
                      <DynamicText
                        testID='ai-storyboard-shot-done'
                        className='text-[10px] font-medium text-success'
                      >
                        {t.drawn}
                      </DynamicText>
                    ) : null}
                    {st === 'error' ? (
                      <DynamicText className='text-[10px] font-medium text-destructive'>
                        {t.failed}
                      </DynamicText>
                    ) : null}
                    {WEB ? (
                      <OutlineButton
                        testID='ai-storyboard-shot-generate'
                        disabled={anyBusy || !ai.available}
                        onClick={() => void generateOne(shot)}
                        label={
                          st === 'busy'
                            ? t.busy
                            : existing > 0 || st === 'done'
                              ? t.again
                              : t.generate
                        }
                      />
                    ) : (
                      // React Native: its outlined "run" button (14pt text, a larger press area).
                      <AiRunButton
                        testID='ai-storyboard-shot-generate'
                        variant='secondary'
                        className='px-3 py-1.5'
                        busy={st === 'busy'}
                        busyLabel={t.busy}
                        disabled={anyBusy || !ai.available}
                        onClick={() => void generateOne(shot)}
                        label={
                          existing > 0 || st === 'done' ? t.again : t.generate
                        }
                      />
                    )}
                  </Box>
                  {camera ? (
                    <DynamicText
                      as='p'
                      className='text-[10px] text-muted-foreground'
                    >
                      {fill(t.camera, { note: camera })}
                    </DynamicText>
                  ) : null}
                </Box>
              );
            })}
          </Box>

          <AiRunButton
            testID='ai-storyboard-generate-all'
            // The web's button is as wide as its label; React Native's fills the column.
            className={WEB ? 'self-start' : 'py-1.5'}
            busy={WEB ? undefined : runningAll}
            busyLabel={t.generating}
            disabled={anyBusy || !ai.available}
            onClick={() => void generateAll()}
            label={
              runningAll
                ? t.generating
                : doneCount > 0
                  ? t.generateRemaining
                  : t.generateAll
            }
          />
        </>
      ) : null}

      {canView ? (
        <DynamicText
          as='p'
          testID='ai-storyboard-done'
          className='text-xs text-success'
        >
          {doneCount > 0
            ? `${plural(doneCount, t.boardedOne, t.boardedOther)} `
            : ''}
          <TextLink
            testID='ai-storyboard-view'
            onClick={() => onView?.(sceneId!)}
            className={
              WEB
                ? 'font-medium underline hover:opacity-80'
                : 'text-xs font-medium text-success underline'
            }
          >
            {t.view}
          </TextLink>
        </DynamicText>
      ) : null}
      {error ? (
        <StatusLine testID='ai-storyboard-error' tone='error'>
          {error}
        </StatusLine>
      ) : null}
      <AiNotices ai={ai} showCredits showTestBanner={false} />
    </Section>
  );
}
