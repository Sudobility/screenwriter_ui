import { useMemo } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { diffWords } from '@sudobility/screenwriter_lib';
import { DynamicText } from './DynamicText';

export interface WordDiffProps {
  before: string;
  after: string;
  /** Which side to draw: deletions are marked on `before`, additions on `after`. */
  side: 'before' | 'after';
}

// The web marks a deletion with `<del>` (struck through by the browser) and
// an addition with `<ins>`; React Native tints the run and does not strike.
const ROOT =
  UI_PLATFORM === 'web'
    ? 'whitespace-pre-wrap font-mono text-sm text-foreground'
    : 'font-mono text-[13px] text-foreground';
const DEL = 'bg-destructive/10 text-destructive';
const ADD = 'bg-success/10 text-success no-underline';

/** One side of a word-level before / after diff (`ai-diff-before` / `ai-diff-after`). */
export function WordDiff({ before, after, side }: WordDiffProps) {
  const parts = useMemo(() => diffWords(before, after), [before, after]);
  return (
    <DynamicText as='p' testID={`ai-diff-${side}`} className={ROOT}>
      {parts.map((p, i) =>
        p.op === 'same' ? (
          <DynamicText key={i}>{p.text}</DynamicText>
        ) : side === 'before' && p.op === 'del' ? (
          <DynamicText key={i} as='del' className={DEL}>
            {p.text}
          </DynamicText>
        ) : side === 'after' && p.op === 'add' ? (
          <DynamicText key={i} as='ins' className={ADD}>
            {p.text}
          </DynamicText>
        ) : null
      )}
    </DynamicText>
  );
}
