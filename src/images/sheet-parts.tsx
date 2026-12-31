import type { ReactNode } from 'react';
import { UI_PLATFORM } from '@sudobility/ui';
import { Box, cn, Image, Pressable, Text } from '@sudobility/ui/components';
import { AiRunButton, type AiRunButtonProps } from '../common';
import { DynamicText } from '../common/DynamicText';
import { Field } from '../common/Field';
import { fill } from '../texts';

/**
 * The two old libraries drew these sections with their own sizes: the web's
 * Tailwind scale (`text-sm` = 14px, `rounded` = 4px) and React Native's
 * StyleSheets (13pt text, 6pt corners). Each platform keeps its own.
 */
export const WEB = UI_PLATFORM === 'web';

/**
 * A run of text that is pressed, inside a sentence or on a line of its own
 * ("View storyboards", a scene's heading). The web's is a button laid out
 * inline (the contract's `Pressable`, with the test id and `title` on it);
 * React Native's is the contract's pressed `Text`, which can sit inside
 * another text. `className`: the text classes (size, weight, colour,
 * `underline`); the web's inherits what it does not state.
 */
export function TextLink({
  children,
  onClick,
  className,
  testID,
  title,
}: {
  children: ReactNode;
  onClick(): void;
  className?: string;
  testID?: string;
  /** Web only: the `title` attribute (the browser's own tooltip). */
  title?: string;
}) {
  return WEB ? (
    <Pressable
      testID={testID}
      title={title}
      onClick={() => onClick()}
      className={cn('inline', className)}
    >
      {children}
    </Pressable>
  ) : (
    <Text testID={testID} onClick={() => onClick()} className={className}>
      {children}
    </Text>
  );
}

/**
 * The contract's `Image` as a plain picture: a block as wide as its classes
 * say, with nothing drawn behind the picture.
 */
const PICTURE = 'block bg-transparent';

/** Over a `Text size='sm'`: React Native's 13pt body text. */
export const NATIVE_13 = WEB ? undefined : 'text-[13px]';

/** The bordered card of a reference-sheet section, with its heading and blurb. */
export function SheetCard({
  testID,
  heading,
  blurb,
  children,
}: {
  testID: string;
  heading: string;
  blurb?: string;
  children: ReactNode;
}) {
  const title = (
    <DynamicText
      as='h3'
      className={
        WEB
          ? 'font-semibold text-foreground'
          : 'text-[15px] font-semibold text-foreground'
      }
    >
      {heading}
    </DynamicText>
  );
  return (
    <Box
      as='section'
      testID={testID}
      className='flex flex-col gap-3 rounded-lg border border-border p-4'
    >
      {blurb ? (
        <Box className='flex flex-col'>
          {title}
          <DynamicText
            as='p'
            className={
              WEB
                ? 'text-sm text-muted-foreground'
                : 'text-[13px] text-muted-foreground'
            }
          >
            {blurb}
          </DynamicText>
        </Box>
      ) : (
        title
      )}
      {children}
    </Box>
  );
}

/**
 * A multi-line field under its label, the `testID` on the field itself (a
 * web `<label>` holds both, so the label names the field).
 *
 * `look`: `sheet` (default): the reference sheets' and dialogs' field, a
 * normal label over it. `panel`: the AI panel's, a small muted label.
 */
export function DescriptionField({
  testID,
  label,
  value,
  onChange,
  placeholder,
  disabled,
  rows = 3,
  look = 'sheet',
}: {
  testID?: string;
  label: string;
  value: string;
  onChange(value: string): void;
  placeholder?: string;
  disabled?: boolean;
  /** Visible lines on the web. Default 3. */
  rows?: number;
  look?: 'sheet' | 'panel';
}) {
  const panel = look === 'panel';
  return (
    <Box
      as='label'
      className={
        WEB
          ? panel
            ? 'flex flex-col gap-1 text-xs text-muted-foreground'
            : 'block text-sm text-foreground'
          : 'flex flex-col gap-1'
      }
    >
      <DynamicText
        className={
          WEB
            ? undefined
            : panel
              ? 'text-xs text-muted-foreground'
              : 'text-[13px] text-foreground'
        }
      >
        {label}
      </DynamicText>
      <Field
        multiline
        rows={rows}
        testID={testID}
        aria-label={label}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className={
          WEB
            ? panel
              ? 'p-2 text-sm'
              : 'mt-1 block w-full p-2 text-sm'
            : cn(
                'rounded-md p-2 text-[13px]',
                panel ? 'min-h-[48px]' : 'min-h-[64px]'
              )
        }
      />
    </Box>
  );
}

/**
 * A generate button of a sheet or a dialog. The web drew these outlined and
 * as wide as their label; React Native drew its filled "run" button, as wide
 * as the column when it stands alone (`alone`).
 */
export function SheetRunButton({
  alone,
  ...button
}: Omit<AiRunButtonProps, 'variant' | 'className'> & { alone?: boolean }) {
  return (
    <AiRunButton
      {...button}
      variant={WEB ? 'secondary' : 'primary'}
      className={
        WEB ? cn('px-3 py-1.5', alone ? 'self-start' : null) : 'px-3 py-1.5'
      }
    />
  );
}

/** The 4 x 4 grid of looks, one of them chosen. `chooseLabel` and `altLabel` take `{number}`. */
export function LooksGrid({
  tiles,
  selected,
  onSelect,
  groupLabel,
  chooseLabel,
  altLabel,
}: {
  tiles: string[];
  selected: number | null;
  onSelect(index: number): void;
  groupLabel: string;
  chooseLabel: string;
  altLabel: string;
}) {
  return (
    <Box
      role='group'
      aria-label={groupLabel}
      className={WEB ? 'grid grid-cols-4 gap-2' : 'flex flex-row flex-wrap'}
    >
      {tiles.map((src, index) => {
        const look = (
          <Pressable
            key={index}
            label={fill(chooseLabel, { number: index + 1 })}
            aria-pressed={selected === index}
            onClick={() => onSelect(index)}
            className={cn(
              'overflow-hidden rounded border-2',
              WEB ? null : 'aspect-square w-full',
              selected === index ? 'border-primary' : 'border-transparent'
            )}
          >
            <Image
              src={src}
              alt={fill(altLabel, { number: index + 1 })}
              objectFit='cover'
              loading='eager'
              showLoader={false}
              className={cn(
                PICTURE,
                WEB ? 'aspect-square w-full' : 'h-full w-full'
              )}
            />
          </Pressable>
        );
        return WEB ? (
          look
        ) : (
          <Box key={index} className='flex w-1/4 flex-col p-0.5'>
            {look}
          </Box>
        );
      })}
    </Box>
  );
}

/**
 * A full-width picture. The web lays it out at its own proportions; React
 * Native cannot size an image it has not measured, so it gets a frame of
 * `nativeAspect` and the picture fills it (`nativeFit`).
 */
export function WidePicture({
  src,
  alt,
  nativeAspect = 'aspect-square',
  nativeFit = 'cover',
  className,
}: {
  src: string;
  alt: string;
  nativeAspect?: string;
  nativeFit?: 'cover' | 'contain';
  className?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      // The web's frame has no height of its own, so the picture keeps its
      // proportions there whatever the fit.
      objectFit={nativeFit}
      loading='eager'
      showLoader={false}
      className={cn(
        PICTURE,
        'w-full rounded',
        WEB ? null : nativeAspect,
        className
      )}
    />
  );
}
