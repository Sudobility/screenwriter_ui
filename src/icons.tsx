/**
 * The icons the components draw, by name. A host app may hand in its own set
 * once (`ScreenwriterUiProvider icons`); a name it leaves out falls back to the
 * matching icon of `@sudobility/ui/components`, or to a text glyph where the
 * contract has none. Names follow the heroicons (`EyeSlashIcon` is
 * `eyeSlash`), which both apps map them to.
 */
import type { ComponentType } from 'react';
import {
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ClockIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  EyeSlashIcon,
  HomeIcon,
  KeyIcon,
  PlusIcon,
  ShieldCheckIcon,
  SparklesIcon,
  Text,
  TrashIcon,
  XMarkIcon,
} from '@sudobility/ui/components';

/**
 * Any component that takes a `className` (size and colour) and an optional
 * accessible label: the contract's icons, heroicons on the web, Svg icons on
 * React Native.
 */
export type IconComponent = ComponentType<{
  className?: string;
  'aria-label'?: string;
}>;

/** Every icon the components ask for. */
export type ScreenwriterIconName =
  | 'arrowDownTray'
  | 'bolt'
  | 'bookOpen'
  | 'buildingOffice2'
  | 'calendarDays'
  | 'camera'
  | 'chatBubbleLeftRight'
  | 'check'
  | 'checkCircle'
  | 'chevronDown'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronUp'
  | 'clock'
  | 'cog'
  | 'cog6Tooth'
  | 'cube'
  | 'documentText'
  | 'envelope'
  | 'eyeSlash'
  | 'film'
  | 'fire'
  | 'home'
  | 'key'
  | 'listBullet'
  | 'magnifyingGlass'
  | 'mapPin'
  | 'musicalNote'
  | 'paintBrush'
  | 'pencilSquare'
  | 'plus'
  | 'printer'
  | 'rectangleGroup'
  | 'shieldCheck'
  | 'sparkles'
  | 'speakerWave'
  | 'squares2X2'
  | 'swatch'
  | 'tag'
  | 'ticket'
  | 'trash'
  | 'truck'
  | 'userPlus'
  | 'users'
  | 'viewColumns'
  | 'wallet'
  | 'wrench'
  | 'wrenchScrewdriver'
  | 'xMark';

/** A text glyph, for a name the contract has no icon for. */
export function glyph(char: string): IconComponent {
  const Glyph: IconComponent = ({ className, 'aria-label': label }) => (
    <Text as='span' className={className} aria-label={label}>
      {char}
    </Text>
  );
  Glyph.displayName = `Glyph(${char})`;
  return Glyph;
}

export const DEFAULT_SCREENWRITER_ICONS: Record<
  ScreenwriterIconName,
  IconComponent
> = {
  arrowDownTray: glyph('⤓'),
  bolt: glyph('⚡'),
  bookOpen: glyph('❏'),
  buildingOffice2: glyph('⌂'),
  calendarDays: glyph('▦'),
  camera: glyph('◉'),
  chatBubbleLeftRight: glyph('✉'),
  check: CheckIcon,
  checkCircle: CheckCircleIcon,
  chevronDown: ChevronDownIcon,
  chevronLeft: ChevronLeftIcon,
  chevronRight: ChevronRightIcon,
  chevronUp: ChevronUpIcon,
  clock: ClockIcon,
  cog: glyph('⚙'),
  cog6Tooth: glyph('⚙'),
  cube: glyph('◫'),
  documentText: DocumentTextIcon,
  envelope: EnvelopeIcon,
  eyeSlash: EyeSlashIcon,
  film: glyph('▤'),
  fire: glyph('♨'),
  home: HomeIcon,
  key: KeyIcon,
  listBullet: glyph('☰'),
  magnifyingGlass: glyph('⌕'),
  mapPin: glyph('⌖'),
  musicalNote: glyph('♫'),
  paintBrush: glyph('✐'),
  pencilSquare: glyph('✎'),
  plus: PlusIcon,
  printer: glyph('⎙'),
  rectangleGroup: glyph('▣'),
  shieldCheck: ShieldCheckIcon,
  sparkles: SparklesIcon,
  speakerWave: glyph('♪'),
  squares2X2: glyph('▦'),
  swatch: glyph('◧'),
  tag: glyph('#'),
  ticket: glyph('✂'),
  trash: TrashIcon,
  truck: glyph('⛟'),
  userPlus: glyph('☻'),
  users: glyph('☺'),
  viewColumns: glyph('▥'),
  wallet: glyph('▭'),
  wrench: glyph('⚒'),
  wrenchScrewdriver: glyph('⚙'),
  xMark: XMarkIcon,
};
