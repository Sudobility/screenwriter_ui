import { useState } from 'react';
import { Box, Text } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import type { NoteFixSuggestion } from '@sudobility/screenwriter_types';
import {
  applyFix,
  fixEdits,
  runTonePass,
  type NoteFixContext,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  ChipSelect,
  Section,
  StatusLine,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { plural } from '../texts';
import { LIST_GAP, RUN_BUTTON, WEB } from './chat';

export interface ToneSectionProps {
  host: ScriptEditorHost;
  /** The scene to retone. Without one, the flow reports that there is no scene. */
  sceneId?: string;
  /** Called with the first line an applied pass changed. */
  onJumpTo(sceneId: string): void;
}

/** The tones, as the AI is asked for them (their shown names are the `tone.tones` texts, in this order). */
export const TONES = [
  'darker',
  'lighter',
  'funnier',
  'more tense',
  'more romantic',
  'more formal',
  'more casual',
  'pulpier',
] as const;

type Outcome =
  { kind: 'noScene' } | { kind: 'stale' } | { kind: 'applied'; count: number };

/**
 * Tonal pass: rewrite the current scene toward a chosen tone, keeping what
 * happens. The AI returns per-element edits, previewed before / after and
 * applied as ordinary commands through the shared note-fix machinery (so a
 * line edited since the AI saw it is never overwritten).
 */
export function ToneSection({ host, sceneId, onJumpTo }: ToneSectionProps) {
  const t = useTexts().tone;
  const ai = useAiActions();
  const [tone, setTone] = useState<string>(TONES[0]);
  const [state, setState] = useState<{
    ctx: NoteFixContext;
    result: NoteFixSuggestion;
  } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const run = async () => {
    setState(null);
    setOutcome(null);
    const out = await runTonePass(ai, host, sceneId, tone);
    if (out.status === 'no-scene') {
      setOutcome({ kind: 'noScene' });
      return;
    }
    if (out.status === 'ok') setState({ ctx: out.ctx, result: out.result });
  };

  const apply = () => {
    if (!state) return;
    const r = applyFix(host, state.ctx, state.result);
    setState(null);
    if (r.applied === 0 && r.stale > 0) setOutcome({ kind: 'stale' });
    else {
      setOutcome({ kind: 'applied', count: r.applied });
      if (r.firstId) onJumpTo(r.firstId);
    }
  };

  const edits = state ? fixEdits(state.ctx, state.result) : [];

  return (
    <Section testID='ai-tone-section' title={t.heading} description={t.blurb}>
      {/* Web: the menu beside the button. React Native: the chips over a full-width button. */}
      <Box className={WEB ? 'flex flex-row gap-1' : 'flex flex-col gap-1.5'}>
        <ChipSelect
          testID='ai-tone-select'
          className={WEB ? 'min-w-0 flex-1' : undefined}
          label={t.select}
          options={TONES.map((value, i) => ({
            value,
            label: t.tones[i] ?? value,
          }))}
          value={tone}
          onChange={setTone}
          disabled={ai.busy}
        />
        <AiRunButton
          testID='ai-tone-button'
          label={t.run}
          busy={ai.busy}
          disabled={!ai.available}
          onClick={() => void run()}
        />
      </Box>
      <AiNotices ai={ai} showTestBanner={false} />
      {outcome ? (
        <StatusLine testID='ai-tone-applied'>
          {outcome.kind === 'applied'
            ? plural(outcome.count, t.appliedOne, t.appliedOther)
            : t[outcome.kind]}
        </StatusLine>
      ) : null}
      {state ? (
        <Box
          testID='ai-tone-result'
          className='flex flex-col gap-2 rounded border border-border bg-card p-2'
        >
          <Text size='xs'>{state.result.summary}</Text>
          {edits.length === 0 ? (
            <Text size='xs' color='muted'>
              {t.noChanges}
            </Text>
          ) : (
            <Box as='ul' className={`flex flex-col ${LIST_GAP}`}>
              {edits.map(e => (
                // Web: one line of text that wraps. React Native: three
                // texts in a wrapping row.
                <Box
                  key={e.id}
                  as='li'
                  testID='ai-tone-edit'
                  className={
                    WEB
                      ? 'rounded bg-muted p-1 text-xs'
                      : 'flex flex-row flex-wrap rounded bg-muted p-1'
                  }
                >
                  <DynamicText className='text-xs text-muted-foreground line-through'>
                    {e.before}
                  </DynamicText>
                  <DynamicText className='mx-1 text-xs text-muted-foreground'>
                    →
                  </DynamicText>
                  <DynamicText className='text-xs text-foreground'>
                    {e.after === null ? t.cut : e.after}
                  </DynamicText>
                </Box>
              ))}
            </Box>
          )}
          {edits.length > 0 ? (
            <AiRunButton
              testID='ai-tone-apply'
              className={RUN_BUTTON}
              label={t.apply}
              disabled={ai.busy}
              onClick={apply}
            />
          ) : null}
        </Box>
      ) : null}
    </Section>
  );
}
