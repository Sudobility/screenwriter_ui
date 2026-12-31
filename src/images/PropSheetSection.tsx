import { useEffect, useState } from 'react';
import { Box, Text } from '@sudobility/ui/components';
import {
  runGeneratePropLooks,
  runGeneratePropSheet,
  useScreenwriter,
} from '@sudobility/screenwriter_lib';
import type { PropVisualState } from '@sudobility/screenwriter_types';
import { AiNotices, useAiActions } from '../common';
import { useTexts } from '../host';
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

const empty: PropVisualState = {
  description: '',
  looksImageId: null,
  selectedLook: null,
  sheetImageId: null,
};

export interface PropSheetSectionProps extends Pick<
  ImageSeams,
  'loadLooks' | 'loadSheet' | 'uploadSheet' | 'pickImage'
> {
  documentId: string;
  propId: string;
  value: PropVisualState | null;
  onChange(value: PropVisualState): void;
}

/**
 * The AI prop sheet: describe the look, choose one of 16 alternatives, then
 * generate eight views around the prop; or upload a sheet. Image bytes, the upload
 * and the file dialog go through the optional seams (see `ImageSeams`).
 */
export function PropSheetSection({
  documentId,
  propId,
  value,
  onChange,
  loadLooks,
  loadSheet,
  uploadSheet,
  pickImage,
}: PropSheetSectionProps) {
  const t = useTexts().propSheet;
  const sw = useScreenwriter();
  const ai = useAiActions();
  const state = value ?? empty;
  const [description, setDescription] = useState(state.description);
  const [loadError, setLoadError] = useState<string | null>(null);
  const owner = `${documentId}:${propId}`;

  // Reseed from the model on entity switch and whenever the stored description changes (e.g. a Find & Replace),
  // so an external edit shows here and a later "Generate" cannot overwrite it with a stale value.
  useEffect(() => {
    setDescription(state.description);
  }, [propId, state.description]);

  const looksId = state.looksImageId;
  const tiles = useLookTiles(
    looksId ? `${owner}:${looksId}` : null,
    () =>
      loadLooks
        ? loadLooks(looksId!)
        : sw.createPropImages(documentId, propId).image('looks', looksId!),
    () => setLoadError(t.loadLooksError)
  );
  const sheetId = state.sheetImageId;
  const sheetKey = `${owner}:sheet:${sheetId}`;
  const sheetUri = useImageUris(
    sheetId
      ? [
          {
            key: sheetKey,
            load: () =>
              loadSheet
                ? loadSheet(sheetId)
                : sw
                    .createPropImages(documentId, propId)
                    .image('sheet', sheetId),
          },
        ]
      : [],
    () => setLoadError(t.loadSheetError)
  )[sheetKey];

  const generateLooks = async () => {
    const text = description.trim();
    if (text.length < 3) return;
    setLoadError(null);
    const out = await runGeneratePropLooks(ai, documentId, propId, text);
    if (out.status === 'ok')
      onChange({
        description: text,
        looksImageId: out.result.id,
        selectedLook: null,
        sheetImageId: null,
      });
  };
  const generateSheet = async () => {
    const look = state.selectedLook;
    if (look === null || !tiles[look]) return;
    setLoadError(null);
    const out = await runGeneratePropSheet(ai, documentId, propId, {
      description: state.description,
      selectedLook: look,
      referenceImage: tiles[look]!,
    });
    if (out.status === 'ok')
      onChange({ ...state, sheetImageId: out.result.id });
  };

  return (
    <SheetCard testID='prop-sheet-section' heading={t.heading} blurb={t.blurb}>
      <DescriptionField
        testID='prop-appearance'
        label={t.appearance}
        value={description}
        onChange={setDescription}
        placeholder={t.appearancePlaceholder}
      />
      <Box className='flex flex-row flex-wrap items-center gap-2'>
        <SheetRunButton
          label={looksId ? t.regenerateLooks : t.generateLooks}
          busy={ai.busy}
          busyLabel={t.generating}
          disabled={ai.mode !== 'live' || description.trim().length < 3}
          onClick={() => void generateLooks()}
        />
        <ImageUploadButton
          label={sheetId ? t.replaceSheet : t.uploadSheet}
          pickImage={pickImage}
          onUpload={async dataUrl => {
            const id = uploadSheet
              ? await uploadSheet(dataUrl)
              : (
                  await sw
                    .createPropImages(documentId, propId)
                    .upload('sheet', dataUrl)
                ).id;
            onChange({ ...state, sheetImageId: id });
          }}
        />
      </Box>
      {tiles.length === 16 ? (
        <LooksGrid
          tiles={tiles}
          selected={state.selectedLook}
          onSelect={index =>
            onChange({ ...state, selectedLook: index, sheetImageId: null })
          }
          groupLabel={t.looksGroup}
          chooseLabel={t.chooseLook}
          altLabel={t.lookAlt}
        />
      ) : null}
      {state.selectedLook !== null ? (
        <SheetRunButton
          alone
          label={t.generateView}
          busy={ai.busy}
          busyLabel={t.generating}
          disabled={ai.mode !== 'live' || !tiles[state.selectedLook]}
          onClick={() => void generateSheet()}
        />
      ) : null}
      {ai.mode === 'fixture' ? (
        <Text size='xs' color='muted'>
          {t.fixtureNote}
        </Text>
      ) : null}
      {sheetUri ? (
        <WidePicture
          src={sheetUri}
          alt={t.sheetAlt}
          nativeFit='contain'
          className={
            WEB ? 'border border-border' : 'rounded-md border border-border'
          }
        />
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
