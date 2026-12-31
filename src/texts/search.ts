import { byPlatform } from './platform';

/** The texts of the `search` area: project-wide find and replace. */
export interface SearchTexts {
  /** `FindReplaceBar`. */
  findReplace: {
    /** Accessible name of the bar. */
    label: string;
    /** Placeholder and accessible name of the find box. */
    findPlaceholder: string;
    /** Placeholder and accessible name of the replacement box. */
    replacePlaceholder: string;
    /** Tooltip and accessible name of the case toggle. */
    matchCase: string;
    /** What the case toggle shows. */
    matchCaseShort: string;
    /** Tooltip and accessible name of the whole-word toggle. */
    wholeWord: string;
    /** What the whole-word toggle shows. */
    wholeWordShort: string;
    /** Accessible name of the Close button. */
    close: string;
    /** What the Close button shows. */
    closeShort: string;
    /** Tooltip of the Close button. */
    closeTitle: string;
    /** `{current}`: the active match (0 when none), `{total}`: how many matches. */
    counter: string;
    noResults: string;
    findPrev: string;
    findPrevLabel: string;
    findPrevTitle: string;
    findNext: string;
    findNextLabel: string;
    findNextTitle: string;
    replacePrev: string;
    /** Accessible name and tooltip. */
    replacePrevLabel: string;
    replaceNext: string;
    replaceNextLabel: string;
    replaceNextTitle: string;
    /** The button's text and accessible name. */
    replaceAll: string;
  };
  /**
   * Where a match is: the line under the replacement box. The search
   * providers build these (`createProviders(host, nav, texts.searchSurfaces)`).
   */
  searchSurfaces: {
    script: string;
    /** `{field}`: one of the `title*` labels below. */
    titlePage: string;
    titleTitle: string;
    titleAuthor: string;
    titleBasedOn: string;
    titleContact: string;
    titleDraftDate: string;
    titleCopyright: string;
    titleNotes: string;
    /** A scene without a heading. */
    synopsis: string;
    /** `{heading}`: the scene's heading. */
    synopsisOfScene: string;
    storyTheme: string;
    storyTagline: string;
    storySynopsis: string;
    storyPlot: string;
    /** `{name}`: the subplot's name, or `subplotUntitled`. */
    subplot: string;
    subplotUntitled: string;
    storyboardCaption: string;
    /** `{name}`: the note's title. */
    note: string;
    /** `{name}`: the entity's name (also in the five below). */
    entityName: string;
    entityAlias: string;
    entityAppearance: string;
    entityDescription: string;
    entityImageCaption: string;
    /** `{field}`: a character-skeleton field's label. */
    entitySkeletonField: string;
    /** `{stage}`: the life stage's label (an age or age range). */
    entityStageField: string;
  };
}

export const DEFAULT_SEARCH_TEXTS: SearchTexts = {
  findReplace: {
    label: 'Find and replace',
    findPlaceholder: 'Find in project',
    replacePlaceholder: 'Replace with',
    matchCase: 'Match case',
    matchCaseShort: 'Aa',
    wholeWord: 'Whole word',
    wholeWordShort: 'W',
    close: byPlatform('Close find', 'Close'),
    closeShort: '✕',
    closeTitle: 'Close (Esc)',
    counter: '{current}/{total}',
    noResults: 'No results',
    findPrev: '↑ Find',
    findPrevLabel: 'Find previous',
    findPrevTitle: 'Find previous (Shift+Enter, ⇧⌘G)',
    findNext: '↓ Find',
    findNextLabel: 'Find next',
    findNextTitle: 'Find next (Enter, ⌘G)',
    replacePrev: '↑ Replace',
    replacePrevLabel: 'Replace and find previous',
    replaceNext: '↓ Replace',
    replaceNextLabel: 'Replace and find next',
    replaceNextTitle: 'Replace and find next (Enter)',
    replaceAll: 'Replace all',
  },
  searchSurfaces: {
    script: 'Script',
    titlePage: 'Title page · {field}',
    titleTitle: 'Title',
    titleAuthor: 'Written by',
    titleBasedOn: 'Based on',
    titleContact: 'Contact',
    titleDraftDate: 'Draft date',
    titleCopyright: 'Copyright',
    titleNotes: 'Notes',
    synopsis: 'Synopsis',
    synopsisOfScene: 'Synopsis · {heading}',
    storyTheme: 'Story · Theme',
    storyTagline: 'Story · Tagline',
    storySynopsis: 'Story · Synopsis',
    storyPlot: 'Story · Plot',
    subplot: 'Subplot · {name}',
    subplotUntitled: 'Untitled',
    storyboardCaption: 'Storyboard caption',
    note: 'Note · {name}',
    entityName: '{name} · Name',
    entityAlias: '{name} · Alias',
    entityAppearance: '{name} · Appearance',
    entityDescription: '{name} · Description',
    entityImageCaption: '{name} · Image caption',
    entitySkeletonField: '{name} · {field}',
    entityStageField: '{name} · Age {stage} · {field}',
  },
};
