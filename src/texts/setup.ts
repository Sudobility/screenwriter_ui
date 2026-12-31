import { byPlatform } from './platform';

/** The texts of the `setup` area: document and project settings. */
export interface SetupTexts {
  /** `TitlePagePanel`: one label per title-page field, plus placeholders. */
  titlePage: {
    blurb: string;
    title: string;
    author: string;
    basedOn: string;
    contact: string;
    draftDate: string;
    copyright: string;
    notes: string;
    /** Placeholder of the author field. */
    authorHint: string;
    /** Placeholder of the "based on" field. */
    basedOnHint: string;
    /** Placeholder of the contact field. */
    contactHint: string;
  };
  /** `PageSetupPanel`. */
  pageSetup: {
    pageNumbers: string;
    position: string;
    /** Accessible name of the page-number position control. */
    positionLabel: string;
    topRight: string;
    topCenter: string;
    topLeft: string;
    none: string;
    noHeaderFirstPage: string;
    headerText: string;
    footerText: string;
    slotLeft: string;
    slotCenter: string;
    slotRight: string;
    /** Accessible name of a slot's field. `{section}`: header/footer heading; `{slot}`: slot name. */
    slotLabel: string;
    showFooterFirstPage: string;
    /** The toggle that shows the list of tokens. */
    tokensToggle: string;
    /** What each token stands for (the tokens themselves, `{page}` etc., are not translated). */
    tokenPage: string;
    tokenPages: string;
    tokenTitle: string;
    tokenAuthor: string;
    tokenDraft: string;
    tokenDate: string;
    tokenScene: string;
    sceneNumbers: string;
    show: string;
    /** Accessible name of the scene-number mode control. */
    sceneModeLabel: string;
    off: string;
    leftMargin: string;
    rightMargin: string;
    bothMargins: string;
    sceneNote: string;
    continueds: string;
    continuedsMore: string;
    continuedsSceneBottom: string;
    continuedsSceneTop: string;
    continuedsSceneNumbered: string;
  };
  /** `LockingSection`. */
  locking: {
    heading: string;
    /** `{when}`: local date and time. */
    scenesLockedAt: string;
    scenesNotLocked: string;
    lockScenes: string;
    relockScenes: string;
    unlockScenes: string;
    /** Tooltip of the lock button while scene numbers are on. */
    lockScenesHint: string;
    /** Tooltip of the lock button while scene numbers are off (the button is disabled). */
    lockScenesNeedNumbers: string;
    /** `{when}`: local date and time; `{count}`: locked pages. */
    pagesLockedAt: string;
    pagesNotLocked: string;
    lockPages: string;
    lockAPages: string;
    unlockPages: string;
    pagesHelp: string;
    confirmTitleLock: string;
    confirmTitleRelock: string;
    confirmBodyLock: string;
    confirmBodyRelock: string;
    /** The confirm dialog's primary action. */
    confirmLock: string;
    cancel: string;
    /** `{id}`: the command that failed. */
    errorRun: string;
  };
  /** `ProjectStyleSettings`. */
  projectStyle: {
    back: string;
    settingsTitle: string;
    chooseStyle: string;
    chooseStyleHint: string;
    /** `{name}`: the style's name, or `undefinedStyle`. */
    currentStyle: string;
    undefinedStyle: string;
    groupsHint: string;
    loading: string;
    styleCountOne: string;
    styleCountOther: string;
    /** Heading of the styles step when the group has no name. */
    stylesTitle: string;
    stylesHint: string;
    needAccess: string;
    /** Accessible name of a sample image. `{name}`: the style. */
    sampleAlt: string;
    selected: string;
    clear: string;
    loadError: string;
    saveError: string;
    /** The confirm question. `{count}`: generated images that will be deleted. */
    confirmDeleteOne: string;
    confirmDeleteOther: string;
    /** Title of the built-in confirm dialog (shown when the app passes no `confirm`). */
    confirmTitle: string;
    confirmContinue: string;
    confirmCancel: string;
  };
}

