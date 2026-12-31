import { useState } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Text } from '@sudobility/ui/components';
import type { AiNote, NoteFixSuggestion } from '@sudobility/screenwriter_types';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import {
  applyFix,
  fixEdits,
  noteFixContext,
  runSuggestNoteFix,
  type NoteFixContext,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  BUTTON_OUTLINE,
  OutlineButton,
  StatusLine,
  WordDiff,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill } from '../texts';
import { FixFormattingButton } from '../toolbar/FixFormattingButton';

// The web's buttons here were small (`text-xs`); React Native used its usual button size.
const WEB = UI_PLATFORM === 'web';
const BUTTON_SIZE = WEB ? 'xs' : 'sm';

export interface NoteFixesProps {
  host: ScriptEditorHost;
  /** The review note (or a stored comment shaped as one). */
  note: AiNote;
  /** The scene to change when the note's own anchors name none. */
  sceneId?: string;
  /** Scrolls the editor to a scene or a line. */
  onJumpTo(id: string): void;
  /** Called after a fix was applied to the script. */
  onApplied?: () => void;
}

/**
 * Under a review note: "Suggest fixes" asks the AI for up to three different
 * ways to fix what the note describes, each shown as before/after of the
 * lines it changes, each with its own Accept. Accepting applies that one fix
 * to the script (undoable) and takes the editor there. Nothing changes until
 * Accept. A `format` note also offers the (non-AI) one-press formatting fix,
 * since that is usually what such a note is about.
 */
export function NoteFixes({
  host,
  note,
  sceneId,
  onJumpTo,
  onApplied,
}: NoteFixesProps) {
  const t = useTexts().noteFixes;
  const ai = useAiActions();
  const [ctx, setCtx] = useState<NoteFixContext | null>(null);
  const [fixes, setFixes] = useState<NoteFixSuggestion[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  if (note.severity === 'praise') return null;
  const hasScene = !!(note.anchors[0]?.sceneId ?? sceneId);
  const typeLabel = {
    action: t.typeAction,
    character: t.typeCharacter,
    parenthetical: t.typeParenthetical,
    dialogue: t.typeDialogue,
    transition: t.typeTransition,
  } as const;

  const suggest = async () => {
    setMessage(null);
    setFixes(null);
    setAccepted(false);
    const next = noteFixContext(host, note, sceneId);
    if (!next) {
      setMessage(t.noScene);
      return;
    }
    setCtx(next);
    const out = await runSuggestNoteFix(ai, next.request);
    if (out.status !== 'ok') return;
    setFixes(out.result);
    if (out.result.length === 0) setMessage(t.noFix);
  };

  const accept = (fix: NoteFixSuggestion) => {
    if (!ctx) return;
    const r = applyFix(host, ctx, fix);
    if (r.applied === 0) {
      setMessage(t.staleOnApply);
      setFixes(null);
      return;
    }
    // The other fixes were written for the text as it was: they no longer apply.
    setFixes(null);
    setAccepted(true);
    setMessage(fill(t.applied, { summary: fix.summary }));
    if (r.firstId) onJumpTo(r.firstId);
    onApplied?.();
  };

  return (
    <Box
      testID='note-fixes'
      data={{ 'note-id': note.id }}
      className='mt-2 flex flex-col gap-2'
    >
      <Box className='flex flex-row flex-wrap items-center gap-2'>
        {hasScene ? (
          <AiRunButton
            testID='note-suggest-fixes'
            variant='secondary'
            size={BUTTON_SIZE}
            label={fixes || accepted ? t.suggestOther : t.suggest}
            busyLabel={t.thinking}
            busy={ai.busy}
            disabled={!ai.available}
            onClick={() => void suggest()}
          />
        ) : null}
        {note.category === 'format' ? (
          <FixFormattingButton
            host={host}
            className={WEB ? BUTTON_OUTLINE : undefined}
          />
        ) : null}
        {!hasScene && note.category !== 'format' ? (
          <Text size='xs' color='muted' className='text-[11px]'>
            {t.aboutWhole}
          </Text>
        ) : null}
      </Box>
      <AiNotices ai={ai} showTestBanner={false} />
      {message ? (
        <StatusLine testID='note-fix-message'>{message}</StatusLine>
      ) : null}
      {fixes && ctx && fixes.length > 0 ? (
        <Box as='ol' className='flex flex-col gap-2'>
          {fixes.map((fix, i) => (
            <Box
              as='li'
              key={i}
              testID='note-fix'
              className='flex flex-col gap-1.5 rounded border border-border bg-muted p-2'
            >
              <Text size='xs' weight='medium'>
                {fill(t.fix, { n: i + 1 })}{' '}
                <Text as='span' size='xs' weight='normal'>
                  {fix.summary}
                </Text>
              </Text>
              {fixEdits(ctx, fix).map(e => (
                <Box
                  key={e.id}
                  testID='note-fix-edit'
                  data={{
                    'element-id': e.id,
                    kind: e.after === null ? 'remove' : 'replace',
                  }}
                  className='flex flex-col rounded border border-border bg-card p-1.5'
                >
                  <Text
                    size='xs'
                    color='muted'
                    transform='uppercase'
                    className='text-[10px]'
                  >
                    {e.after === null
                      ? fill(t.removed, { type: typeLabel[e.type] })
                      : typeLabel[e.type]}
                  </Text>
                  {e.after === null ? (
                    <Text size='sm' className='whitespace-pre-wrap font-mono'>
                      <DynamicText
                        as='del'
                        className='bg-destructive/10 font-mono text-sm text-destructive line-through'
                      >
                        {e.before}
                      </DynamicText>
                    </Text>
                  ) : (
                    <>
                      <WordDiff
                        before={e.before}
                        after={e.after}
                        side='before'
                      />
                      <WordDiff
                        before={e.before}
                        after={e.after}
                        side='after'
                      />
                    </>
                  )}
                </Box>
              ))}
              <Box className='flex flex-row gap-2'>
                <AiRunButton
                  testID='note-fix-accept'
                  size={BUTTON_SIZE}
                  label={t.accept}
                  onClick={() => accept(fix)}
                />
                <OutlineButton
                  testID='note-fix-show'
                  size={BUTTON_SIZE}
                  label={t.show}
                  onClick={() =>
                    onJumpTo(fixEdits(ctx, fix)[0]?.id ?? ctx.sceneId)
                  }
                />
              </Box>
            </Box>
          ))}
        </Box>
      ) : null}
      {fixes && fixes.length > 0 ? (
        <OutlineButton
          testID='note-fix-dismiss'
          size={BUTTON_SIZE}
          label={t.dismiss}
          onClick={() => setFixes(null)}
          className='self-start'
        />
      ) : null}
    </Box>
  );
}
