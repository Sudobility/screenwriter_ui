import { useEffect, useState } from 'react';
import { Box, Text } from '@sudobility/ui/components';
import {
  runGenerateCharacterLooks,
  runGenerateCharacterSheet,
  useScreenwriter,
} from '@sudobility/screenwriter_lib';
import type { CharacterVisualState } from '@sudobility/screenwriter_types';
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

const empty: CharacterVisualState = {
  description: '',
  looksImageId: null,
  selectedLook: null,
  sheetImageId: null,
};

export interface CharacterSheetSectionProps extends Pick<
  ImageSeams,
  'loadLooks' | 'loadSheet' | 'uploadSheet' | 'pickImage'
> {
  documentId: string;
  characterId: string;
  /** Everything else known about the character (name + skeleton), so looks can be generated without appearance notes. */
  characterInfo: string;
  value: CharacterVisualState | null;
  onChange(value: CharacterVisualState): void;
}

/**
 * The AI character sheet: generate 16 looks, choose one, then generate eight
 * views around the character; or upload a sheet. Image bytes, the upload
 * and the file dialog go through the optional seams (see `ImageSeams`).
 */
export function CharacterSheetSection({
  documentId,
  characterId,
  characterInfo,
  value,
  onChange,
  loadLooks,
  loadSheet,
  uploadSheet,
  pickImage,
}: CharacterSheetSectionProps) {
  const t = useTexts().characterSheet;
  const sw = useScreenwriter();
  const ai = useAiActions();
  const state = value ?? empty;
  const [description, setDescription] = useState(state.description);
  const [loadError, setLoadError] = useState<string | null>(null);
  const owner = `${documentId}:${characterId}`;

  // The full prompt sent to the image model: the character's name and skeleton, plus any free-text
  // appearance notes the writer typed. Capped to the API's 2000-character limit. Non-empty whenever the
  // character has a name or any skeleton field, so "Generate 16 looks" works without appearance notes.
  const composed = [characterInfo, description]
    .map(s => s.trim())
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 2000)
    .trim();

  // Reseed from the model on entity switch and whenever the stored description changes (e.g. a Find & Replace),
  // so an external edit shows here and a later "Generate" cannot overwrite it with a stale value.
  useEffect(() => {
    setDescription(state.description);
  }, [characterId, state.description]);

  const looksId = state.looksImageId;
  const tiles = useLookTiles(
    looksId ? `${owner}:${looksId}` : null,
    () =>
      loadLooks
        ? loadLooks(looksId!)
        : sw
            .createCharacterImages(documentId, characterId)
            .image('looks', looksId!),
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
                    .createCharacterImages(documentId, characterId)
                    .image('sheet', sheetId),
          },
        ]
      : [],
    () => setLoadError(t.loadSheetError)
  )[sheetKey];

  const generateLooks = async () => {
    if (composed.length < 3) return;
    setLoadError(null);
    const out = await runGenerateCharacterLooks(
      ai,
      documentId,
      characterId,
      composed
    );
    if (out.status === 'ok')
      onChange({
        description: description.trim(),
        looksImageId: out.result.id,
        selectedLook: null,
        sheetImageId: null,
      });
  };
  const generateSheet = async () => {
    const look = state.selectedLook;
    if (look === null || !tiles[look] || composed.length < 3) return;
    setLoadError(null);
    const out = await runGenerateCharacterSheet(ai, documentId, characterId, {
      description: composed,
      selectedLook: look,
      referenceImage: tiles[look]!,
    });
    if (out.status === 'ok')
      onChange({ ...state, sheetImageId: out.result.id });
  };

  return (
    <SheetCard
      testID='character-sheet-section'
      heading={t.heading}
      blurb={t.blurb}
    >
      <DescriptionField
        testID='character-appearance'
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
          disabled={ai.mode !== 'live' || composed.length < 3}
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
                    .createCharacterImages(documentId, characterId)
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
