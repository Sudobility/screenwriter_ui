import { useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, PasteArea, Text, cn } from '@sudobility/ui/components';
import {
  AI_ACTION_LIMITS,
  countWords,
  type GenerateScriptResult,
  type PastedCharacter,
  type SmartPastePlotsResult,
  type SmartPasteScriptResult,
} from '@sudobility/screenwriter_types';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  SKELETON_SECTIONS,
  applyCharacters,
  applyPlots,
  headingText,
  insertRows,
  fromPasteEvent,
  pastedRows,
  planCharacters,
  planPlots,
  readClipboard as readWebClipboard,
  runGenerateScript,
  runSmartPasteCharacters,
  runSmartPastePlots,
  runSmartPasteScript,
  scriptRows,
  type CharacterPlan,
  type ClipboardText,
  type ScriptRow,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  Check,
  ChipSelect,
  Section,
  StatusLine,
  useAiActions,
  useModelTick,
} from '../common';
import { FIELD_PASTE } from '../common/control-styles';
import { useTexts } from '../host';
import { Field } from '../common/Field';
import { fill, plural } from '../texts';
import type { AisceneTexts } from '../texts/aiscene';
import {
  Card,
  FieldLabel,
  ItemList,
  ScriptElements,
  SecondaryButton,
  Strong,
  WEB,
  fillNodes,
  toggled,
} from './parts';

export type SmartPasteKind = 'characters' | 'script' | 'story' | 'plots';

const KINDS: readonly SmartPasteKind[] = [
  'characters',
  'script',
  'story',
  'plots',
];

/** How much text one request of a kind takes. */
const LIMITS: Record<SmartPasteKind, { wordsMax: number; charsMax: number }> = {
  characters: {
    wordsMax: AI_ACTION_LIMITS.pasteWordsMax,
    charsMax: AI_ACTION_LIMITS.pasteCharsMax,
  },
  script: {
    wordsMax: AI_ACTION_LIMITS.pasteScriptWordsMax,
    charsMax: AI_ACTION_LIMITS.pasteScriptCharsMax,
  },
  story: { wordsMax: Infinity, charsMax: AI_ACTION_LIMITS.storyMax },
  plots: {
    wordsMax: AI_ACTION_LIMITS.pasteWordsMax,
    charsMax: AI_ACTION_LIMITS.pasteCharsMax,
  },
};

type Texts = AisceneTexts['smartPaste'];

/** The four texts of a kind: `charactersLabel`, `charactersAbout`, … */
const kindText = (
  t: Texts,
  kind: SmartPasteKind,
  part: 'Label' | 'About' | 'Run' | 'Busy'
): string => t[`${kind}${part}`];

// The skeleton fields' names come from screenwriter_lib (they are the
// catalog's own field names), not from this library's texts.
const FIELD_LABEL: Record<string, string> = Object.fromEntries(
  Object.values(SKELETON_SECTIONS).flatMap(s =>
    s.fields.map(f => [f.key, f.label] as const)
  )
);
const fieldNames = (keys: string[]): string =>
  keys.map(k => FIELD_LABEL[k] ?? k).join(', ');

type PastedScenes = SmartPasteScriptResult['scenes'];

type Result =
  | { kind: 'characters'; characters: PastedCharacter[] }
  | { kind: 'plots'; plots: SmartPastePlotsResult }
  | { kind: 'script'; rows: ScriptRow[]; scenes: PastedScenes }
  | {
      kind: 'story';
      rows: ScriptRow[];
      scenes: PastedScenes;
      title: string | null;
    };

/** A generated script in the preview's shape: headings as text. */
const asPastedScenes = (script: GenerateScriptResult): PastedScenes =>
  script.scenes.map(s => ({
    heading: headingText(s.heading),
    elements: s.elements,
  }));

export interface SmartPasteSectionProps {
  host: ScriptEditorHost;
  /** The scene the caret is in: a script is inserted after it. */
  scene: { id: string; heading: string } | null;
  /** Called with the first element written, so the editor can show it. */
  onInserted(firstElementId: string): void;
  /**
   * Reads the clipboard. Default on the web: the browser's clipboard (styled
   * text keeps its structure). React Native has no clipboard of its own, so
   * its app passes one (e.g. from `@react-native-clipboard/clipboard`);
   * without it the clipboard is never read and the text is typed or pasted
   * into the box.
   */
  readClipboard?(): Promise<ClipboardText>;
}

