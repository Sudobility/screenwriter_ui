import { byPlatform } from './platform';

/** The texts of the `catalog` area: one or more flat groups. */
export interface CatalogTexts {
  /** `EditorSidebar`: the icon rail and the list beside it. */
  editorSidebar: {
    /** Accessible name of the icon rail. */
    railLabel: string;
    /** Accessible name of the scene navigator. */
    navigatorLabel: string;
    beats: string;
    scenes: string;
    storyboards: string;
    story: string;
    notes: string;
    /** The rail's last item and its list's heading. */
    addOtherKind: string;
    /** The row that opens the "other kind" form. */
    addOtherKindRow: string;
    /** Accessible name of the kind picker. */
    otherKind: string;
    /** Shown in the kind menu while nothing is chosen. */
    kindPlaceholder: string;
    /** Accessible name of the name field of the "other kind" form. */
    newEntityName: string;
    /** `{kind}`: the kind's label. Accessible name of a kind's name field. */
    newKindName: string;
    namePlaceholder: string;
    add: string;
    /** `{kind}`: the kind's label. Tooltip of a kind list's "+". */
    addKind: string;
    refresh: string;
    refreshHint: string;
    /** `{count}` scenes an entity appears in, and the Scenes heading's count. */
    sceneCountOne: string;
    sceneCountOther: string;
    expand: string;
    collapse: string;
    addBeat: string;
    /** The title a new beat starts with. */
    newBeat: string;
    untitledBeat: string;
    noBeats: string;
    /** Accessible name of the template menu. */
    templateLabel: string;
    /** Shown in the template menu while nothing is chosen. */
    templatePlaceholder: string;
    templateHint: string;
    expandBeat: string;
    collapseBeat: string;
    beatName: string;
    renameBeat: string;
    moveUp: string;
    moveDown: string;
    removeBeat: string;
    noScenes: string;
    unassigned: string;
    expandUnassigned: string;
    collapseUnassigned: string;
    untitledScene: string;
    assignToBeat: string;
    noStoryboards: string;
    /** `{count}` shots of a scene that have a storyboard. */
    shotsBoardedOne: string;
    shotsBoardedOther: string;
    theme: string;
    tagline: string;
    synopsis: string;
    plot: string;
    addSubplot: string;
    untitledSubplot: string;
    addNote: string;
    /** A note without text, in the notes list. */
    emptyNote: string;
    /** `{command}`: the id of the document command that failed. */
    commandFailed: string;
    /** `{name}`: the name that is taken. */
    duplicateName: string;
    noteFailed: string;
  };
  /** `EntityDetailView`: one catalog entity, story item, life stage or note. */
  entityDetail: {
    print: string;
    printHint: string;
    nothingToPrint: string;
    story: string;
    theme: string;
    tagline: string;
    synopsis: string;
    mainPlot: string;
    name: string;
    text: string;
    title: string;
    /** The line under a note's title. */
    note: string;
    description: string;
    untitledSubplot: string;
    addSubplot: string;
    addAge: string;
    deleteSubplotPrompt: string;
    deleteSubplotConfirm: string;
    deleteSubplot: string;
    deleteStagePrompt: string;
    deleteStageConfirm: string;
    deleteStage: string;
    deleteNotePrompt: string;
    deleteNoteConfirm: string;
    deleteNote: string;
    cancel: string;
    /** `{name}`: the character. The link from a life stage back to them. */
    backToCharacter: string;
    /** `{name}`: the character, `{age}`: the life stage's label. */
    stageHeading: string;
    /** `{kind}`: the kind's label, `{count}`: scenes the entity appears in. */
    kindAndScenesOne: string;
    kindAndScenesOther: string;
    aliases: string;
    newAlias: string;
    removeAlias: string;
    addAlias: string;
    lifeStages: string;
    skeleton: string;
    setting: string;
    interior: string;
    exterior: string;
    appearsIn: string;
    notUsed: string;
    sourceSpeaker: string;
    sourceHeading: string;
    sourceTag: string;
    deleteBlocked: string;
    deleteAnyway: string;
    delete: string;
    /** `{command}`: the id of the document command that failed. */
    commandFailed: string;
  };
}

