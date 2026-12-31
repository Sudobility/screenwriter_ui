import { useState } from 'react';
import {
  Box,
  Pressable,
  ScrollArea,
  Text,
  cn,
} from '@sudobility/ui/components';
import {
  deleteStoryboardImage,
  getShotStoryboard,
  removeStoryboard,
  shotsForScene,
  useScreenwriter,
} from '@sudobility/screenwriter_lib';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import { useModelTick } from '../common';
import { Icon, useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill } from '../texts';
import { NATIVE_13, TextLink, WEB, WidePicture } from './sheet-parts';
import { useImageUris } from './useImageUris';

export interface StoryboardDetailProps {
  host: ScriptEditorHost;
  documentId: string;
  /** Not used (the scene is resolved from `host`); kept so the apps' calls stay as they are. */
  projectId?: string;
  sceneId: string;
  onDeleted?(): void;
  onJumpTo?(sceneId: string): void;
  /**
   * Seam: one storyboard frame as a URI an image can show. Default: the
   * frame's bytes are fetched through `useScreenwriter()` and shown as an
   * object URL (web) or a `data:` URI (React Native).
   */
  loadFrame?(shotId: string, imageId: string): Promise<string>;
}

function storyboardCount(host: ScriptEditorHost, sceneId: string): number {
  return shotsForScene(host, sceneId).filter(
    s => (getShotStoryboard(host, s.id)?.images.length ?? 0) > 0
  ).length;
}

/**
 * One scene's storyboards, grouped by SHOT. Each shot that has a storyboard shows its line-art frames with per-frame
 * and per-shot delete. Storyboards are generated from the script (the AI "Generate storyboard" action or the script
 * toolbar), never authored here. Keyed by scene id so the sidebar/editor wiring stays scene-based, but the content is
 * per shot (storyboards hang off shots).
 */
