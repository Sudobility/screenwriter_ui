import type { ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, ScrollArea, Text } from '@sudobility/ui/components';
import type { AiActions } from '@sudobility/screenwriter_lib';
import type { AssistantRole } from '@sudobility/screenwriter_types';
import { AiRunButton } from '../common';
import { Field } from '../common/Field';

/** How many earlier turns are sent along with a question. */
export const HISTORY_TURNS = 8;

export const WEB = UI_PLATFORM === 'web';

/**
 * A section's own run button: as wide as its label on the web (an inline
 * button there), the full width of the section on React Native.
 */
export const RUN_BUTTON = WEB ? 'self-start' : undefined;

/** The space between the rows of a result list: tighter on the web. */
export const LIST_GAP = WEB ? 'gap-1' : 'gap-2';

export interface ChatMessage {
  role: AssistantRole;
  text: string;
}

// Static class names (Tailwind reads them from the source).
const MAX_HEIGHT = { 224: 'max-h-56', 256: 'max-h-64' } as const;

/**
 * The transcript of the two chats of this area (the script assistant and
 * the character interview): a bordered, scrolling list, one item per turn.
 * `prefix` is what stands before a turn's text ("You: ", the character's
 * name); `renderExtra` adds something under a turn (cited scenes).
 *
 * Web: a `ul` that scrolls itself, with the test id, and one `li` per turn.
 * React Native: a bordered box around a scroll view.
 */
export function ChatLog<M extends ChatMessage>({
  messages,
  testID,
  itemTestID,
  maxHeight,
  prefix,
  renderExtra,
}: {
  messages: readonly M[];
  testID: string;
  itemTestID: string;
  maxHeight: keyof typeof MAX_HEIGHT;
  prefix(message: M): string;
  renderExtra?(message: M): ReactNode;
}) {
  if (messages.length === 0) return null;
  const turns = messages.map((m, i) => (
    <Box
      key={i}
      as='li'
      testID={itemTestID}
      data={{ role: m.role }}
      className='flex flex-col'
    >
      <Text
        size='xs'
        weight={m.role === 'user' ? 'medium' : undefined}
        // A question is one line of the writer's; an answer keeps its line breaks.
        className={m.role === 'user' ? undefined : 'whitespace-pre-wrap'}
      >
        {prefix(m)}
        {m.text}
      </Text>
      {renderExtra?.(m)}
    </Box>
  ));
  if (WEB) {
    return (
      <Box
        as='ul'
        testID={testID}
        className={`flex flex-col gap-2 overflow-y-auto rounded border border-border bg-card p-2 ${MAX_HEIGHT[maxHeight]}`}
      >
        {turns}
      </Box>
    );
  }
  return (
    <Box
      testID={testID}
      className='flex flex-col rounded-md border border-border bg-card p-2'
    >
      <ScrollArea maxHeight={maxHeight}>
        <Box className='flex flex-col gap-2'>{turns}</Box>
      </ScrollArea>
    </Box>
  );
}

/** The question field with its send button (Enter sends too). */
export function AskRow({
  ai,
  value,
  onChange,
  onSend,
  placeholder,
  sendLabel,
  inputTestID,
  sendTestID,
  enterKeyHint = 'send',
}: {
  ai: AiActions;
  value: string;
  onChange(value: string): void;
  onSend(): void;
  placeholder: string;
  sendLabel: string;
  inputTestID: string;
  sendTestID: string;
  enterKeyHint?: 'send' | 'go';
}) {
  return (
    <Box
      className={
        WEB ? 'flex flex-row gap-1' : 'flex flex-row items-center gap-1.5'
      }
    >
      <Field
        className='flex-1 text-xs'
        testID={inputTestID}
        aria-label={placeholder}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={ai.busy}
        enterKeyHint={enterKeyHint}
        onSubmit={onSend}
      />
      <AiRunButton
        testID={sendTestID}
        label={sendLabel}
        busy={ai.busy}
        disabled={!ai.available || !value.trim()}
        onClick={onSend}
      />
    </Box>
  );
}
