import { createContext, useContext, type ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, Text, type DataAttributes } from '@sudobility/ui/components';

/** The web element a run of text is drawn as. */
export type DynamicTextElement =
  | 'span'
  | 'div'
  | 'del'
  | 'ins'
  | 'strong'
  | 'em'
  | 'code'
  | 'p'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'label'
  | 'figcaption';

/**
 * A run of text whose classes are its whole look: nothing is added to
 * `className`, so it sits inside a sentence (or another run) and takes the
 * size, weight and colour around it unless it states its own. The contract's
 * `Text` brings a size, a weight and a colour, which is right for a
 * paragraph of its own and wrong for a word inside one, or for an element
 * the web e2e suite reads by its tag and test id.
 *
 * - Web: the element (`as`, default `span`) with exactly `className`: the
 *   contract's `Box`, which adds no class.
 * - React Native: the contract's `Text`. A run of its own takes the `Text`
 *   defaults under its classes (a view around it hands down no text style);
 *   a run inside another run is a `Text bare`, which states nothing and so
 *   inherits the size, weight and colour of the run around it.
 */
export interface DynamicTextProps {
  className?: string;
  children?: ReactNode;
  /** A colour that is data (a revision set's colour); wins over a colour class. */
  color?: string;
  testID?: string;
  /** Web only: the element (default `span`). */
  as?: DynamicTextElement;
  /** Web only: the `title` attribute. */
  title?: string;
  /** `data-*` attributes for the web. React Native ignores them. */
  data?: DataAttributes;
  /**
   * Cut the text after this many lines. React Native: `numberOfLines`. Web:
   * only `1` is honoured (the `truncate` class; the element must be a block
   * or a flex item).
   */
  numberOfLines?: number;
  role?: 'alert' | 'status' | 'note' | 'none';
  'aria-label'?: string;
  /** Decoration: left out of the accessible name. */
  'aria-hidden'?: boolean;
}

/** React Native: whether a run is inside another run (see above). */
const InRun = createContext(false);

export function DynamicText({
  className,
  children,
  color,
  testID,
  as = 'span',
  title,
  data,
  numberOfLines,
  role,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
}: DynamicTextProps) {
  const inRun = useContext(InRun);
  if (UI_PLATFORM === 'web') {
    const dynamicStyle = color === undefined ? undefined : { color };
    return (
      <Box
        as={as}
        className={
          numberOfLines === 1
            ? ['truncate', className].filter(Boolean).join(' ')
            : className
        }
        testID={testID}
        title={title}
        data={data}
        role={role}
        aria-label={ariaLabel}
        aria-hidden={ariaHidden}
        dynamicStyle={dynamicStyle}
      >
        {children}
      </Box>
    );
  }
  return (
    <Text
      bare={inRun}
      className={className}
      testID={testID}
      numberOfLines={numberOfLines}
      role={role}
      aria-label={ariaLabel}
      dynamicStyle={color === undefined ? undefined : { color }}
    >
      <InRun.Provider value>{children}</InRun.Provider>
    </Text>
  );
}
