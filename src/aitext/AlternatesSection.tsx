import { useState } from 'react';
import { Box, Pressable, Text } from '@sudobility/ui/components';
import {
  useEditorSelection,
  type ScriptEditorHost,
} from '@sudobility/writing_ui';
import {
  applyLineAlternate,
  runLineAlternates,
  type NoteFixContext,
} from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  AiRunButton,
  Section,
  StatusLine,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { RUN_BUTTON, WEB } from './chat';

export interface AlternatesSectionProps {
  host: ScriptEditorHost;
  /** Called with the scene of the line that was replaced. */
  onJumpTo(sceneId: string): void;
}

type Message = 'noCaret' | 'noLine' | 'stale' | 'replaced' | 'failed';

/**
 * Line alternates: several AI rewrites of the line under the caret. The
 * writer picks one and it replaces the line (as an ordinary command). It is
 * not stored as a persistent alternate: picking one is a plain text
 * replacement, refused if the line changed since the AI saw it.
 */
export function AlternatesSection({ host, onJumpTo }: AlternatesSectionProps) {
  const t = useTexts().alternates;
  const ai = useAiActions();
  const selection = useEditorSelection(host);
  const targetId = selection?.head.elementId
    ? String(selection.head.elementId)
    : undefined;
  const [state, setState] = useState<{
    ctx: NoteFixContext;
    targetId: string;
    stored: string;
    options: string[];
  } | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const run = async () => {
    setState(null);
    setMessage(null);
    if (!targetId) {
      setMessage('noCaret');
      return;
    }
    const out = await runLineAlternates(ai, host, targetId);
    if (out.status === 'no-line') {
      setMessage('noLine');
      return;
    }
    if (out.status === 'ok') {
      setState({
        ctx: out.ctx,
        targetId,
        stored: out.stored,
        options: out.options,
      });
    }
  };

  const choose = (text: string) => {
    if (!state) return;
    const r = applyLineAlternate(
      host,
      state.ctx,
      state.targetId,
      state.stored,
      text
    );
    setState(null);
    if (r.status === 'stale') setMessage('stale');
    else if (r.status === 'ok') {
      setMessage('replaced');
      onJumpTo(r.sceneId);
    } else setMessage('failed');
  };

  return (
    <Section
      testID='ai-alternates-section'
      title={t.heading}
      description={t.blurb}
    >
      <AiRunButton
        testID='ai-alternates-button'
        className={RUN_BUTTON}
        label={t.run}
        busy={ai.busy}
        disabled={!ai.available}
        onClick={() => void run()}
      />
      <AiNotices ai={ai} showTestBanner={false} />
      {message ? (
        <StatusLine testID='ai-alternates-msg'>{t[message]}</StatusLine>
      ) : null}
      {state ? (
        <Box
          as='ul'
          testID='ai-alternates-options'
          className={WEB ? 'flex flex-col gap-1' : 'flex flex-col gap-1.5'}
        >
          {state.options.map((o, i) => (
            <Box key={i} as='li' className='flex flex-col'>
              <Pressable
                testID='ai-alternates-option'
                onClick={() => choose(o)}
                className={
                  WEB
                    ? 'flex flex-row rounded border border-border bg-card p-1.5 hover:bg-muted'
                    : 'flex flex-row rounded border border-border bg-card p-2'
                }
              >
                <Box className='flex min-w-0 flex-1 flex-col'>
                  <Text size='xs'>{o}</Text>
                </Box>
              </Pressable>
            </Box>
          ))}
        </Box>
      ) : null}
    </Section>
  );
}
