import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Pressable,
  Text,
  canSaveFile,
  cn,
  saveFile,
} from '@sudobility/ui/components';
import {
  runGenerateLocationLooks,
  runGenerateLocationTimes,
  useScreenwriter,
} from '@sudobility/screenwriter_lib';
import {
  LOCATION_IMAGE_TIMES,
  type LocationImageTime,
  type LocationVisualState,
} from '@sudobility/screenwriter_types';
import { AiNotices, useAiActions } from '../common';
import { useTexts } from '../host';
import { imageBytesOfUri } from './image-bytes';
import { fill } from '../texts';
import { ImageUploadButton } from './ImageUploadButton';
import type { ImageSeams } from './seams';
import {
  DescriptionField,
  LooksGrid,
  NATIVE_13,
  SheetCard,
  SheetRunButton,
  WEB,
  WidePicture,
} from './sheet-parts';
import { useImageUris, useLookTiles } from './useImageUris';

const empty: LocationVisualState = {
  description: '',
  looksImageId: null,
  selectedLook: null,
  timeImageIds: {},
};

export interface LocationSheetSectionProps extends Pick<
  ImageSeams,
  'loadLooks' | 'loadTimeImage' | 'uploadTime' | 'pickImage'
> {
  documentId: string;
  locationId: string;
  locationName: string;
  value: LocationVisualState | null;
  onChange(value: LocationVisualState): void;
  /**
   * Seam: saves a time-of-day image (`uri` is what is shown) under
   * `filename`. Web default: a download link. React Native has no default:
   * without it no download control is drawn.
   */
  downloadImage?(filename: string, uri: string): void;
}

/**
 * The AI location sheet: choose one of 16 designs, then generate an image
 * for each time of day; or upload them. Image bytes, the uploads and the
 * file dialog go through the optional seams (see `ImageSeams`).
 */