/**
 * Smart Paste: pick what the clipboard holds (characters, a script, a story,
 * plots), the text is read from the clipboard, the AI turns it into
 * structured data, and the result is shown first. Nothing is written until
 * "Apply"; what is written goes through ordinary document commands, so the
 * Catalog and the script update at once and it can be undone.
 */
export function SmartPasteSection({
  host,
  scene,
  onInserted,
  readClipboard = UI_PLATFORM === 'web' ? readWebClipboard : undefined,
}: SmartPasteSectionProps) {
  useModelTick(host);
  const texts = useTexts();
  const t = texts.smartPaste;
  const ai = useAiActions();
  const [kind, setKind] = useState<SmartPasteKind | ''>('');
  const [clip, setClip] = useState<ClipboardText | null>(null);
  const [clipError, setClipError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);

  const read = async () => {
    if (!readClipboard) return;
    if (!WEB) {
      // React Native reads on request only, and keeps what is in the box
      // when the clipboard has nothing to give.
      setClipError(null);
      try {
        const c = await readClipboard();
        if (c.text) setClip(c);
        else setClipError(t.clipEmpty);
      } catch {
        setClipError(t.clipDenied);
      }
      return;
    }
    setResult(null);
    setNote(null);
    ai.clearError();
    try {
      const c = await readClipboard();
      setClip(c);
      setClipError(c.text ? null : t.clipEmpty);
    } catch {
      setClip(null);
      setClipError(t.clipDenied);
    }
  };

  // The web reads the clipboard as soon as a kind is chosen; on React Native
  // the writer types or pastes into the box, or presses "Read clipboard".
  const choose = (next: SmartPasteKind) => {
    setKind(next);
    if (WEB) void read();
  };

  const limits = kind ? LIMITS[kind] : null;
  const text = clip?.text ?? '';
  const words = countWords(text);
  const tooLong =
    !!limits && (words > limits.wordsMax || text.length > limits.charsMax);

  const run = async () => {
    if (!kind || !text || tooLong) return;
    setResult(null);
    setNote(null);
    setUnticked(new Set());
    if (kind === 'characters') {
      const out = await runSmartPasteCharacters(
        ai,
        host,
        text,
        AI_ACTION_LIMITS.pasteKnownNamesMax
      );
      if (out.status === 'ok') {
        setResult({ kind, characters: out.result.characters });
      }
    } else if (kind === 'plots') {
      const out = await runSmartPastePlots(ai, text);
      if (out.status === 'ok') setResult({ kind, plots: out.result });
    } else if (kind === 'script') {
      const out = await runSmartPasteScript(ai, text);
      if (out.status === 'ok') {
        setResult({
          kind,
          scenes: out.result.scenes,
          rows: pastedRows(out.result.scenes),
        });
      }
    } else {
      const out = await runGenerateScript(ai, text);
      if (out.status === 'ok') {
        setResult({
          kind,
          title: out.result.title,
          scenes: asPastedScenes(out.result),
          rows: scriptRows(out.result),
        });
      }
    }
  };

  const done = (message: string) => {
    setNote(message);
    setResult(null);
    setClip(null);
    setKind('');
  };

  const apply = () => {
    if (!result) return;
    if (result.kind === 'characters') {
      const r = applyCharacters(
        host,
        result.characters.filter(c => !unticked.has(c.name))
      );
      const part = (names: string[], one: string, other: string) =>
        names.length
          ? plural(names.length, one, other, { names: names.join(', ') })
          : '';
      const parts = [
        part(r.created, t.charactersAddedOne, t.charactersAddedOther),
        part(r.updated, t.charactersUpdated, t.charactersUpdated),
        part(r.failed, t.charactersFailed, t.charactersFailed),
      ].filter(Boolean);
      done(
        fill(t.charactersDone, {
          changes: parts.length ? parts.join('; ') : t.nothingToChange,
        })
      );
    } else if (result.kind === 'plots') {
      const changes = applyPlots(host, result.plots);
      const written = changes.filter(c => c.kind !== 'kept');
      const kept = changes.length - written.length;
      done(
        fill(t.plotsDone, {
          changes:
            (written.length
              ? plural(written.length, t.plotsWrittenOne, t.plotsWrittenOther, {
                  names: written.map(c => c.name).join(', '),
                })
              : t.nothingToChange) +
            (kept ? plural(kept, t.plotsKeptOne, t.plotsKeptOther) : ''),
        })
      );
    } else {
      const r = insertRows(host, result.rows, scene?.id);
      const inserted = plural(r.written, t.insertedOne, t.insertedOther);
      done(
        (scene
          ? fill(t.insertedAfter, {
              inserted,
              heading: scene.heading || t.theCurrentScene,
            })
          : fill(t.insertedAtEnd, { inserted })) +
          (r.skipped > 0
            ? fill(texts.aiScene.skippedNoStyle, { count: r.skipped })
            : '') +
          texts.aiScene.undoHint
      );
      if (r.firstId) onInserted(r.firstId);
    }
  };

  const plans: CharacterPlan[] =
    result?.kind === 'characters'
      ? planCharacters(host, result.characters)
      : [];
  const chosen = plans.filter(p => p.changes && !unticked.has(p.name));
  const plotChanges =
    result?.kind === 'plots' ? planPlots(host, result.plots) : [];

  const options = KINDS.map(k => ({
    value: k,
    label: kindText(t, k, 'Label'),
  }));
  const wordsLine = clip?.styled
    ? plural(words, t.wordsStyledOne, t.wordsStyledOther)
    : plural(words, t.wordsPlainOne, t.wordsPlainOther);

  const box = (
    <FieldLabel label={t.boxLabel} className={WEB ? undefined : 'gap-2'}>
      {/*
        The web box stays empty and catches a paste, reading the clipboard's
        styled flavour (a browser only hands that over in a paste event).
        React Native has no such event: what is typed or pasted in the field
        is the text, never styled.
      */}
      <PasteArea
        preventDefault
        className='flex flex-col'
        onPaste={({ text: plain, html }) => {
          const c = fromPasteEvent({
            getData: (type: string) =>
              type === 'text/html' ? (html ?? '') : plain,
          } as unknown as Parameters<typeof fromPasteEvent>[0]);
          setClip(c);
          setClipError(c.text ? null : t.pasteEmpty);
        }}
      >
        <Field
          multiline
          rows={3}
          testID='smart-paste-box'
          aria-label={t.boxLabel}
          placeholder={t.boxPlaceholder || undefined}
          className={cn(FIELD_PASTE, WEB ? undefined : 'min-h-[72px]')}
          value={WEB ? '' : text}
          onChange={
            WEB
              ? () => {}
              : // An emptied field on React Native is not a failed paste.
                value => setClip({ text: value, styled: false })
          }
        />
      </PasteArea>
    </FieldLabel>
  );

  const discard = (
    <SecondaryButton
      testID='smart-paste-discard'
      label={texts.aiScene.discard}
      onClick={() => setResult(null)}
    />
  );

  return (
    <Section
      testID='smart-paste-section'
      title={t.heading}
      description={t.blurb}
    >
      {WEB ? (
        // Nothing is chosen at first: the trigger shows its placeholder.
        <ChipSelect
          as='menu'
          testID='smart-paste-select'
          label={t.select}
          placeholder={t.select}
          triggerClassName='w-full bg-card'
          options={options}
          value={kind}
          onChange={v => choose(v as SmartPasteKind)}
          disabled={ai.busy || !ai.available}
        />
      ) : (
        <ChipSelect
          as='chips'
          testID='smart-paste-select'
          label={t.select}
          options={options}
          value={kind}
          onChange={v => choose(v as SmartPasteKind)}
          disabled={ai.busy || !ai.available}
        />
      )}

      {kind && limits ? (
        <Box
          testID='smart-paste-source'
          data={{ kind }}
          className='flex flex-col gap-2'
        >
          <Text size='xs' color='muted'>
            {kindText(t, kind, 'About')}
          </Text>
          {clipError ? (
            <Box
              role='alert'
              testID='smart-paste-clip-error'
              className='flex flex-col rounded border border-warning bg-warning/10 p-2'
            >
              <Text size='xs' color='warning'>
                {clipError}
              </Text>
            </Box>
          ) : null}
          {/* The web shows what it read; React Native keeps the text editable. */}
          {text && WEB ? (
            <Box
              testID='smart-paste-clipboard'
              className='flex flex-col gap-1 rounded border border-border bg-card p-2'
            >
              <Box testID='smart-paste-words' className='flex flex-col'>
                <Text color='muted' className='text-[11px]'>
                  {wordsLine}
                </Text>
              </Box>
              <Box testID='smart-paste-excerpt' className='flex flex-col'>
                <Text size='xs' lineClamp={4} className='whitespace-pre-wrap'>
                  {text.slice(0, 400)}
                  {text.length > 400 ? '...' : ''}
                </Text>
              </Box>
            </Box>
          ) : (
            <>
              {box}
              {text ? (
                <Box testID='smart-paste-words' className='flex flex-col'>
                  <Text color='muted' className='text-[11px]'>
                    {wordsLine}
                  </Text>
                </Box>
              ) : null}
            </>
          )}
          {tooLong ? (
            <Box
              role='alert'
              testID='smart-paste-too-long'
              className='flex flex-col rounded border border-destructive bg-destructive/10 p-2'
            >
              <Text size='xs' color='danger'>
                {Number.isFinite(limits.wordsMax)
                  ? fill(t.tooLongWords, {
                      kind: kindText(t, kind, 'Label'),
                      max: limits.wordsMax.toLocaleString('en'),
                    })
                  : fill(t.tooLongChars, {
                      kind: kindText(t, kind, 'Label'),
                      max: limits.charsMax.toLocaleString('en'),
                    })}
              </Text>
            </Box>
          ) : null}
          <Box className='flex flex-row flex-wrap gap-2'>
            <AiRunButton
              testID='smart-paste-run'
              label={kindText(t, kind, 'Run')}
              busy={ai.busy}
              busyLabel={kindText(t, kind, 'Busy')}
              disabled={!text || tooLong || !ai.available}
              onClick={() => void run()}
            />
            {readClipboard ? (
              <SecondaryButton
                testID='smart-paste-reread'
                label={t.reread}
                disabled={ai.busy}
                onClick={() => void read()}
              />
            ) : null}
          </Box>
        </Box>
      ) : null}

      <AiNotices ai={ai} showCredits showTestBanner={false} />
      {note ? <StatusLine testID='smart-paste-note'>{note}</StatusLine> : null}

      {result?.kind === 'characters' ? (
        <Box
          testID='smart-paste-result'
          data={{ kind: 'characters' }}
          className='flex flex-col gap-2'
        >
          {plans.length === 0 ? (
            <Text size='xs' color='muted'>
              {t.noCharacters}
            </Text>
          ) : null}
          <ItemList className='gap-1'>
            {plans.map(p => (
              <Card
                key={p.name}
                as='li'
                testID='smart-paste-character'
                data={{
                  status: !p.entityId ? 'new' : p.changes ? 'update' : 'same',
                }}
              >
                {/* The web's label: a click anywhere on the character ticks it. */}
                <Box as='label' className='flex flex-row items-start gap-2'>
                  <Check
                    className='mt-0.5'
                    aria-label={fill(t.applyCharacter, { name: p.name })}
                    disabled={!p.changes}
                    checked={p.changes && !unticked.has(p.name)}
                    onChange={() => setUnticked(u => toggled(u, p.name))}
                  />
                  <Box className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <Text
                      weight='medium'
                      className={WEB ? 'text-sm' : 'text-[13px]'}
                    >
                      {p.existingName ?? p.name}{' '}
                      <Text
                        as='span'
                        color='muted'
                        transform='uppercase'
                        className='text-[10px] font-normal'
                      >
                        {!p.entityId
                          ? t.badgeNew
                          : p.changes
                            ? t.badgeExisting
                            : t.badgeSame}
                      </Text>
                    </Text>
                    {p.stages.map((s, i) => (
                      <Box
                        key={i}
                        testID='smart-paste-stage'
                        data={{ kind: s.kind }}
                        className='flex flex-col'
                      >
                        <Text size='xs'>
                          {s.kind === 'new'
                            ? fill(p.entityId ? t.stageAdds : t.stageNew, {
                                age: s.age,
                                fields:
                                  fieldNames(
                                    s.filled.filter(k => k !== 'age')
                                  ) || t.stageAgeOnly,
                              })
                            : s.kind === 'fill'
                              ? fill(t.stageFills, {
                                  age: s.age,
                                  fields: fieldNames(s.filled),
                                })
                              : fill(t.stageSame, { age: s.age })}
                        </Text>
                      </Box>
                    ))}
                    {p.newAliases.length > 0 ? (
                      <Text size='xs'>
                        {fill(t.aliases, { names: p.newAliases.join(', ') })}
                      </Text>
                    ) : null}
                  </Box>
                </Box>
              </Card>
            ))}
          </ItemList>
          <Box className='flex flex-row gap-2'>
            <AiRunButton
              testID='smart-paste-apply'
              label={fill(t.applyCount, { count: chosen.length })}
              disabled={chosen.length === 0}
              onClick={apply}
            />
            {discard}
          </Box>
        </Box>
      ) : null}

      {result?.kind === 'plots' ? (
        <Box
          testID='smart-paste-result'
          data={{ kind: 'plots' }}
          className='flex flex-col gap-2'
        >
          {plotChanges.length === 0 ? (
            <Text size='xs' color='muted'>
              {t.noPlots}
            </Text>
          ) : null}
          <ItemList className='gap-1'>
            {plotChanges.map((c, i) => (
              <Card
                key={i}
                as='li'
                testID='smart-paste-plot'
                data={{ status: c.kind }}
                className='gap-0.5'
              >
                <Text
                  weight='medium'
                  className={WEB ? 'text-sm' : 'text-[13px]'}
                >
                  {c.name}{' '}
                  <Text
                    as='span'
                    color='muted'
                    transform='uppercase'
                    className='text-[10px] font-normal'
                  >
                    {c.kind === 'new'
                      ? t.plotNew
                      : c.kind === 'fill'
                        ? t.plotFill
                        : t.plotKept}
                  </Text>
                </Text>
                <Text
                  size='xs'
                  color={c.kind === 'kept' ? 'muted' : undefined}
                  className={
                    c.kind === 'kept'
                      ? 'whitespace-pre-wrap line-through'
                      : 'whitespace-pre-wrap'
                  }
                >
                  {c.text}
                </Text>
              </Card>
            ))}
          </ItemList>
          <Box className='flex flex-row gap-2'>
            <AiRunButton
              testID='smart-paste-apply'
              label={t.apply}
              disabled={!plotChanges.some(c => c.kind !== 'kept')}
              onClick={apply}
            />
            {discard}
          </Box>
        </Box>
      ) : null}

      {result?.kind === 'script' || result?.kind === 'story' ? (
        <Box
          testID='smart-paste-result'
          data={{ kind: result.kind }}
          className='flex flex-col gap-2'
        >
          {result.kind === 'story' && result.title ? (
            <Text size='sm' weight='semibold'>
              {result.title}
            </Text>
          ) : null}
          <ItemList ordered>
            {result.scenes.map((s, i) => (
              <Card key={i} as='li' testID='smart-paste-scene'>
                {s.heading ? (
                  <Text size='xs' weight='semibold'>
                    {s.heading}
                  </Text>
                ) : (
                  <Text size='xs' color='muted'>
                    {t.beforeFirstHeading}
                  </Text>
                )}
                <ScriptElements elements={s.elements} />
              </Card>
            ))}
          </ItemList>
          <Box testID='smart-paste-target' className='flex flex-col'>
            <Text size='xs' color='muted'>
              {scene
                ? WEB
                  ? fillNodes(t.targetScene, {
                      heading: (
                        <Strong size='xs'>
                          {scene.heading || texts.aiScene.untitledScene}
                        </Strong>
                      ),
                    })
                  : fill(t.targetScene, {
                      heading: scene.heading || texts.aiScene.untitledScene,
                    })
                : t.targetEnd}
            </Text>
          </Box>
          <Box className='flex flex-row gap-2'>
            <AiRunButton
              testID='smart-paste-apply'
              label={texts.aiScene.insert}
              onClick={apply}
            />
            {discard}
          </Box>
        </Box>
      ) : null}
    </Section>
  );
}
