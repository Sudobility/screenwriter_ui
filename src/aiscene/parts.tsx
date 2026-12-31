import { Fragment, type ComponentProps, type ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Text, cn, Box, type DataAttributes } from '@sudobility/ui/components';
import type { ScriptElement } from '@sudobility/screenwriter_types';
import {
  AiRunButton,
  ChipSelect,
  OutlineButton,
  type ChipSelectProps,
} from '../common';
import { useTexts } from '../host';
import { DynamicText } from '../common/DynamicText';
import { fill } from '../texts';

/** The web's look and markup; React Native keeps its own where the old libraries differed. */
export const WEB = UI_PLATFORM === 'web';

/**
 * Layout of a section's run button: as wide as its label on the web; on
 * React Native it fills the section's width, as its old library's did.
 */
export const RUN_BUTTON = WEB ? 'self-start' : undefined;

/** Text size of a field on React Native (13 points); the web's is `text-sm`. */
export const FIELD_TEXT = WEB ? 'text-sm' : 'text-[13px]';

/**
 * Fills `{name}` placeholders of a text with nodes (a bold heading), so a
 * translation keeps its own word order. A placeholder without a value stays.
 */
export function fillNodes(
  text: string,
  values: Record<string, ReactNode>
): ReactNode[] {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return (
      <Fragment key={i}>
        {key !== undefined && key in values ? values[key] : part}
      </Fragment>
    );
  });
}

/** A run of bold text inside a line. */
export function Strong({
  children,
  size = 'sm',
  weight = 'bold',
}: {
  children: ReactNode;
  size?: 'xs' | 'sm';
  weight?: 'bold' | 'medium';
}) {
  return (
    <Text as='span' size={size} weight={weight}>
      {children}
    </Text>
  );
}

/** A muted run of text inside a line. */
export function Muted({
  children,
  size = 'sm',
}: {
  children: ReactNode;
  size?: 'xs' | 'sm';
}) {
  return (
    <Text as='span' size={size} color='muted'>
      {children}
    </Text>
  );
}

export interface FieldLabelProps {
  /** Drawn above the control. */
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * A control under its visible label: the web's `<label>` around both (a
 * click on the text goes to the control), a column on React Native.
 */
export function FieldLabel({ label, className, children }: FieldLabelProps) {
  return (
    <Box as='label' className={cn('flex flex-col', className)}>
      <DynamicText className='text-xs text-muted-foreground'>
        {label}
      </DynamicText>
      {children}
    </Box>
  );
}

export interface LabeledSelectProps extends ChipSelectProps {
  /** Drawn above the control. */
  label: string;
  /** The control's accessible name, when it is not the label. */
  ariaLabel?: string;
  /** Width on the web (`w-56`); React Native always takes the full width. */
  width?: string;
}

/** A `ChipSelect` under its visible label (the old `<label>` + select). */
export function LabeledSelect({
  label,
  ariaLabel,
  width = 'w-full',
  triggerClassName = 'w-full bg-card',
  ...select
}: LabeledSelectProps) {
  return (
    <FieldLabel
      label={label}
      className={WEB ? cn('gap-1', width) : 'w-full gap-2'}
    >
      <ChipSelect
        label={ariaLabel ?? label}
        triggerClassName={triggerClassName}
        {...select}
      />
    </FieldLabel>
  );
}

export interface SceneLineProps {
  /** A text with `{heading}`: "Scene: {heading}". */
  text: string;
  /** The scene the caret is in. */
  scene: { id: string; heading: string } | null;
  /** Follows the heading (a note about the scene). */
  children?: ReactNode;
}

/**
 * The line that names the scene a section works on. The web draws the
 * heading bold and, without a scene, the hint in its place; React Native
 * draws the heading plain and, without a scene, the hint alone.
 */
export function SceneLine({ text, scene, children }: SceneLineProps) {
  const texts = useTexts().aiScene;
  if (WEB) {
    return (
      <Text size='sm'>
        {fillNodes(text, {
          heading: scene ? (
            <Strong>{scene.heading || texts.untitledScene}</Strong>
          ) : (
            <Muted>{texts.chooseScene}</Muted>
          ),
        })}
        {children}
      </Text>
    );
  }
  return scene ? (
    <Text className='text-[13px]'>
      {fill(text, { heading: scene.heading || texts.untitledScene })}
      {children}
    </Text>
  ) : (
    <Text size='xs' color='muted'>
      {texts.chooseScene}
    </Text>
  );
}

export interface SecondaryButtonProps {
  label: string;
  onClick(): void;
  disabled?: boolean;
  testID?: string;
  /** The web's text size. Default `xs`. */
  size?: 'xs' | 'sm';
}

/**
 * The second button of a pair ("Discard", "Read clipboard again"): the
 * web's small outlined button; on React Native the outlined variant of the
 * run button, the same size as the first.
 */
export function SecondaryButton({
  label,
  onClick,
  disabled,
  testID,
  size,
}: SecondaryButtonProps) {
  return WEB ? (
    <OutlineButton
      testID={testID}
      size={size}
      label={label}
      disabled={disabled}
      onClick={onClick}
    />
  ) : (
    <AiRunButton
      testID={testID}
      variant='secondary'
      label={label}
      disabled={disabled}
      onClick={onClick}
    />
  );
}

/** The bordered card of a previewed item (a scene, a proposal, a plot). */
export function Card({
  testID,
  data,
  className,
  as,
  children,
}: {
  /** Web only: the element (`li` inside a `CardList`). */
  as?: ComponentProps<typeof Box>['as'];
  testID?: string;
  data?: DataAttributes;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Box
      as={as}
      testID={testID}
      data={data}
      className={cn(
        'flex flex-col gap-1 rounded border border-border bg-card p-2',
        className
      )}
    >
      {children}
    </Box>
  );
}

/**
 * A list of items (the web's `ul` / `ol` with `li` children: pass
 * `as='li'` to each `Card`, or use `Box as='li'`).
 */
export function ItemList({
  ordered,
  testID,
  className = 'gap-2',
  children,
}: {
  ordered?: boolean;
  testID?: string;
  /** The gap between items. Default `gap-2`. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <Box
      as={ordered ? 'ol' : 'ul'}
      testID={testID}
      className={cn('m-0 flex list-none flex-col p-0', className)}
    >
      {children}
    </Box>
  );
}

const ELEMENT_BOX: Record<ScriptElement['type'], string> = {
  action: '',
  character: 'pl-8 pt-1',
  parenthetical: 'pl-6',
  dialogue: 'pl-4',
  transition: '',
};

export interface ScriptElementsProps {
  elements: readonly ScriptElement[];
  testID?: string;
}

/** A script excerpt in screenplay shape: indented characters and dialogue, transitions on the right. */
export function ScriptElements({ elements, testID }: ScriptElementsProps) {
  return (
    <Box testID={testID} className='flex flex-col gap-0.5'>
      {elements.map((e, i) => (
        <Box
          key={i}
          data={{ type: e.type }}
          className={cn('flex flex-col', ELEMENT_BOX[e.type])}
        >
          <Text
            size='xs'
            weight={e.type === 'character' ? 'semibold' : undefined}
            align={e.type === 'transition' ? 'right' : undefined}
            className={e.type === 'parenthetical' ? 'italic' : undefined}
          >
            {e.text}
          </Text>
        </Box>
      ))}
    </Box>
  );
}

/** Adds or removes one key of a set of unticked items. */
export function toggled(set: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(set);
  if (!next.delete(key)) next.add(key);
  return next;
}