export function LocationSheetSection({
  documentId,
  locationId,
  locationName,
  value,
  onChange,
  loadLooks,
  loadTimeImage,
  uploadTime,
  pickImage,
  downloadImage,
}: LocationSheetSectionProps) {
  const t = useTexts().locationSheet;
  const sw = useScreenwriter();
  const ai = useAiActions();
  const state = value ?? empty;
  const [description, setDescription] = useState(state.description);
  const [loadError, setLoadError] = useState<string | null>(null);
  const owner = `${documentId}:${locationId}`;

  // Reseed on entity switch and when the stored description changes (e.g. a Find & Replace), so an external edit
  // shows here and a later "Generate" cannot overwrite it with a stale value.
  useEffect(() => {
    setDescription(state.description);
  }, [locationId, state.description]);

  const looksId = state.looksImageId;
  const tiles = useLookTiles(
    looksId ? `${owner}:${looksId}` : null,
    () =>
      loadLooks
        ? loadLooks(looksId!)
        : sw
            .createLocationImages(documentId, locationId)
            .image('looks', looksId!),
    () => setLoadError(t.loadLooksError)
  );

  const timeKey = (time: LocationImageTime) =>
    `${owner}:${time}:${state.timeImageIds?.[time] ?? ''}`;
  const timeUris = useImageUris(
    LOCATION_IMAGE_TIMES.flatMap(time => {
      const id = state.timeImageIds?.[time];
      if (!id) return [];
      return [
        {
          key: timeKey(time),
          load: () =>
            loadTimeImage
              ? loadTimeImage(time, id)
              : sw.createLocationImages(documentId, locationId).image(time, id),
        },
      ];
    }),
    () => setLoadError(t.loadImagesError)
  );
  const shown = LOCATION_IMAGE_TIMES.filter(time => timeUris[timeKey(time)]);

  const generateLooks = async () => {
    const text = description.trim();
    if (text.length < 3) return;
    setLoadError(null);
    const out = await runGenerateLocationLooks(
      ai,
      documentId,
      locationId,
      text
    );
    if (out.status === 'ok')
      onChange({
        description: text,
        looksImageId: out.result.id,
        selectedLook: null,
        timeImageIds: {},
      });
  };
  const generateTimes = async () => {
    const look = state.selectedLook;
    if (look === null || !tiles[look]) return;
    setLoadError(null);
    const out = await runGenerateLocationTimes(ai, documentId, locationId, {
      description: state.description,
      selectedLook: look,
      referenceImage: tiles[look]!,
    });
    if (out.status === 'ok')
      onChange({ ...state, timeImageIds: out.result.images });
  };

  return (
    <SheetCard
      testID='location-sheet-section'
      heading={t.heading}
      blurb={t.blurb}
    >
      <DescriptionField
        testID='location-appearance'
        label={t.appearance}
        value={description}
        onChange={setDescription}
        placeholder={t.appearancePlaceholder}
      />
      <SheetRunButton
        alone
        label={looksId ? t.regenerateLooks : t.generateLooks}
        busy={ai.busy}
        busyLabel={t.generating}
        disabled={ai.mode !== 'live' || description.trim().length < 3}
        onClick={() => void generateLooks()}
      />
      <Box className={WEB ? 'flex flex-col gap-1' : 'flex flex-col'}>
        <Text size='sm' color='muted' className={NATIVE_13}>
          {t.uploadHint}
        </Text>
        <Box className='flex flex-row flex-wrap gap-2'>
          {LOCATION_IMAGE_TIMES.map(time => (
            <ImageUploadButton
              key={time}
              label={fill(t.uploadTime, { time: t[time] })}
              pickImage={pickImage}
              onUpload={async dataUrl => {
                const id = uploadTime
                  ? await uploadTime(time, dataUrl)
                  : (
                      await sw
                        .createLocationImages(documentId, locationId)
                        .upload(time, dataUrl)
                    ).id;
                onChange({
                  ...state,
                  timeImageIds: { ...state.timeImageIds, [time]: id },
                });
              }}
            />
          ))}
        </Box>
      </Box>
      {tiles.length === 16 ? (
        <LooksGrid
          tiles={tiles}
          selected={state.selectedLook}
          onSelect={index =>
            onChange({ ...state, selectedLook: index, timeImageIds: {} })
          }
          groupLabel={t.looksGroup}
          chooseLabel={t.chooseLook}
          altLabel={t.lookAlt}
        />
      ) : null}
      {state.selectedLook !== null ? (
        <SheetRunButton
          alone
          label={t.generateTimes}
          busy={ai.busy}
          busyLabel={t.generatingTimes}
          disabled={ai.mode !== 'live' || !tiles[state.selectedLook]}
          onClick={() => void generateTimes()}
        />
      ) : null}
      {shown.length > 0 ? (
        <Box
          className={
            WEB ? 'grid gap-3 sm:grid-cols-2' : 'flex flex-row flex-wrap'
          }
        >
          {shown.map(time => {
            const uri = timeUris[timeKey(time)]!;
            const filename = `${locationName.replace(/[^a-z0-9-]+/gi, '-')}-${time}.png`;
            return (
              <Box
                as='figure'
                key={time}
                className={
                  WEB ? 'flex flex-col gap-1' : 'flex w-1/2 flex-col gap-1 p-1'
                }
              >
                <WidePicture
                  src={uri}
                  alt={fill(t.timeAlt, { name: locationName, time: t[time] })}
                  nativeAspect='aspect-[4/3]'
                  className={
                    WEB
                      ? 'border border-border'
                      : 'rounded-md border border-border'
                  }
                />
                <Box className='flex flex-row items-center justify-between'>
                  <Text size='sm' transform='capitalize' className={NATIVE_13}>
                    {t[time]}
                  </Text>
                  {downloadImage ? (
                    <Pressable onClick={() => downloadImage(filename, uri)}>
                      <Text size='sm' color='primary' className='underline'>
                        {t.download}
                      </Text>
                    </Pressable>
                  ) : WEB ? (
                    // A real download link, as the web always had. The link
                    // variant brings the theme's colour, size and focus ring;
                    // the classes keep the old plain link: no button height,
                    // normal weight, always underlined, no grow on hover.
                    <Button
                      href={uri}
                      download={filename}
                      variant='link'
                      className='h-auto min-h-0 font-normal leading-5 underline hover:scale-100'
                    >
                      {t.download}
                    </Button>
                  ) : canSaveFile('binary') ? (
                    // The contract's `saveFile`: what the app registered.
                    <Text
                      size='sm'
                      color='primary'
                      className={cn('leading-5 underline', NATIVE_13)}
                      onClick={() =>
                        void imageBytesOfUri(uri)
                          .then(({ bytes, mime }) =>
                            saveFile({ name: filename, mime, data: bytes })
                          )
                          .catch(() => undefined)
                      }
                    >
                      {t.download}
                    </Text>
                  ) : null}
                </Box>
              </Box>
            );
          })}
        </Box>
      ) : null}
      {ai.mode === 'fixture' ? (
        <Text size='xs' color='muted'>
          {t.fixtureNote}
        </Text>
      ) : null}
      <AiNotices ai={ai} />
      {loadError ? (
        <Text size='sm' color='danger' role='alert' className={NATIVE_13}>
          {loadError}
        </Text>
      ) : null}
    </SheetCard>
  );
}
