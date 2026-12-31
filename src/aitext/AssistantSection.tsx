import { useMemo, useState } from 'react';
import { Box, Pressable } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import { runAssistant } from '@sudobility/screenwriter_lib';
import { AiNotices, Section, useAiActions } from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { AskRow, ChatLog, HISTORY_TURNS, WEB, type ChatMessage } from './chat';

export interface AssistantSectionProps {
  host: ScriptEditorHost;
  /** Called with the scene of a pressed citation. */
  onJumpTo(sceneId: string): void;
}

interface Message extends ChatMessage {
  refs?: { sceneId: string; why: string }[];
}

/**
 * A read-only assistant that answers questions about the script ("who knows
 * about the gun by scene 20?", "list the night scenes", "summarise Maya's
 * arc"), grounded in the scenes and citing them as jump links. It does not
 * change the script.
 */
export function AssistantSection({ host, onJumpTo }: AssistantSectionProps) {
  const t = useTexts().assistant;
  const ai = useAiActions();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');

  const scenes = host.model.scenes();
  const headingOf = useMemo(
    () =>
      new Map(
        scenes.map(s => [String(s.id), s.headingText || t.untitledScene])
      ),
    [scenes, t.untitledScene]
  );

  const ask = async () => {
    const question = draft.trim();
    if (!question) return;
    const history = messages
      .slice(-HISTORY_TURNS)
      .map(m => ({ role: m.role, text: m.text }));
    setMessages(prev => [...prev, { role: 'user', text: question }]);
    setDraft('');
    const out = await runAssistant(ai, host, question, history);
    if (out.status === 'empty') {
      setMessages(prev => [...prev, { role: 'assistant', text: t.noScript }]);
      return;
    }
    if (out.status === 'ok') {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: out.result.answer,
          refs: out.result.references,
        },
      ]);
    }
  };

  return (
    <Section
      testID='ai-assistant-section'
      title={t.heading}
      description={t.blurb}
    >
      <ChatLog
        messages={messages}
        testID='ai-assistant-messages'
        itemTestID='ai-assistant-message'
        maxHeight={256}
        prefix={m => (m.role === 'user' ? t.you : '')}
        renderExtra={m =>
          m.refs && m.refs.length > 0 ? (
            <Box className='mt-0.5 flex flex-row flex-wrap gap-1'>
              {m.refs.map(r => (
                <Pressable
                  key={r.sceneId}
                  testID='ai-assistant-ref'
                  // Why the scene is cited: the button's tooltip on the web
                  // (its name stays the heading), its accessible name on
                  // React Native, as in the two old libraries.
                  title={r.why}
                  label={WEB ? undefined : r.why}
                  onClick={() => onJumpTo(r.sceneId)}
                  className='flex flex-row rounded bg-muted px-1.5 py-0.5 hover:bg-foreground/10'
                >
                  <DynamicText className='text-[10px] text-foreground'>
                    {headingOf.get(r.sceneId) ?? r.sceneId}
                  </DynamicText>
                </Pressable>
              ))}
            </Box>
          ) : null
        }
      />
      <AiNotices ai={ai} showTestBanner={false} />
      <AskRow
        ai={ai}
        value={draft}
        onChange={setDraft}
        onSend={() => void ask()}
        placeholder={t.placeholder}
        sendLabel={t.ask}
        inputTestID='ai-assistant-input'
        sendTestID='ai-assistant-send'
      />
    </Section>
  );
}
