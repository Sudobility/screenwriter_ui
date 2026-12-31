import { useEffect, useState, type ReactNode } from 'react';
import type { EntityKind, EntityView } from '@sudobility/writing_core';
import {
  defaultSpellingPolicy,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import {
  addAge,
  addSubplot,
  deleteStage,
  deleteSubplot,
  describeCharacterForImage,
  getOwnSkeleton,
  getPlotMain,
  getStages,
  getSubplots,
  getSynopsis,
  getTagline,
  getTheme,
  isNote,
  isStoryEntity,
  kindLabel,
  readVoiceProfile,
  sceneCountOf,
  setOwnSkeleton,
  setOwnSkeletonField,
  setPlotMain,
  setStageField,
  setStageSkeleton,
  setSubplotField,
  setSynopsis,
  setTagline,
  setTheme,
  stageLabel,
  voiceProfilePatch,
} from '@sudobility/screenwriter_lib';
import type {
  CharacterVisualState,
  LocationVisualState,
  PropVisualState,
} from '@sudobility/screenwriter_types';
import { Box, ScrollArea, cn } from '@sudobility/ui/components';
import { PolishDialogueSection } from '../aiscene';
import {
  CharacterInterviewBox,
  GenerateSkeletonBox,
  VoiceProfileBox,
} from '../aitext';
import { CharacterSkeletonEditor } from '../beats';
import { StatusLine, useModelTick } from '../common';
import { useTexts } from '../host';
import {
  CharacterSheetSection,
  LocationSheetSection,
  ProductionImagesSection,
  PropSheetSection,
  type EntityImageSeams,
  type ProductionImage,
  type ProductionKind,
} from '../images';
import { Field } from '../common/Field';
import { DynamicText } from '../common/DynamicText';
import { fill, plural } from '../texts';
import { CatalogButton, CatalogHeading, WEB } from './parts';

export interface EntityDetailViewProps {
  host: ScriptEditorHost;
  entityId: string;
  /**
   * A life stage of this (character) entity, or `null` for the character
   * itself. For the Story record it is the story item instead: `theme`,
   * `tagline`, `synopsis`, `plot` or `subplot:<id>`.
   */
  stageId: string | null;
  onJumpTo(elementId: string): void;
  /** Select another life stage (or story item) of this entity; `null` goes back to the entity itself. */
  onSelectStage(stageId: string | null): void;
  /** The entity was deleted (or no longer exists): the caller clears the selection. */
  onDeleted(): void;
  /** The script's title, handed to `onPrintItem` (shown under the title of a printed item). */
  scriptTitle?: string;
  documentId: string;
  projectId: string;
  /**
   * Seam: the image jobs an app takes over (choose an image, load bytes,
   * store an upload), forwarded to the reference-sheet and production-image
   * sections. Every one is optional on the web; React Native needs
   * `pickImage` and `loadLooks` (see `ImageSeams`).
   */
  imageSeams?: EntityImageSeams;
  /** Seam: opens the project's image-style setting (production images). Default: a link to the project's settings. */
  onChooseStyle?(): void;
  /** Seam: saves a location's time-of-day image. Web default: a download link; React Native has none. */
  downloadImage?(filename: string, uri: string): void;
  /**
   * Seam: prints what this item holds as paragraphs (a note, a description,
   * a synopsis, a plot, a skeleton), read from the document at the moment of
   * the press. The library cannot print by itself, so the Print button is
   * drawn only when this is given. Return `false` when there was nothing to
   * print: the view then says so (`print-item-empty`).
   */
  onPrintItem?(
    entityId: string,
    stageId: string | null,
    scriptTitle?: string
  ): boolean | void;
  /**
   * Whether this item has anything printable at all (the web's
   * `hasParagraphs`); the Print button is left out when it returns false.
   * Default: every item is printable.
   */
  canPrintItem?(entity: EntityView, stageId: string | null): boolean;
}

/** The old plain bordered field of the detail (no focus colour, no resize handle of its own). */
const DETAIL_FIELD = WEB
  ? 'bg-card text-sm text-foreground'
  : 'bg-card py-1.5 text-sm text-foreground';

/** React Native: a text area is 22 points a visible line, as it was. */
const AREA_HEIGHT: Record<number, string> = {
  3: 'min-h-[66px]',
  8: 'min-h-[176px]',
  10: 'min-h-[220px]',
  18: 'min-h-[396px]',
};

/** A line of small muted text: the kind and scene count, "Note". */
const SUBTLE = WEB
  ? 'text-xs text-muted-foreground'
  : 'mt-1 text-[13px] text-muted-foreground';

const ERROR = 'text-xs text-destructive';

/**
 * A text field that keeps what is typed until it is left, then commits it
 * (the old `defaultValue` + `onBlur`). A value that changes in the document
 * (a Replace from the find bar, a collaborator) replaces the draft.
 *
 * Web: the field sits inside a `label` with its text, as it did, so the
 * label names it. React Native: the label is a line of text above it.
 */
function CommitField({
  seed,
  onCommit,
  label,
  testID,
  rows,
  spellCheck = true,
}: {
  seed: string;
  onCommit(value: string): void;
  /** Drawn above the field, and its accessible name. */
  label: string;
  testID: string;
  /** Several lines, this many visible. */
  rows?: number;
  spellCheck?: boolean;
}) {
  const [draft, setDraft] = useState(seed);
  useEffect(() => setDraft(seed), [seed]);
  const field = (
    <Field
      testID={testID}
      aria-label={WEB ? undefined : label}
      multiline={rows !== undefined}
      rows={rows}
      spellCheck={spellCheck}
      // Web: never the browser's autocorrect. React Native: with the spelling check, as it was.
      autoCorrect={WEB ? false : spellCheck}
      className={cn(
        DETAIL_FIELD,
        !WEB && rows !== undefined ? AREA_HEIGHT[rows] : ''
      )}
      value={draft}
      onChange={setDraft}
      onBlur={() => onCommit(draft)}
    />
  );
  if (WEB) {
    return (
      <Box as='label' className='flex flex-col text-xs text-muted-foreground'>
        {label}
        {field}
      </Box>
    );
  }
  return (
    <Box className='flex flex-col gap-0.5'>
      <DynamicText className='text-[11px] text-muted-foreground'>
        {label}
      </DynamicText>
      {field}
    </Box>
  );
}

/**
 * The frame of every detail: a scrolling middle and, when given, a footer
 * that stays at the bottom whatever the length of the content.
 */
function DetailFrame({
  children,
  footer,
  stageId,
  actions,
}: {
  children: ReactNode;
  footer?: ReactNode;
  stageId?: string;
  actions?: ReactNode;
}) {
  const body = (
    <Box
      className={
        WEB
          ? 'mx-auto flex w-full max-w-5xl flex-col gap-4 p-6'
          : 'flex w-full max-w-[900px] flex-col gap-4 self-center p-4'
      }
    >
      {actions ? (
        <Box
          className={cn(
            'flex flex-row items-center justify-end gap-2',
            WEB ? '-mb-2' : ''
          )}
        >
          {actions}
        </Box>
      ) : null}
      {children}
    </Box>
  );
  return (
    <Box
      testID='entity-detail'
      data={{ 'stage-id': stageId }}
      className='flex h-full min-h-0 flex-1 flex-col'
    >
      {WEB ? (
        <Box className='min-h-0 flex-1 overflow-y-auto'>{body}</Box>
      ) : (
        <ScrollArea className='min-h-0 flex-1'>{body}</ScrollArea>
      )}
      {footer ? (
        <Box className='flex shrink-0 flex-col border-t border-border bg-card'>
          <Box
            className={
              WEB
                ? 'mx-auto flex w-full max-w-5xl flex-row justify-end px-6 py-3'
                : 'flex flex-row justify-end px-4 py-3'
            }
          >
            {footer}
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}

/**
 * The outlined button of the detail, in the sizes the two old libraries
 * had: `text-sm` on the web (`small`: `text-xs`), 12 points on React Native.
 */
function DetailButton({
  label,
  onClick,
  disabled,
  testID,
  title,
  small,
}: {
  label: string;
  onClick(): void;
  disabled?: boolean;
  testID?: string;
  title?: string;
  small?: boolean;
}) {
  return (
    <CatalogButton
      testID={testID}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex flex-row items-center justify-center rounded border border-border bg-card px-2',
        WEB ? 'py-1' : 'py-[5px]',
        WEB && !disabled ? 'hover:bg-muted' : ''
      )}
    >
      <DynamicText
        className={cn('text-foreground', WEB && !small ? 'text-sm' : 'text-xs')}
      >
        {label}
      </DynamicText>
    </CatalogButton>
  );
}

/** "Delete this …", then a confirmation in its place. */
function DangerZone({
  pending,
  setPending,
  prompt,
  confirmLabel,
  triggerLabel,
  cancelLabel,
  onDelete,
  triggerTestID,
  confirmTestID,
}: {
  pending: boolean;
  setPending(pending: boolean): void;
  prompt: string;
  confirmLabel: string;
  triggerLabel: string;
  cancelLabel: string;
  onDelete(): void;
  triggerTestID?: string;
  confirmTestID?: string;
}) {
  return (
    <Box className='flex flex-col items-start border-t border-border pt-2'>
      {pending ? (
        <Box className='flex flex-col gap-2'>
          <DynamicText as='p' className={ERROR}>
            {prompt}
          </DynamicText>
          <Box className='flex flex-row gap-2'>
            <DetailButton
              small
              label={confirmLabel}
              testID={confirmTestID}
              onClick={onDelete}
            />
            <DetailButton
              small
              label={cancelLabel}
              onClick={() => setPending(false)}
            />
          </Box>
        </Box>
      ) : (
        <DetailButton
          small
          label={triggerLabel}
          testID={triggerTestID}
          onClick={() => setPending(true)}
        />
      )}
    </Box>
  );
}

/** A press that reads as a link (a life stage, an occurrence, the way back to the character). */
function LinkButton({
  label,
  onClick,
  small,
}: {
  label: string;
  onClick(): void;
  /** Web: `text-xs` (the way back from a life stage). */
  small?: boolean;
}) {
  return (
    <CatalogButton onClick={onClick} className='flex flex-row self-start'>
      <DynamicText
        className={cn(
          'text-primary',
          WEB
            ? cn('hover:underline', small ? 'text-xs' : 'text-sm')
            : 'text-[13px]'
        )}
      >
        {label}
      </DynamicText>
    </CatalogButton>
  );
}

/**
 * The detail of what is selected in `EditorSidebar`, shown in place of the
 * script: an entity's name (rename), kind and scene count, description,
 * "Appears in" occurrences (`onJumpTo`) and Delete (with a confirmation when
 * the entity is used elsewhere).
 *
 * A character has a structured skeleton (`CharacterSkeletonEditor`) in place
 * of the description, with its aliases inside the Social section, and can
 * have life stages: without any, its own skeleton is shown with a fixed
 * "+ Add Age" footer; with stages it lists them (`onSelectStage`), and
 * `stageId` shows that one stage's skeleton alone. Characters, locations,
 * props and the production kinds also show their image sections.
 *
 * The Story record shows one item at a time (`stageId` is the item), a note
 * its title and text.
 */
export function EntityDetailView({
  host,
  entityId,
  stageId,
  onJumpTo,
  onSelectStage,
  onDeleted,
  scriptTitle,
  documentId,
  projectId,
  imageSeams,
  onChooseStyle,
  downloadImage,
  onPrintItem,
  canPrintItem,
}: EntityDetailViewProps) {
  useModelTick(host);
  const t = useTexts().entityDetail;
  const [error, setError] = useState<string | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState(false);
  const [stageDeletePending, setStageDeletePending] = useState(false);
  const [alias, setAlias] = useState('');
  const [nothingToPrint, setNothingToPrint] = useState(false);
  // Bumped when the AI fills in a skeleton, so the skeleton form remounts and shows every new field.
  const [skeletonVersion, setSkeletonVersion] = useState(0);

  const entity = host.model.entity(entityId as never);
  const story = !!entity && isStoryEntity(entity);
  const subplots = entity && story ? getSubplots(entity) : [];
  const subplotId =
    story && stageId?.startsWith('subplot:')
      ? stageId.slice('subplot:'.length)
      : null;
  const activeSubplot = subplotId
    ? subplots.find(s => s.id === subplotId)
    : undefined;
  const stages =
    entity && !story && entity.kind === 'character' ? getStages(entity) : [];
  const stage =
    stageId && !story ? stages.find(s => s.id === stageId) : undefined;
  // What is selected is gone (deleted here or by a collaborator): tell the caller, and draw nothing.
  const lost: 'entity' | 'stage' | null = !entity
    ? 'entity'
    : (story ? subplotId && !activeSubplot : stageId && !stage)
      ? 'stage'
      : null;
  useEffect(() => {
    if (lost === 'entity') onDeleted();
    else if (lost === 'stage') onSelectStage(null);
  });

  if (!entity || lost) return null;

  const run = (id: string, params: Record<string, unknown>) => {
    const r = host.execute([{ id, params }], { kind: 'local-command' });
    if (!r.ok) {
      setError(fill(t.commandFailed, { command: id }));
      return { ok: false as const, detail: r.detail };
    }
    setError(null);
    return { ok: true as const };
  };

  // Print: the field being typed in was committed when it was left for the button.
  const printButton =
    onPrintItem && (canPrintItem?.(entity, stageId) ?? true) ? (
      <>
        {nothingToPrint ? (
          <StatusLine testID='print-item-empty'>{t.nothingToPrint}</StatusLine>
        ) : null}
        <DetailButton
          small
          testID='print-item'
          title={t.printHint}
          label={t.print}
          onClick={() =>
            setNothingToPrint(
              onPrintItem(entity.id, stageId, scriptTitle) === false
            )
          }
        />
      </>
    ) : undefined;

  if (story) {
    // The Story record: `stageId` is the story item, not a life stage. No name, aliases, occurrences or
    // delete for this hidden entity itself, only the item chosen in the sidebar.
    const key = activeSubplot ? 'subplot' : (stageId ?? 'theme');
    return (
      <DetailFrame
        actions={printButton}
        footer={
          key === 'plot' || key === 'subplot' ? (
            <DetailButton
              label={t.addSubplot}
              testID='add-subplot'
              onClick={() =>
                onSelectStage(`subplot:${addSubplot(host, entity)}`)
              }
            />
          ) : undefined
        }
      >
        <CatalogHeading as='h3'>{t.story}</CatalogHeading>
        {key === 'theme' ? (
          <CommitField
            key={entity.id}
            label={t.theme}
            testID='story-field-theme'
            seed={getTheme(entity)}
            onCommit={v => setTheme(host, entity, v)}
          />
        ) : null}
        {key === 'tagline' ? (
          <CommitField
            key={entity.id}
            label={t.tagline}
            testID='story-field-tagline'
            seed={getTagline(entity)}
            onCommit={v => setTagline(host, entity, v)}
          />
        ) : null}
        {key === 'synopsis' ? (
          <CommitField
            key={entity.id}
            label={t.synopsis}
            testID='story-field-synopsis'
            rows={10}
            seed={getSynopsis(entity)}
            onCommit={v => setSynopsis(host, entity, v)}
          />
        ) : null}
        {key === 'plot' ? (
          <CommitField
            key={entity.id}
            label={t.mainPlot}
            testID='story-field-plot-main'
            rows={8}
            seed={getPlotMain(entity)}
            onCommit={v => setPlotMain(host, entity, v)}
          />
        ) : null}
        {activeSubplot ? (
          <>
            <CommitField
              key={activeSubplot.id}
              label={t.name}
              testID='story-field-subplot-name'
              seed={activeSubplot.name}
              onCommit={v =>
                setSubplotField(host, entity, activeSubplot.id, {
                  name: v.trim() || t.untitledSubplot,
                })
              }
            />
            <CommitField
              key={`${activeSubplot.id}-text`}
              label={t.text}
              testID='story-field-subplot-text'
              rows={8}
              seed={activeSubplot.text}
              onCommit={v =>
                setSubplotField(host, entity, activeSubplot.id, { text: v })
              }
            />
            <DangerZone
              pending={stageDeletePending}
              setPending={setStageDeletePending}
              prompt={t.deleteSubplotPrompt}
              confirmLabel={t.deleteSubplotConfirm}
              triggerLabel={t.deleteSubplot}
              cancelLabel={t.cancel}
              onDelete={() => {
                deleteSubplot(host, entity, activeSubplot.id);
                setStageDeletePending(false);
                onSelectStage('plot');
              }}
            />
          </>
        ) : null}
      </DetailFrame>
    );
  }

  const isCharacter = entity.kind === 'character';
  const isLocation = entity.kind === 'location';
  const isProp = entity.kind === 'prop';
  const productionKind = (
    ['wardrobe', 'makeupHair', 'vehicle', 'setDressing'] as const
  ).find(kind => kind === entity.kind) as ProductionKind | undefined;

  const occurrences = host.model.occurrences(entity.id);
  const sourceLabel = {
    speaker: t.sourceSpeaker,
    heading: t.sourceHeading,
    tag: t.sourceTag,
  };

  // Characters only. Shown in one of two places, never both: its own block above the life stages of a
  // staged character, or inside the Social section of the skeleton of an unstaged one.
  const addAlias = () => {
    if (!alias.trim()) return;
    run('entity.addAlias', { entityId: entity.id, alias: alias.trim() });
    setAlias('');
  };
  const aliasesEditor = (
    <Box className='flex flex-col'>
      <CatalogHeading as='h4' className='mb-1'>
        {t.aliases}
      </CatalogHeading>
      <Box as='ul' testID='entity-aliases' className='flex flex-col gap-1'>
        {entity.aliases.map(a => (
          <Box as='li' key={a} className='flex flex-row items-center gap-2'>
            <DynamicText
              data={{ alias: a }}
              className='flex-1 text-sm text-foreground'
            >
              {a}
            </DynamicText>
            <DetailButton
              small
              label={t.removeAlias}
              onClick={() =>
                run('entity.removeAlias', { entityId: entity.id, alias: a })
              }
            />
          </Box>
        ))}
      </Box>
      <Box className='mt-2 flex flex-row gap-2'>
        <Field
          spellCheck={false}
          autoCorrect={false}
          aria-label={t.newAlias}
          className={cn(DETAIL_FIELD, 'min-w-0 flex-1')}
          value={alias}
          onChange={setAlias}
          onSubmit={addAlias}
        />
        <DetailButton
          label={t.addAlias}
          disabled={!alias.trim()}
          onClick={addAlias}
        />
      </Box>
    </Box>
  );

  const deleteEntity = (force: boolean) => {
    const res = run('entity.delete', {
      entityId: entity.id,
      ...(force ? { force: true } : {}),
    });
    if (res.ok) onDeleted();
    else if (!force && (res.detail?.tagIds || res.detail?.locationElementIds))
      setDeleteBlocked(true);
  };

  const addAgeButton = (
    <DetailButton
      label={t.addAge}
      testID='add-age'
      onClick={() => onSelectStage(addAge(host, entity))}
    />
  );
  const errorLine = error ? (
    <DynamicText as='p' className={ERROR}>
      {error}
    </DynamicText>
  ) : null;

  if (stage) {
    // One life stage: its skeleton alone (name, aliases and occurrences belong to the character).
    return (
      <DetailFrame
        actions={printButton}
        stageId={stage.id}
        footer={addAgeButton}
      >
        <Box className='flex flex-col'>
          <LinkButton
            small
            label={fill(t.backToCharacter, { name: entity.name })}
            onClick={() => onSelectStage(null)}
          />
          <DynamicText
            as='p'
            testID='stage-heading'
            className={
              WEB
                ? 'mt-1 text-sm text-muted-foreground'
                : 'mt-1 text-[13px] text-muted-foreground'
            }
          >
            {fill(t.stageHeading, {
              name: entity.name,
              age: stageLabel(stage),
            })}
          </DynamicText>
        </Box>

        <GenerateSkeletonBox
          existing={stage.skeleton}
          onApply={merged => {
            setStageSkeleton(host, entity, stage.id, merged);
            setSkeletonVersion(v => v + 1);
          }}
        />
        <CharacterSkeletonEditor
          key={`${stage.id}-${skeletonVersion}`}
          skeleton={stage.skeleton}
          onFieldCommit={(key, value) =>
            setStageField(host, entity, stage.id, key, value)
          }
        />

        <DangerZone
          pending={stageDeletePending}
          setPending={setStageDeletePending}
          prompt={t.deleteStagePrompt}
          confirmLabel={t.deleteStageConfirm}
          triggerLabel={t.deleteStage}
          cancelLabel={t.cancel}
          onDelete={() => {
            deleteStage(host, entity, stage.id);
            setStageDeletePending(false);
            onSelectStage(null);
          }}
        />
      </DetailFrame>
    );
  }

  if (isNote(entity)) {
    // A note: a title and a text. It is not something a scene has, so no occurrences.
    return (
      <DetailFrame actions={printButton}>
        <CommitField
          key={entity.id}
          label={t.title}
          testID='note-title'
          seed={entity.name}
          onCommit={v => {
            if (v.trim() && v.trim() !== entity.name)
              run('entity.update', {
                entityId: entity.id,
                patch: { name: v.trim() },
              });
          }}
        />
        <DynamicText as='p' className={SUBTLE}>
          {t.note}
        </DynamicText>
        <CommitField
          key={`${entity.id}-note`}
          label={t.text}
          testID='note-body'
          rows={18}
          seed={entity.description.plain}
          onCommit={v => {
            if (v !== entity.description.plain)
              run('entity.update', {
                entityId: entity.id,
                patch: { description: v },
              });
          }}
        />
        <DangerZone
          pending={stageDeletePending}
          setPending={setStageDeletePending}
          prompt={t.deleteNotePrompt}
          confirmLabel={t.deleteNoteConfirm}
          triggerLabel={t.deleteNote}
          cancelLabel={t.cancel}
          triggerTestID='note-delete'
          confirmTestID='note-delete-confirm'
          onDelete={() => {
            setStageDeletePending(false);
            if (run('entity.delete', { entityId: entity.id, force: true }).ok)
              onDeleted();
          }}
        />
        {errorLine}
      </DetailFrame>
    );
  }

  const sceneCount = sceneCountOf(host, entity.id);
  const setting = (entity.fields as Record<string, unknown>).setting;

  return (
    <DetailFrame
      actions={printButton}
      footer={isCharacter ? addAgeButton : undefined}
    >
      <Box className='flex flex-col'>
        <CommitField
          key={entity.id}
          label={t.name}
          testID='entity-name'
          spellCheck={defaultSpellingPolicy.entityName(
            entity.kind as EntityKind
          )}
          seed={entity.name}
          onCommit={v => {
            if (v.trim() && v.trim() !== entity.name)
              run('entity.update', {
                entityId: entity.id,
                patch: { name: v.trim() },
              });
          }}
        />
        <DynamicText
          as='p'
          className={
            WEB
              ? 'mt-1 text-xs text-muted-foreground'
              : 'mt-1 text-[13px] text-muted-foreground'
          }
        >
          {plural(sceneCount, t.kindAndScenesOne, t.kindAndScenesOther, {
            kind: kindLabel(entity.kind as EntityKind),
          })}
        </DynamicText>
      </Box>

      {isCharacter ? (
        stages.length > 0 ? (
          <>
            {aliasesEditor}
            <Box className='flex flex-col'>
              <CatalogHeading as='h4' className='mb-1'>
                {t.lifeStages}
              </CatalogHeading>
              <Box as='ul' testID='life-stages' className='flex flex-col gap-1'>
                {stages.map(s => (
                  <Box as='li' key={s.id} className='flex flex-row'>
                    <LinkButton
                      label={stageLabel(s)}
                      onClick={() => onSelectStage(s.id)}
                    />
                  </Box>
                ))}
              </Box>
            </Box>
          </>
        ) : (
          <Box className='flex flex-col'>
            <CatalogHeading as='h4' className='mb-1'>
              {t.skeleton}
            </CatalogHeading>
            <Box className='mb-2 flex flex-col'>
              <GenerateSkeletonBox
                existing={getOwnSkeleton(entity)}
                onApply={merged => {
                  setOwnSkeleton(host, entity, merged);
                  setSkeletonVersion(v => v + 1);
                }}
              />
            </Box>
            <CharacterSkeletonEditor
              key={`${entity.id}-${skeletonVersion}`}
              skeleton={getOwnSkeleton(entity)}
              onFieldCommit={(key, value) =>
                setOwnSkeletonField(host, entity, key, value)
              }
              socialExtra={aliasesEditor}
            />
          </Box>
        )
      ) : (
        <>
          {isLocation ? (
            <Box className='flex flex-col'>
              <CatalogHeading as='h4' className='mb-1'>
                {t.setting}
              </CatalogHeading>
              <Box className='flex flex-row gap-2'>
                {(['int', 'ext'] as const).map(v => {
                  const selected = setting === v;
                  return (
                    <CatalogButton
                      key={v}
                      testID={`location-setting-${v}`}
                      active={selected}
                      onClick={() =>
                        run('entity.update', {
                          entityId: entity.id,
                          patch: { fields: { setting: selected ? null : v } },
                        })
                      }
                      className={cn(
                        'flex flex-row rounded border px-3',
                        WEB ? 'py-1' : 'py-[5px]',
                        // Dark on light when chosen, as both old libraries drew it (not the brand colour).
                        selected
                          ? 'border-foreground bg-foreground'
                          : 'border-border bg-card hover:bg-muted'
                      )}
                    >
                      <DynamicText
                        className={cn(
                          'text-sm',
                          selected ? 'text-background' : 'text-foreground'
                        )}
                      >
                        {v === 'int' ? t.interior : t.exterior}
                      </DynamicText>
                    </CatalogButton>
                  );
                })}
              </Box>
            </Box>
          ) : null}
          {/* Aliases are a character's only (nicknames): no other kind has them. */}
          <CommitField
            key={`${entity.id}-desc`}
            label={t.description}
            testID='entity-description'
            rows={3}
            seed={entity.description.plain}
            onCommit={v => {
              if (v !== entity.description.plain)
                run('entity.update', {
                  entityId: entity.id,
                  patch: { description: v },
                });
            }}
          />
        </>
      )}

      {isCharacter ? (
        <VoiceProfileBox
          key={`${entity.id}-voice`}
          host={host}
          name={entity.name}
          aliases={entity.aliases}
          value={readVoiceProfile(entity.attributes)}
          onChange={value =>
            run('entity.update', {
              entityId: entity.id,
              patch: voiceProfilePatch(value),
            })
          }
        />
      ) : null}
      {isCharacter ? (
        <CharacterInterviewBox
          key={`${entity.id}-interview`}
          host={host}
          name={entity.name}
          aliases={entity.aliases}
          profile={readVoiceProfile(entity.attributes)}
        />
      ) : null}
      {isCharacter ? (
        <CharacterSheetSection
          key={entity.id}
          documentId={documentId}
          characterId={entity.id}
          characterInfo={describeCharacterForImage(entity)}
          value={
            (entity.fields.characterSheet as
              CharacterVisualState | undefined) ?? null
          }
          onChange={value =>
            run('entity.update', {
              entityId: entity.id,
              patch: { fields: { characterSheet: value } },
            })
          }
          loadLooks={imageSeams?.loadLooks}
          loadSheet={imageSeams?.loadSheet}
          uploadSheet={imageSeams?.uploadSheet}
          pickImage={imageSeams?.pickImage}
        />
      ) : null}
      {isLocation ? (
        <LocationSheetSection
          key={entity.id}
          documentId={documentId}
          locationId={entity.id}
          locationName={entity.name}
          value={
            (entity.fields.locationSheet as LocationVisualState | undefined) ??
            null
          }
          onChange={value =>
            run('entity.update', {
              entityId: entity.id,
              patch: { fields: { locationSheet: value } },
            })
          }
          loadLooks={imageSeams?.loadLooks}
          loadTimeImage={imageSeams?.loadTimeImage}
          uploadTime={imageSeams?.uploadTime}
          pickImage={imageSeams?.pickImage}
          downloadImage={downloadImage}
        />
      ) : null}
      {isProp ? (
        <PropSheetSection
          key={entity.id}
          documentId={documentId}
          propId={entity.id}
          value={
            (entity.fields.propSheet as PropVisualState | undefined) ?? null
          }
          onChange={value =>
            run('entity.update', {
              entityId: entity.id,
              patch: { fields: { propSheet: value } },
            })
          }
          loadLooks={imageSeams?.loadLooks}
          loadSheet={imageSeams?.loadSheet}
          uploadSheet={imageSeams?.uploadSheet}
          pickImage={imageSeams?.pickImage}
        />
      ) : null}
      {productionKind ? (
        <ProductionImagesSection
          documentId={documentId}
          projectId={projectId}
          kind={productionKind}
          subjectId={entity.id}
          images={
            Array.isArray(entity.fields.productionImages)
              ? (entity.fields.productionImages as ProductionImage[])
              : []
          }
          onChange={value =>
            run('entity.update', {
              entityId: entity.id,
              patch: { fields: { productionImages: value } },
            })
          }
          characters={host.model
            .entities({ kind: 'character' })
            .map(character => ({ id: character.id, name: character.name }))}
          loadImage={imageSeams?.loadImage}
          pickImage={imageSeams?.pickImage}
          onChooseStyle={onChooseStyle}
        />
      ) : null}
      {isCharacter ? (
        <PolishDialogueSection host={host} entity={entity} />
      ) : null}

      <Box className='flex flex-col'>
        <CatalogHeading as='h4' className='mb-1'>
          {t.appearsIn}
        </CatalogHeading>
        {occurrences.length === 0 ? (
          <DynamicText
            as='p'
            className={
              WEB
                ? 'text-sm text-muted-foreground'
                : 'mt-1 text-[13px] text-muted-foreground'
            }
          >
            {t.notUsed}
          </DynamicText>
        ) : null}
        <Box as='ul' className='flex flex-col gap-1'>
          {occurrences.map((o, i) => (
            <Box as='li' key={`${o.elementId}-${i}`} className='flex flex-row'>
              <LinkButton
                label={sourceLabel[o.source]}
                onClick={() => onJumpTo(o.elementId)}
              />
            </Box>
          ))}
        </Box>
      </Box>

      <Box className='flex flex-col items-start border-t border-border pt-2'>
        {deleteBlocked ? (
          <Box className='flex flex-col gap-2'>
            <DynamicText as='p' className={ERROR}>
              {t.deleteBlocked}
            </DynamicText>
            <Box className='flex flex-row gap-2'>
              <DetailButton
                small
                label={t.deleteAnyway}
                onClick={() => deleteEntity(true)}
              />
              <DetailButton
                small
                label={t.cancel}
                onClick={() => setDeleteBlocked(false)}
              />
            </Box>
          </Box>
        ) : (
          <DetailButton
            small
            label={t.delete}
            onClick={() => deleteEntity(false)}
          />
        )}
      </Box>

      {errorLine}
    </DetailFrame>
  );
}
