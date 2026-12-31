import { useState } from 'react';
import { Box, FormModal } from '@sudobility/ui/components';
import {
  applyShotStoryboard,
  readSceneForShots,
  runStoryboardFromShot,
  shotsForScene,
  useScreenwriter,
  type StoryboardScene,
} from '@sudobility/screenwriter_lib';
import {
  useEditorSelection,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import {
  AiNotices,
  AiRunButton,
  IconButton,
  useAiActions,
  useModelTick,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { plural } from '../texts';
import { DescriptionField, WEB } from './sheet-parts';
import { shotCaption } from './StoryboardSection';

export interface GenerateStoryboardButtonProps {
  host: ScriptEditorHost;
  documentId: string;
  onGenerated?(sceneId: string): void;
}

/**
 * Script-toolbar action: generate line-art storyboards for every SHOT in the scene at the caret. The scene must have
 * shots first (break it into shots with the AI action or the toolbar); the dialog says so when it has none. Generating
 * replaces each shot's existing storyboard.
 */
export function GenerateStoryboardButton({
  host,
  documentId,
  onGenerated,
}: GenerateStoryboardButtonProps) {
  useModelTick(host);
  const t = useTexts().generateStoryboard;
  const sw = useScreenwriter();
  const ai = useAiActions();
  const selection = useEditorSelection(host);
  const scene = selection?.head.elementId
    ? host.model.sceneOf(selection.head.elementId as never)
    : null;
  const sceneId = scene ? String(scene.id) : null;
  const [open, setOpen] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [busy, setBusy] = useState(false);
  const shots = sceneId ? shotsForScene(host, sceneId) : [];

  const run = async () => {
    if (!sceneId) return;
    const read = readSceneForShots(host, sceneId);
    if (!read) return;
    setBusy(true);
    try {
      const ctx: StoryboardScene = {
        heading: read.heading || undefined,
        elements: read.elements,
      };
      const trimmed = instructions.trim() || undefined;
      for (const shot of shots) {
        const out = await runStoryboardFromShot(ai, shot, ctx, trimmed);
        if (out.status !== 'ok') return; // consent needed or an error surfaced by AiNotices
        await applyShotStoryboard(
          sw,
          host,
          documentId,
          shot.id,
          shotCaption(shot),
          out.result,
          ctx,
          trimmed
        );
      }
      setOpen(false);
      setInstructions('');
      onGenerated?.(sceneId);
    } finally {
      setBusy(false);
    }
  };

  const working = busy || ai.busy;
  return (
    <>
      <IconButton
        icon='squares2X2'
        label={t.action}
        disabled={!sceneId}
        testId='generate-storyboard'
        keepFocus
        onClick={() => setOpen(true)}
      />
      <FormModal
        open={open}
        title={t.title}
        onClose={() => {
          if (!working) setOpen(false);
        }}
        // React Native's dialog has the action in its footer; the web's has
        // its own button at the end of the body.
        actions={
          WEB
            ? []
            : [
                {
                  label: t.generate,
                  loadingLabel: t.generating,
                  onClick: () => void run(),
                  loading: working,
                  disabled:
                    working || !sceneId || shots.length === 0 || !ai.available,
                  variant: 'primary',
                },
              ]
        }
      >
        <Box
          className={WEB ? 'flex flex-col gap-3' : 'flex flex-col gap-3 p-1'}
        >
          <DynamicText
            as='p'
            className={
              WEB ? 'text-sm text-foreground' : 'text-[13px] text-foreground'
            }
          >
            {t.scene}{' '}
            <DynamicText
              as='strong'
              className={WEB ? undefined : 'font-semibold text-foreground'}
            >
              {scene?.headingText || t.untitled}
            </DynamicText>
          </DynamicText>
          {shots.length === 0 ? (
            <DynamicText
              as='p'
              testID='generate-storyboard-needs-shots'
              className={
                WEB ? 'text-sm text-warning' : 'text-[13px] text-warning'
              }
            >
              {t.needsShots}
            </DynamicText>
          ) : (
            <>
              <DynamicText
                as='p'
                className={
                  WEB
                    ? 'text-sm text-muted-foreground'
                    : 'text-[13px] text-muted-foreground'
                }
              >
                {plural(shots.length, t.willBoardOne, t.willBoardOther)}
              </DynamicText>
              <DescriptionField
                testID='generate-storyboard-instructions'
                label={t.instructions}
                value={instructions}
                onChange={setInstructions}
                placeholder={t.instructionsPlaceholder}
              />
            </>
          )}
          {WEB ? (
            <Box className='flex flex-row justify-end'>
              <AiRunButton
                testID='generate-storyboard-run'
                className='py-1.5'
                label={t.generate}
                busy={working}
                busyLabel={t.generating}
                disabled={!sceneId || shots.length === 0 || !ai.available}
                onClick={() => void run()}
              />
            </Box>
          ) : null}
          <AiNotices ai={ai} showTestBanner={false} />
        </Box>
      </FormModal>
    </>
  );
}
