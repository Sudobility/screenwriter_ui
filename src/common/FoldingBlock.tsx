import { useState, type ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Disclosure, Text } from '@sudobility/ui/components';

/**
 * A block that folds: the contract's `Disclosure` (the web's `details` /
 * `summary`, whose closed content stays in the page; a pressable heading
 * with an arrow on React Native, whose content is mounted when opened),
 * with a test id on the heading.
 */
export interface FoldingBlockProps {
  /** The heading: text, or nodes laid out in a row. */
  summary: NonNullable<ReactNode>;
  children: ReactNode;
  /** On the block (`details`). */
  testID?: string;
  /** On the heading (the web's `summary`; a press on it folds). */
  summaryTestID?: string;
  className?: string;
  summaryClassName?: string;
}

export function FoldingBlock({
  summary,
  children,
  testID,
  summaryTestID,
  className,
  summaryClassName,
}: FoldingBlockProps) {
  const [open, setOpen] = useState(false);
  return (
    <Disclosure
      open={open}
      onOpenChange={setOpen}
      testID={testID}
      className={className}
      summaryClassName={summaryClassName}
      summaryTestID={summaryTestID}
      // React Native's heading text is small, as its old block had it.
      summary={
        UI_PLATFORM !== 'web' && typeof summary === 'string' ? (
          <Text size='xs'>{summary}</Text>
        ) : (
          summary
        )
      }
    >
      {children}
    </Disclosure>
  );
}