export const DEFAULT_SETUP_TEXTS: SetupTexts = {
  titlePage: {
    blurb:
      'Shown as the first, unnumbered page in the Pages view. Leave everything empty for no title page.',
    title: 'Title',
    author: 'Written by',
    basedOn: 'Based on',
    contact: 'Contact',
    draftDate: 'Draft date',
    copyright: 'Copyright',
    notes: 'Notes',
    authorHint: 'Author name(s)',
    basedOnHint: 'e.g. Based on the novel by ...',
    contactHint: 'Name, email, phone',
  },
  pageSetup: {
    pageNumbers: 'Page numbers',
    position: 'Position',
    positionLabel: 'Page number position',
    topRight: 'Top right',
    topCenter: 'Top center',
    topLeft: 'Top left',
    none: 'None',
    noHeaderFirstPage: 'No header on the first page',
    headerText: 'Header text',
    footerText: 'Footer text',
    slotLeft: 'Left',
    slotCenter: 'Center',
    slotRight: 'Right',
    slotLabel: '{section}: {slot}',
    showFooterFirstPage: 'Show footer on the first page',
    tokensToggle: 'Tokens you can use in header and footer text',
    tokenPage: 'page number',
    tokenPages: 'page count',
    tokenTitle: 'title',
    tokenAuthor: 'author (any title page field)',
    tokenDraft: 'draft date',
    tokenDate: 'today',
    tokenScene: 'current scene',
    sceneNumbers: 'Scene numbers',
    show: 'Show',
    sceneModeLabel: 'Scene number mode',
    off: 'Off',
    leftMargin: 'Left margin',
    rightMargin: 'Right margin',
    bothMargins: 'Both margins',
    sceneNote:
      'Scenes are numbered automatically and renumber as you edit until you lock them; omitted scenes keep their number.',
    continueds: 'Continueds',
    continuedsMore: "(MORE) and (CONT'D) when dialogue breaks across pages",
    continuedsSceneBottom:
      '(CONTINUED) at the bottom of a page that ends mid-scene',
    continuedsSceneTop: 'CONTINUED: at the top of the next page',
    continuedsSceneNumbered:
      'Number them from the second page (CONTINUED: (2))',
  },
  locking: {
    heading: 'Locking',
    scenesLockedAt: 'Scene numbers locked at {when}',
    scenesNotLocked: 'Scene numbers are not locked',
    lockScenes: 'Lock scene numbers',
    relockScenes: 'Relock scene numbers',
    unlockScenes: 'Unlock scene numbers',
    lockScenesHint:
      'Freeze the current scene numbers; new scenes become 12A, 12B',
    lockScenesNeedNumbers: 'Turn scene numbers on first',
    pagesLockedAt: 'Pages locked at {when} ({count} locked)',
    pagesNotLocked: 'Pages are not locked',
    lockPages: 'Lock pages',
    lockAPages: 'Lock A pages',
    unlockPages: 'Unlock pages',
    pagesHelp:
      'Locked pages keep their numbers: text that grows past a page spills onto A pages (12A), and pages that shrink stay short.',
    confirmTitleLock: 'Lock pages?',
    confirmTitleRelock: 'Lock the A pages?',
    confirmBodyLock:
      'The current page breaks and page numbers are frozen. Later edits will not move them; extra text goes onto A pages.',
    confirmBodyRelock:
      'Every A page becomes a locked page with its current number.',
    confirmLock: 'Lock pages',
    cancel: 'Cancel',
    errorRun: 'Could not run {id}.',
  },
  projectStyle: {
    back: 'Back',
    settingsTitle: 'Project settings',
    chooseStyle: 'Choose Style',
    chooseStyleHint: 'Select the visual look for this project.',
    currentStyle: 'Current style: {name}',
    undefinedStyle: 'Undefined',
    groupsHint: 'Choose a style group, then select an image.',
    loading: byPlatform('Loading styles...', 'Loading styles…'),
    styleCountOne: '{count} style',
    styleCountOther: '{count} styles',
    stylesTitle: 'Styles',
    stylesHint:
      'Choose the image that fits this project. Your choice saves immediately.',
    needAccess: 'You need project edit access to change the style.',
    sampleAlt: '{name} sample',
    selected: 'Selected',
    clear: 'Clear style',
    loadError: 'Could not load visual styles.',
    saveError: 'Could not save visual style.',
    confirmDeleteOne:
      'Changing the project image style will permanently delete {count} generated image from this project, including character, location, prop, storyboard, wardrobe, makeup, vehicle, and set dressing images. Continue?',
    confirmDeleteOther:
      'Changing the project image style will permanently delete {count} generated images from this project, including character, location, prop, storyboard, wardrobe, makeup, vehicle, and set dressing images. Continue?',
    confirmTitle: 'Change image style?',
    confirmContinue: 'Continue',
    confirmCancel: 'Cancel',
  },
};
