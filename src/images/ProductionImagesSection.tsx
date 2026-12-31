import { useState } from 'react';
import { Box, Pressable, Text } from '@sudobility/ui/components';
import { useProject } from '@sudobility/screenwriter_client';
import { useScreenwriter } from '@sudobility/screenwriter_lib';
import type {
  ProductionImageKind,
  ProductionImageRecord,
} from '@sudobility/screenwriter_types';
import { ChipSelect } from '../common';
import { useNavigation, useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import type { ImagesTexts } from '../texts/images';
import { ImageUploadButton } from './ImageUploadButton';
import type { ImageSeams } from './seams';
import {
  DescriptionField,
  NATIVE_13,
  SheetCard,
  WEB,
  WidePicture,
} from './sheet-parts';
import { useImageUris } from './useImageUris';

export type ProductionKind = ProductionImageKind;
export type ProductionImage = ProductionImageRecord;

const TITLE: Record<ProductionKind, keyof ImagesTexts['productionImages']> = {
  storyboard: 'titleStoryboard',
  wardrobe: 'titleWardrobe',
  makeupHair: 'titleMakeupHair',
  vehicle: 'titleVehicle',
  setDressing: 'titleSetDressing',
};

export interface ProductionImagesSectionProps extends Pick<
  ImageSeams,
  'loadImage' | 'pickImage'
> {
  documentId: string;
  projectId: string;
  kind: ProductionKind;
  subjectId: string;
  images: ProductionImage[];
  onChange(images: ProductionImage[]): void;
  characters?: { id: string; name: string }[];
  initialDescription?: string;
  /**
   * Seam: opens the project's image-style setting. Default: a link to
   * `/p/<projectId>?settings=1` through the host's `href` / `navigate`.
   */
  onChooseStyle?(): void;
}

/**
 * The production images of one subject (wardrobe, makeup and hair, vehicle,
 * set dressing): describe and create one, or upload one; delete any. Only
 * the images in the project's current image style are shown.
 */
export function ProductionImagesSection({
  documentId,
  projectId,
  kind,
  subjectId,
  images,
  onChange,
  characters = [],
  initialDescription = '',
  loadImage,
  pickImage,
  onChooseStyle,
}: ProductionImagesSectionProps) {
  const t = useTexts().productionImages;
  const nav = useNavigation();
  const project = useProject(projectId);
  const sw = useScreenwriter();
  const styleId =
    (
      project.data as
        (typeof project.data & { visualStyleId?: string | null }) | undefined
    )?.visualStyleId ?? null;
  const [description, setDescription] = useState(initialDescription);
  const [characterId, setCharacterId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const visible = styleId
    ? images.filter(image => image.styleId === styleId)
    : [];
  const needsCharacter = kind === 'wardrobe' || kind === 'makeupHair';
  const settingsPath = `/p/${projectId}?settings=1`;

  const imageKey = (imageId: string) =>
    `${documentId}:${kind}:${subjectId}:${imageId}`;
  const uris = useImageUris(
    visible.map(image => ({
      key: imageKey(image.id),
      load: () =>
        loadImage
          ? loadImage(image.id)
          : sw
              .createProductionImages(documentId, kind, subjectId)
              .image(image.id),
    }))
  );

  const message = (cause: unknown, fallback: string) =>
    cause instanceof Error && cause.message ? cause.message : fallback;

  const added = (result: { id: string; styleId: string }): ProductionImage => {
    const character = characters.find(item => item.id === characterId);
    return {
      id: result.id,
      description: description.trim(),
      styleId: result.styleId,
      ...(character ? { characterId: character.id } : {}),
    };
  };

  async function generate() {
    if (
      !styleId ||
      description.trim().length < 3 ||
      busy ||
      (needsCharacter && !characterId)
    )
      return;
    setBusy(true);
    setError('');
    try {
      const character = characters.find(item => item.id === characterId);
      // Sent to the image model, not shown.
      const text = character
        ? `For character ${character.name}: ${description.trim()}`
        : description.trim();
      const result = await sw
        .createProductionImages(documentId, kind, subjectId)
        .generate({ description: text });
      onChange([...images, added(result)]);
      setDescription('');
    } catch (cause) {
      setError(message(cause, t.generateError));
    } finally {
      setBusy(false);
    }
  }

  async function remove(imageId: string) {
    setBusy(true);
    setError('');
    try {
      await sw
        .createProductionImages(documentId, kind, subjectId)
        .delete(imageId);
      onChange(images.filter(image => image.id !== imageId));
    } catch (cause) {
      setError(message(cause, t.deleteError));
    } finally {
      setBusy(false);
    }
  }

  const chooseStyle = (e: Parameters<typeof nav.go>[1]) =>
    onChooseStyle ? onChooseStyle() : nav.go(settingsPath, e);

  return (
    <SheetCard testID={`${kind}-images`} heading={t[TITLE[kind]]}>
      {!styleId ? (
        WEB ? (
          <DynamicText as='p' className='text-sm text-warning'>
            <Pressable
              testID='production-images-choose-style'
              href={onChooseStyle ? undefined : nav.href(settingsPath)}
              onClick={chooseStyle}
              className='inline font-medium underline underline-offset-2'
            >
              {t.chooseStyle}
            </Pressable>{' '}
            {t.chooseStyleSuffix}
          </DynamicText>
        ) : (
          // React Native: the whole sentence is the link.
          <Pressable
            testID='production-images-choose-style'
            onClick={chooseStyle}
          >
            <Text
              size='sm'
              weight='medium'
              color='warning'
              className='text-[13px] underline'
            >
              {`${t.chooseStyle} ${t.chooseStyleSuffix}`}
            </Text>
          </Pressable>
        )
      ) : null}
      {needsCharacter ? (
        <Box
          as='label'
          className={
            WEB ? 'block text-sm text-foreground' : 'flex flex-col gap-1'
          }
        >
          <DynamicText
            className={WEB ? undefined : 'text-[13px] text-foreground'}
          >
            {t.character}
          </DynamicText>
          <ChipSelect
            testID='production-images-character'
            label={t.character}
            placeholder={t.chooseCharacter}
            className={WEB ? 'mt-1' : undefined}
            triggerClassName='w-full bg-card'
            options={characters.map(character => ({
              value: character.id,
              label: character.name,
            }))}
            value={characterId}
            onChange={setCharacterId}
          />
        </Box>
      ) : null}
      <DescriptionField
        testID='production-images-description'
        label={t.describe}
        value={description}
        onChange={setDescription}
        placeholder={t.describePlaceholder}
      />
      <Box className='flex flex-row flex-wrap items-center gap-2'>
        <Pressable
          testID='production-images-create'
          label={t.create}
          disabled={
            !styleId ||
            busy ||
            description.trim().length < 3 ||
            (needsCharacter && !characterId)
          }
          onClick={() => void generate()}
          className={
            WEB
              ? 'flex flex-row items-center justify-center rounded border border-border px-3 py-1.5 hover:bg-muted'
              : 'flex flex-row items-center justify-center rounded-md border border-border px-3 py-1.5'
          }
        >
          <Text size='sm' className={NATIVE_13}>
            {busy ? t.working : t.create}
          </Text>
        </Pressable>
        <ImageUploadButton
          label={t.upload}
          disabled={!styleId || busy}
          pickImage={pickImage}
          onUpload={async dataUrl => {
            const result = await sw
              .createProductionImages(documentId, kind, subjectId)
              .upload(dataUrl);
            onChange([...images, added(result)]);
            setDescription('');
          }}
        />
      </Box>
      <Box
        className={
          WEB
            ? 'grid grid-cols-1 gap-4 sm:grid-cols-2'
            : 'flex flex-row flex-wrap'
        }
      >
        {visible.map(image => {
          const uri = uris[imageKey(image.id)];
          const card = (
            <Box
              key={image.id}
              className={
                WEB
                  ? 'flex flex-col items-start rounded border border-border p-2'
                  : 'flex flex-col gap-2 rounded-md border border-border p-2'
              }
            >
              {uri ? (
                <WidePicture src={uri} alt={image.description} />
              ) : WEB ? null : (
                // React Native keeps the picture's place while it loads.
                <Box className='aspect-square w-full rounded bg-muted'>
                  {null}
                </Box>
              )}
              <DynamicText
                as='p'
                data={{ 'image-id': image.id }}
                className={
                  WEB
                    ? 'mt-2 text-sm text-foreground'
                    : 'text-[13px] text-foreground'
                }
              >
                {image.description}
              </DynamicText>
              <Pressable
                label={t.deleteImage}
                disabled={busy}
                onClick={() => void remove(image.id)}
                className={WEB ? 'mt-2' : undefined}
              >
                <Text size='sm' color='danger' className={NATIVE_13}>
                  {t.deleteImage}
                </Text>
              </Pressable>
            </Box>
          );
          return WEB ? (
            card
          ) : (
            <Box key={image.id} className='flex w-1/2 flex-col p-1'>
              {card}
            </Box>
          );
        })}
      </Box>
      {error ? (
        <Text size='sm' color='danger' role='alert' className={NATIVE_13}>
          {error}
        </Text>
      ) : null}
    </SheetCard>
  );
}