export function StoryboardDetail({
  host,
  documentId,
  sceneId,
  onDeleted,
  onJumpTo,
  loadFrame,
}: StoryboardDetailProps) {
  useModelTick(host);
  const t = useTexts().storyboardDetail;
  const sw = useScreenwriter();
  const scene = host.model.scenes().find(item => String(item.id) === sceneId);
  const shots = shotsForScene(host, sceneId);
  const boarded = shots.filter(
    s => (getShotStoryboard(host, s.id)?.images.length ?? 0) > 0
  );
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState('');

  const frameKey = (shotId: string, imageId: string) =>
    `${documentId}:${shotId}:${imageId}`;
  const uris = useImageUris(
    boarded.flatMap(shot =>
      (getShotStoryboard(host, shot.id)?.images ?? []).map(image => ({
        key: frameKey(shot.id, image.id),
        load: () =>
          loadFrame
            ? loadFrame(shot.id, image.id)
            : sw
                .createProductionImages(documentId, 'storyboard', shot.id)
                .image(image.id),
      }))
    )
  );

  if (!scene) {
    return (
      <Box className={WEB ? 'flex flex-col p-6' : 'flex flex-col'}>
        <Text size={WEB ? undefined : 'sm'} className={NATIVE_13}>
          {t.gone}
        </Text>
      </Box>
    );
  }

  const heading = scene.headingText || t.untitledScene;
  const header = (
    <Box className={WEB ? 'flex flex-row items-start gap-3' : 'flex flex-col'}>
      <Box
        className={
          WEB
            ? 'flex min-w-0 flex-1 flex-col items-start'
            : 'flex flex-col items-start gap-0.5'
        }
      >
        <DynamicText
          as='h2'
          testID='storyboard-title'
          className='text-xl font-semibold text-foreground'
        >
          {t.title}
        </DynamicText>
        {onJumpTo ? (
          <TextLink
            testID='storyboard-goto-scene'
            title={t.gotoScene}
            onClick={() => onJumpTo(sceneId)}
            className={
              WEB
                ? 'text-sm text-muted-foreground underline hover:text-foreground'
                : 'text-[13px] text-muted-foreground underline'
            }
          >
            {heading}
          </TextLink>
        ) : (
          <DynamicText
            as='p'
            className={
              WEB
                ? 'text-sm text-muted-foreground'
                : 'text-[13px] text-muted-foreground'
            }
          >
            {heading}
          </DynamicText>
        )}
      </Box>
    </Box>
  );

  const removeShotBoard = async (shotId: string) => {
    setDeleting(`shot:${shotId}`);
    setError('');
    try {
      await removeStoryboard(sw, host, documentId, shotId);
      if (storyboardCount(host, sceneId) === 0) onDeleted?.();
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message
          ? cause.message
          : t.deleteShotError
      );
    } finally {
      setDeleting(null);
    }
  };

  const removeOne = async (shotId: string, imageId: string) => {
    setDeleting(imageId);
    setError('');
    try {
      await deleteStoryboardImage(sw, host, documentId, shotId, imageId);
      if (storyboardCount(host, sceneId) === 0) onDeleted?.();
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message
          ? cause.message
          : t.deleteFrameError
      );
    } finally {
      setDeleting(null);
    }
  };

  const content = (
    <Box
      className={cn(
        'flex flex-col',
        WEB ? 'mx-auto w-full max-w-5xl' : 'p-4',
        // React Native kept the wide gap for the empty scene too.
        WEB && boarded.length === 0 ? 'gap-3' : 'gap-6'
      )}
    >
      {header}
      {boarded.length === 0 ? (
        <DynamicText
          as='p'
          className={
            WEB
              ? 'text-sm text-muted-foreground'
              : 'text-[13px] text-muted-foreground'
          }
        >
          {shots.length === 0 ? t.noShots : t.noBoards}
        </DynamicText>
      ) : null}
      {boarded.map(shot => {
        const storyboard = getShotStoryboard(host, shot.id);
        if (!storyboard) return null;
        return (
          <Box
            as='section'
            key={shot.id}
            testID='storyboard-shot'
            data={{ 'shot-id': shot.id }}
            className='flex flex-col gap-3'
          >
            <Box className='flex flex-row items-center gap-3 border-b border-border pb-1'>
              <DynamicText
                as='h3'
                className={
                  WEB
                    ? 'min-w-0 flex-1 text-sm font-semibold text-foreground'
                    : 'flex-1 text-[13px] font-semibold text-foreground'
                }
              >
                {shot.label
                  ? fill(t.shotWithLabel, {
                      number: shot.number,
                      label: shot.label,
                    })
                  : fill(t.shot, { number: shot.number })}
              </DynamicText>
              <Pressable
                testID='storyboard-delete-shot'
                label={WEB ? undefined : t.deleteShot}
                disabled={!!deleting}
                onClick={() => void removeShotBoard(shot.id)}
                className='flex shrink-0 flex-row items-center rounded border border-destructive px-2 py-1'
              >
                <Text size='xs' color='danger'>
                  {deleting === `shot:${shot.id}` ? t.deleting : t.deleteShot}
                </Text>
              </Pressable>
            </Box>
            <Box
              className={
                WEB
                  ? 'grid grid-cols-1 gap-4 sm:grid-cols-2'
                  : 'flex flex-row flex-wrap'
              }
            >
              {storyboard.images.map(image => {
                const uri = uris[frameKey(shot.id, image.id)];
                const frame = (
                  <Box
                    as='figure'
                    key={image.id}
                    testID='storyboard-frame'
                    data={{ 'image-id': image.id }}
                    className={
                      WEB
                        ? 'relative rounded border border-border p-2'
                        : 'relative flex flex-col gap-2 rounded-md border border-border p-2'
                    }
                  >
                    <Pressable
                      testID='storyboard-frame-delete'
                      title={t.deleteFrame}
                      label={t.deleteFrame}
                      disabled={!!deleting}
                      onClick={() => void removeOne(shot.id, image.id)}
                      className={
                        WEB
                          ? 'absolute right-3 top-3 z-10 rounded-full border border-solid border-border bg-card/90 p-1 text-muted-foreground shadow-sm hover:text-destructive'
                          : 'absolute right-3 top-3 z-10 rounded-full border border-border bg-card/90 p-1'
                      }
                    >
                      <Icon
                        name='trash'
                        className={
                          WEB ? 'h-4 w-4' : 'h-4 w-4 text-muted-foreground'
                        }
                      />
                    </Pressable>
                    {uri ? (
                      <WidePicture
                        src={uri}
                        alt={image.description}
                        nativeAspect='aspect-video'
                        className={cn(
                          'bg-card',
                          deleting === image.id ? 'opacity-40' : null
                        )}
                      />
                    ) : (
                      <Box className='flex aspect-video flex-row items-center justify-center rounded bg-muted'>
                        <Text size='xs' color='muted'>
                          {deleting === image.id ? t.deleting : t.loading}
                        </Text>
                      </Box>
                    )}
                    <DynamicText
                      as='figcaption'
                      className={
                        WEB
                          ? 'mt-2 text-xs text-muted-foreground'
                          : 'text-xs text-muted-foreground'
                      }
                    >
                      {image.description}
                    </DynamicText>
                  </Box>
                );
                return WEB ? (
                  frame
                ) : (
                  <Box key={image.id} className='flex w-1/2 flex-col p-1'>
                    {frame}
                  </Box>
                );
              })}
            </Box>
          </Box>
        );
      })}
      {error ? (
        <Text size='sm' color='danger' role='alert' className={NATIVE_13}>
          {error}
        </Text>
      ) : null}
    </Box>
  );

  // The web's detail is its own scroll container (the old `overflow-y-auto`
  // box, test id and all); React Native scrolls inside it.
  return WEB ? (
    <Box
      testID='storyboard-detail'
      data={{ 'scene-id': sceneId }}
      className='h-full overflow-y-auto p-6'
    >
      {content}
    </Box>
  ) : (
    <Box
      testID='storyboard-detail'
      className='flex h-full w-full flex-1 flex-col'
    >
      <ScrollArea className='flex-1'>{content}</ScrollArea>
    </Box>
  );
}
