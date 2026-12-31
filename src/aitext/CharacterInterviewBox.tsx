import { useState } from 'react';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import type { VoiceProfile } from '@sudobility/screenwriter_types';
import { runCharacterInterview } from '@sudobility/screenwriter_lib';
import { AiNotices, Section, useAiActions } from '../common';
import { useTexts } from '../host';
import { fill } from '../texts';
import { AskRow, ChatLog, HISTORY_TURNS, type ChatMessage } from './chat';

export interface CharacterInterviewBoxProps {
  host: ScriptEditorHost;
  /** The character's name. */
  name: string;
  aliases: string[];
  /** Their voice profile, if one has been generated. */
  profile: VoiceProfile | null;
}

/**
 * Interview a character: a chat role-played in their voice, grounded in
 * their own lines (and voice profile, if one has been generated). Read-only:
 * a way to test a character's voice and motives, never a change to the
 * script.
 */
export function CharacterInterviewBox({
  host,
  name,
  aliases,
  profile,
}: CharacterInterviewBoxProps) {
  const t = useTexts().characterInterview;
  const ai = useAiActions();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');

  const ask = async () => {
    const question = draft.trim();
    if (!question) return;
    const history = messages
      .slice(-HISTORY_TURNS)
      .map(m => ({ role: m.role, text: m.text }));
    setMessages(prev => [...prev, { role: 'user', text: question }]);
    setDraft('');
    const out = await runCharacterInterview(
      ai,
      host,
      name,
      aliases,
      question,
      profile,
      history
    );
    if (out.status === 'ok') {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', text: out.result.answer },
      ]);
    }
  };

  return (
    <Section
      testID='ai-interview-box'
      title={fill(t.heading, { name })}
      description={fill(t.blurb, { name })}
    >
      <ChatLog
        messages={messages}
        testID='ai-interview-messages'
        itemTestID='ai-interview-message'
        maxHeight={224}
        prefix={m => (m.role === 'user' ? t.you : fill(t.speaker, { name }))}
      />
      <AiNotices ai={ai} showTestBanner={false} />
      <AskRow
        ai={ai}
        value={draft}
        onChange={setDraft}
        onSend={() => void ask()}
        placeholder={fill(t.placeholder, { name })}
        sendLabel={t.ask}
        inputTestID='ai-interview-input'
        sendTestID='ai-interview-send'
      />
    </Section>
  );
}
