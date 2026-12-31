import { useMemo, useState } from 'react';
import { Box, Text } from '@sudobility/ui/components';
import type { ScriptEditorHost } from '@sudobility/writing_ui';
import type {
  AgentActResult,
  AgentOperation,
} from '@sudobility/screenwriter_types';
import { applyAgentOperation, runAgentAct } from '@sudobility/screenwriter_lib';
import {
  AiNotices,
  OutlineButton,
  Section,
  StatusLine,
  useAiActions,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill } from '../texts';
import type { AitextTexts } from '../texts/aitext';
import { AskRow, LIST_GAP, WEB } from './chat';

export interface AgentActSectionProps {
  host: ScriptEditorHost;
  /** Called with the scene a just-applied comment was put on. */
  onJumpTo(sceneId: string): void;
}

/** One proposed operation in words. */
export function describeAgentOperation(
  op: AgentOperation,
  t: AitextTexts['agentAct']
): string {
  return op.kind === 'comment'
    ? fill(t.comment, { category: op.category, body: op.body }) +
        (op.suggestion
          ? fill(t.commentSuggestion, { suggestion: op.suggestion })
          : '')
    : fill(t.rename, { from: op.from, to: op.to });
}

/**
 * The AI agent that can ACT: it turns an instruction into a plan and a list
 * of typed operations (flag a scene with a comment, rename a character). It
 * never changes anything on its own: the writer applies each operation with
 * its own button, and every apply is an ordinary undoable command.
 */
export function AgentActSection({ host, onJumpTo }: AgentActSectionProps) {
  const t = useTexts().agentAct;
  const ai = useAiActions();
  const [instruction, setInstruction] = useState('');
  const [result, setResult] = useState<AgentActResult | null>(null);
  const [done, setDone] = useState<Record<number, string>>({});

  const headingOf = useMemo(
    () =>
      new Map(
        host.model
          .scenes()
          .map(s => [String(s.id), s.headingText || t.untitledScene])
      ),
    // A new `result` re-reads the headings.
    [host, result, t.untitledScene]
  );

  const propose = async () => {
    if (!instruction.trim()) return;
    setResult(null);
    setDone({});
    const out = await runAgentAct(ai, host, instruction);
    if (out.status === 'ok') setResult(out.result);
  };

  const applyOp = (op: AgentOperation, i: number) => {
    const { message, jumpToSceneId } = applyAgentOperation(host, op);
    setDone(d => ({ ...d, [i]: message }));
    if (jumpToSceneId) onJumpTo(jumpToSceneId);
  };

  return (
    <Section testID='ai-agent-section' title={t.heading} description={t.blurb}>
      <AskRow
        ai={ai}
        value={instruction}
        onChange={setInstruction}
        onSend={() => void propose()}
        placeholder={t.placeholder}
        sendLabel={t.propose}
        inputTestID='ai-agent-input'
        sendTestID='ai-agent-propose'
        enterKeyHint='go'
      />
      <AiNotices ai={ai} showTestBanner={false} />
      {result ? (
        <Box
          testID='ai-agent-result'
          className='flex flex-col gap-2 rounded border border-border bg-card p-2'
        >
          <StatusLine testID='ai-agent-message'>{result.message}</StatusLine>
          {result.operations.length === 0 ? (
            <Text size='xs' color='muted'>
              {t.noActions}
            </Text>
          ) : (
            <Box as='ul' className={`flex flex-col ${LIST_GAP}`}>
              {result.operations.map((op, i) => {
                const text = describeAgentOperation(op, t);
                return (
                  <Box
                    key={i}
                    as='li'
                    testID='ai-agent-op'
                    data={{ kind: op.kind }}
                    className='flex flex-row items-start gap-2 rounded bg-muted p-1.5'
                  >
                    <Box className='flex min-w-0 flex-1 flex-col'>
                      <Text size='xs'>
                        {op.kind === 'comment'
                          ? text.replace(
                              op.sceneId,
                              headingOf.get(op.sceneId) ?? op.sceneId
                            )
                          : text}
                        {/* What applying it did, on the same line, after the description. */}
                        {done[i] ? (
                          <DynamicText
                            testID='ai-agent-op-done'
                            className='ml-1 text-xs text-muted-foreground'
                          >
                            {/* A margin does not space nested text on React Native. */}
                            {WEB ? '' : '  '}
                            {fill(t.done, { message: done[i] })}
                          </DynamicText>
                        ) : null}
                      </Text>
                    </Box>
                    <OutlineButton
                      testID='ai-agent-op-apply'
                      label={t.apply}
                      className={WEB ? 'py-0.5' : undefined}
                      disabled={!!done[i]}
                      onClick={() => applyOp(op, i)}
                    />
                  </Box>
                );
              })}
            </Box>
          )}
        </Box>
      ) : null}
    </Section>
  );
}