export const DEFAULT_CATALOG_TEXTS: CatalogTexts = {
  editorSidebar: {
    railLabel: 'Sidebar sections',
    navigatorLabel: 'Scene navigator',
    beats: 'Beats',
    scenes: 'Scenes',
    storyboards: 'Storyboards',
    story: 'Story',
    notes: 'Notes',
    addOtherKind: 'Add other kind',
    addOtherKindRow: '+ Add other kind',
    otherKind: 'Other kind',
    kindPlaceholder: 'Kind',
    newEntityName: 'New entity name',
    newKindName: 'New {kind} name',
    namePlaceholder: 'Name',
    add: 'Add',
    addKind: 'Add {kind}',
    refresh: 'Refresh',
    // The web's is a tooltip; React Native's is the button's accessible name.
    refreshHint: byPlatform(
      'Re-scan the script for character and location entities (harvesting only runs once when the editor opens; use this after adding a new character or scene heading)',
      'Re-scan the script for entities'
    ),
    sceneCountOne: '{count} scene',
    sceneCountOther: '{count} scenes',
    expand: 'Expand',
    collapse: 'Collapse',
    addBeat: 'Add beat',
    newBeat: 'New beat',
    untitledBeat: 'Untitled beat',
    noBeats: 'No beats yet.',
    templateLabel: 'Start from a template',
    templatePlaceholder: 'Start from a template…',
    templateHint:
      'Templates come pre-linked in order. Or add a beat with +, then draw dependencies on the board.',
    expandBeat: 'Expand beat',
    collapseBeat: 'Collapse beat',
    beatName: 'Beat name',
    renameBeat: 'Rename beat',
    moveUp: 'Move up',
    moveDown: 'Move down',
    removeBeat: byPlatform(
      'Remove beat (its scenes stay in the script, just unassigned)',
      'Remove beat'
    ),
    noScenes: 'No scenes',
    unassigned: 'Unassigned',
    expandUnassigned: 'Expand unassigned',
    collapseUnassigned: 'Collapse unassigned',
    untitledScene: '(untitled scene)',
    assignToBeat: 'Assign scene to beat',
    noStoryboards:
      'No storyboards yet. Generate one from a scene with the AI “Generate storyboard” action or the script toolbar.',
    shotsBoardedOne: '{count} shot boarded',
    shotsBoardedOther: '{count} shots boarded',
    theme: 'Theme',
    tagline: 'Tagline',
    synopsis: 'Synopsis',
    plot: 'Plot',
    addSubplot: 'Add subplot',
    untitledSubplot: 'Untitled subplot',
    addNote: 'Add a note',
    emptyNote: 'Empty',
    commandFailed: 'Could not {command}.',
    duplicateName: 'An entity named "{name}" already exists.',
    noteFailed: 'Could not add a note.',
  },
  entityDetail: {
    print: 'Print',
    printHint: 'Print this, or save it as a PDF',
    nothingToPrint: 'Nothing written here yet.',
    story: 'Story',
    theme: 'Theme',
    tagline: 'Tagline',
    synopsis: 'Synopsis',
    mainPlot: 'Main plot',
    name: 'Name',
    text: 'Text',
    title: 'Title',
    note: 'Note',
    description: 'Description',
    untitledSubplot: 'Untitled subplot',
    addSubplot: '+ Add subplot',
    addAge: '+ Add Age',
    deleteSubplotPrompt: 'Delete this subplot? This cannot be undone.',
    deleteSubplotConfirm: 'Delete subplot',
    deleteSubplot: 'Delete this subplot',
    deleteStagePrompt: 'Delete this life stage? This cannot be undone.',
    deleteStageConfirm: 'Delete stage',
    deleteStage: 'Delete this stage',
    deleteNotePrompt: 'Delete this note? This cannot be undone.',
    deleteNoteConfirm: 'Delete note',
    deleteNote: 'Delete this note',
    cancel: 'Cancel',
    backToCharacter: '← {name}',
    stageHeading: '{name} · Age {age}',
    kindAndScenesOne: '{kind} · {count} scene',
    kindAndScenesOther: '{kind} · {count} scenes',
    aliases: 'Aliases',
    newAlias: 'New alias',
    removeAlias: 'Remove',
    addAlias: 'Add',
    lifeStages: 'Life stages',
    skeleton: 'Skeleton',
    setting: 'Setting',
    interior: 'Interior (INT)',
    exterior: 'Exterior (EXT)',
    appearsIn: 'Appears in',
    notUsed: 'Not used anywhere yet.',
    sourceSpeaker: 'Speaks',
    sourceHeading: 'Scene heading',
    sourceTag: 'Tagged',
    deleteBlocked:
      "This entity is used elsewhere (a tag, or a scene's location). Delete anyway?",
    deleteAnyway: 'Delete anyway',
    delete: 'Delete',
    commandFailed: 'Could not {command}.',
  },
};
