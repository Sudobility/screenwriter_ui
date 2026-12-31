import type { ReactNode } from 'react';
import { Text, cn, Box, type DataAttributes } from '@sudobility/ui/components';
import { DynamicText } from './DynamicText';

export interface SectionHeadingProps {
  children: ReactNode;
  className?: string;
}

/** The small uppercase heading of a panel section (an `h3` on the web). */
export function SectionHeading({ children, className }: SectionHeadingProps) {
  return (
    <DynamicText
      as='h3'
      className={cn(
        'text-xs font-semibold uppercase text-muted-foreground',
        className
      )}
    >
      {children}
    </DynamicText>
  );
}

export interface SectionProps {
  /** On the section's container. */
  testID?: string;
  /** Drawn as a `SectionHeading`. */
  title?: string;
  /** One muted line under the title saying what the section does. */
  description?: string;
  /** Extra classes of the container (a flex column with `gap-2`). */
  className?: string;
  children?: ReactNode;
}

/** A titled block of a panel (a `section` on the web): heading, description, then the children in a column. */
export function Section({
  testID,
  title,
  description,
  className,
  children,
}: SectionProps) {
  return (
    <Box
      as='section'
      testID={testID}
      className={cn('flex flex-col gap-2', className)}
    >
      {title ? <SectionHeading>{title}</SectionHeading> : null}
      {description ? (
        <Text size='xs' color='muted'>
          {description}
        </Text>
      ) : null}
      {children}
    </Box>
  );
}

export interface StatusLineProps {
  /** On the line itself. */
  testID?: string;
  /** `muted` (default): a result or hint. `error`: a failure, announced as an alert. `success`: done. */
  tone?: 'muted' | 'error' | 'success';
  /** `data-*` attributes for the web. React Native ignores them. */
  data?: DataAttributes;
  className?: string;
  children: ReactNode;
}

const TONE = {
  muted: 'text-muted-foreground',
  error: 'text-destructive',
  success: 'text-success',
} as const;

/**
 * One small line of feedback under a control ("Applied 3 edits.", an error):
 * a `p` on the web, a `Text` on React Native, with the test id on the line
 * itself.
 */
export function StatusLine({
  testID,
  tone = 'muted',
  data,
  className,
  children,
}: StatusLineProps) {
  return (
    <DynamicText
      as='p'
      testID={testID}
      role={tone === 'error' ? 'alert' : 'status'}
      data={data}
      className={cn('text-xs', TONE[tone], className)}
    >
      {children}
    </DynamicText>
  );
}
