import { byPlatform } from './platform';

/** The texts of the `images` area: reference sheets, storyboards and production images. */
export interface ImagesTexts {
  /** `ImageUploadButton`. */
  imageUpload: {
    /** In place of the label while the picked image is stored. */
    uploading: string;
    error: string;
  };
  /** `ImageTile`. */
  imageTile: {
    /** Accessible name of a selectable tile that is selected. */
    selected: string;
    /** Accessible name of a selectable tile that is not selected. */
    select: string;
    /** Accessible name of a tile that opens its image. */
    view: string;
    download: string;
    unavailable: string;
  };
  /** `CharacterSheetSection`. */
  characterSheet: {
    heading: string;
    blurb: string;
    appearance: string;
    appearancePlaceholder: string;
    generateLooks: string;
    regenerateLooks: string;
    generating: string;
    uploadSheet: string;
    replaceSheet: string;
    generateView: string;
    fixtureNote: string;
    loadLooksError: string;
    loadSheetError: string;
    /** Accessible name of the grid of looks. */
    looksGroup: string;
    /** `{number}`: 1 to 16. */
    chooseLook: string;
    /** `{number}`: 1 to 16. */
    lookAlt: string;
    sheetAlt: string;
  };
  /** `LocationSheetSection`. */
  locationSheet: {
    heading: string;
    blurb: string;
    appearance: string;
    appearancePlaceholder: string;
    generateLooks: string;
    regenerateLooks: string;
    generating: string;
    uploadHint: string;
    /** `{time}`: one of the four time-of-day texts below. */
    uploadTime: string;
    generateTimes: string;
    generatingTimes: string;
    fixtureNote: string;
    loadLooksError: string;
    loadImagesError: string;
    /** Accessible name of the grid of designs. */
    looksGroup: string;
    /** `{number}`: 1 to 16. */
    chooseLook: string;
    /** `{number}`: 1 to 16. */
    lookAlt: string;
    /** `{name}`: the location; `{time}`: a time-of-day text. */
    timeAlt: string;
    download: string;
    morning: string;
    noon: string;
    afternoon: string;
    night: string;
  };
  /** `PropSheetSection`. */
  propSheet: {
    heading: string;
    blurb: string;
    appearance: string;
    appearancePlaceholder: string;
    generateLooks: string;
    regenerateLooks: string;
    generating: string;
    uploadSheet: string;
    replaceSheet: string;
    generateView: string;
    fixtureNote: string;
    loadLooksError: string;
    loadSheetError: string;
    /** Accessible name of the grid of looks. */
    looksGroup: string;
    /** `{number}`: 1 to 16. */
    chooseLook: string;
    /** `{number}`: 1 to 16. */
    lookAlt: string;
    sheetAlt: string;
  };
  /** `StoryboardSection`: the AI panel's "Generate storyboard" screen. */
  storyboardSection: {
    heading: string;
    blurb: string;
    /** Before the scene's heading. */
    scene: string;
    untitledScene: string;
    noScene: string;
    needsShots: string;
    instructions: string;
    instructionsPlaceholder: string;
    /** `{number}`: the shot's number in its scene. */
    shot: string;
    /** A shot with neither a label nor a description. */
    untitledShot: string;
    /** `{count}`: frames the shot already has. */
    framesOne: string;
    framesOther: string;
    drawn: string;
    failed: string;
    generate: string;
    again: string;
    /** On a shot's button while it is drawn. */
    busy: string;
    /** `{note}`: the shot's camera setup. */
    camera: string;
    generateAll: string;
    generateRemaining: string;
    generating: string;
    /** `{count}`: shots boarded in this visit. */
    boardedOne: string;
    boardedOther: string;
    view: string;
    error: string;
  };
  /** `StoryboardDetail`: one scene's storyboards. */
  storyboardDetail: {
    title: string;
    untitledScene: string;
    gone: string;
    /** Tooltip of the scene link. */
    gotoScene: string;
    noShots: string;
    noBoards: string;
    /** `{number}`: the shot's number in its scene. */
    shot: string;
    /** `{number}`, `{label}`: a shot that has a label. */
    shotWithLabel: string;
    deleteShot: string;
    deleting: string;
    deleteFrame: string;
    loading: string;
    deleteShotError: string;
    deleteFrameError: string;
  };
  /** `GenerateStoryboardButton`: the script toolbar's action and its dialog. */
  generateStoryboard: {
    /** The toolbar button's tooltip and accessible name. */
    action: string;
    title: string;
    /** Before the scene's heading. */
    scene: string;
    untitled: string;
    needsShots: string;
    /** `{count}`: shots of the scene. */
    willBoardOne: string;
    willBoardOther: string;
    instructions: string;
    instructionsPlaceholder: string;
    generate: string;
    generating: string;
  };
  /** `ProductionImagesSection`. */
  productionImages: {
    titleStoryboard: string;
    titleWardrobe: string;
    titleMakeupHair: string;
    titleVehicle: string;
    titleSetDressing: string;
    /** The link to the project's settings; `chooseStyleSuffix` follows it. */
    chooseStyle: string;
    chooseStyleSuffix: string;
    character: string;
    chooseCharacter: string;
    describe: string;
    describePlaceholder: string;
    create: string;
    working: string;
    upload: string;
    deleteImage: string;
    loadError: string;
    generateError: string;
    deleteError: string;
  };
}

export const DEFAULT_IMAGES_TEXTS: ImagesTexts = {
  imageUpload: {
    uploading: 'Uploading…',
    error: 'Could not upload the image.',
  },
  imageTile: {
    selected: 'Selected',
    select: 'Select',
    view: 'View',
    download: 'Download',
    unavailable: 'Image unavailable',
  },
  characterSheet: {
    heading: 'AI character sheet',
    blurb:
      'Generate 16 looks from the character sheet, choose one, then generate eight views around the character. Appearance notes below are optional — they refine the generated looks.',
    appearance: 'Character appearance (optional)',
    appearancePlaceholder:
      'Extra visual details to refine the looks: clothing, mood, lighting, and so on',
    generateLooks: 'Generate 16 looks',
    regenerateLooks: 'Regenerate 16 looks',
    generating: 'Generating…',
    uploadSheet: 'Upload a character sheet',
    replaceSheet: 'Replace with an uploaded sheet',
    generateView: 'Generate eight-view sheet',
    fixtureNote: 'Character images require a live image generation endpoint.',
    loadLooksError: 'Could not load the alternatives.',
    loadSheetError: 'Could not load the character sheet.',
    looksGroup: 'Character looks',
    chooseLook: 'Choose look {number}',
    lookAlt: 'Character look {number}',
    sheetAlt: 'Eight views around the selected character',
  },
  locationSheet: {
    heading: 'AI location sheet',
    blurb:
      'Choose one of 16 location designs, then generate separate images for morning, noon, afternoon, and night.',
    appearance: 'Location appearance',
    appearancePlaceholder:
      'Architecture, setting, era, materials, mood, and other visual details',
    generateLooks: 'Generate 16 locations',
    regenerateLooks: 'Regenerate 16 locations',
    generating: 'Generating…',
    uploadHint: 'Or upload your own image for each time of day:',
    uploadTime: 'Upload {time}',
    generateTimes: 'Generate four times of day',
    generatingTimes: 'Generating four images…',
    fixtureNote: 'Location images require a live image generation endpoint.',
    loadLooksError: 'Could not load the location alternatives.',
    loadImagesError: 'Could not load the location images.',
    looksGroup: 'Location designs',
    chooseLook: 'Choose location {number}',
    lookAlt: 'Location design {number}',
    timeAlt: '{name} in the {time}',
    download: 'Download',
    morning: 'morning',
    noon: 'noon',
    afternoon: 'afternoon',
    night: 'night',
  },
  propSheet: {
    heading: 'AI prop sheet',
    blurb:
      'Describe the look, choose one of 16 alternatives, then generate eight views around the prop.',
    appearance: 'Prop appearance',
    appearancePlaceholder:
      'Shape, material, color, wear, scale, and other visual details',
    generateLooks: 'Generate 16 looks',
    regenerateLooks: 'Regenerate 16 looks',
    generating: 'Generating…',
    uploadSheet: 'Upload a prop sheet',
    replaceSheet: 'Replace with an uploaded sheet',
    generateView: 'Generate eight-view sheet',
    fixtureNote: 'Prop images require a live image generation endpoint.',
    loadLooksError: 'Could not load the alternatives.',
    loadSheetError: 'Could not load the prop sheet.',
    looksGroup: 'Prop looks',
    chooseLook: 'Choose look {number}',
    lookAlt: 'Prop look {number}',
    sheetAlt: 'Eight views around the selected prop',
  },
  storyboardSection: {
    heading: 'Generate storyboard',
    blurb:
      "Draw line-art storyboard frames for the current scene's shots. Each shot gets at least one frame, more when its camera moves.",
    scene: 'Scene:',
    untitledScene: '(untitled scene)',
    noScene: '(click in the script to choose a scene)',
    needsShots:
      'This scene has no shots yet. Break it into SHOTs first with the “Break scene into shots” action, then come back to storyboard them.',
    instructions: 'Additional instructions (optional)',
    instructionsPlaceholder: 'Mood, framing notes, what to emphasise…',
    shot: 'Shot {number}',
    untitledShot: '(shot)',
    framesOne: '{count} frame',
    framesOther: '{count} frames',
    drawn: 'drawn ✓',
    failed: 'failed',
    generate: 'Generate',
    again: 'Again',
    busy: '…',
    camera: 'camera: {note}',
    generateAll: 'Generate all shots',
    generateRemaining: 'Generate remaining',
    generating: 'Generating…',
    boardedOne: 'Boarded {count} shot.',
    boardedOther: 'Boarded {count} shots.',
    view: 'View storyboards',
    error: "Could not generate that shot's storyboard.",
  },
  storyboardDetail: {
    title: 'Storyboards',
    untitledScene: 'Untitled scene',
    gone: 'Scene no longer exists.',
    gotoScene: 'Go to this scene in the script',
    noShots:
      'This scene has no shots yet. Break it into SHOTs first (the AI “Break scene into shots” action or the script toolbar), then generate storyboards per shot.',
    // The two old libraries differed by the apostrophe only.
    noBoards: byPlatform(
      "No storyboards for this scene's shots yet. Generate them from the AI “Generate storyboard” action or the script toolbar.",
      'No storyboards for this scene’s shots yet. Generate them from the AI “Generate storyboard” action or the script toolbar.'
    ),
    shot: 'SHOT {number}',
    shotWithLabel: 'SHOT {number} — {label}',
    deleteShot: 'Delete',
    deleting: 'Deleting…',
    deleteFrame: 'Delete this frame',
    loading: 'Loading…',
    deleteShotError: 'Could not delete the storyboard.',
    deleteFrameError: 'Could not delete that frame.',
  },
  generateStoryboard: {
    action: "Generate storyboards for this scene's shots",
    title: 'Generate storyboards',
    scene: 'Scene:',
    untitled: '(untitled scene)',
    needsShots:
      'This scene has no shots yet. Break it into SHOTs first (the “Break scene into shots” AI action), then storyboard them.',
    willBoardOne:
      "{count} shot will be boarded (each shot's existing storyboard is replaced).",
    willBoardOther:
      "{count} shots will be boarded (each shot's existing storyboard is replaced).",
    instructions: 'Additional instructions (optional)',
    instructionsPlaceholder: 'Mood, framing notes, what to emphasise…',
    generate: 'Generate storyboards',
    generating: 'Generating…',
  },
  productionImages: {
    titleStoryboard: 'Storyboard frames',
    titleWardrobe: 'Wardrobe designs',
    titleMakeupHair: 'Makeup and hair designs',
    titleVehicle: 'Vehicle designs',
    titleSetDressing: 'Set dressing designs',
    chooseStyle: 'Choose a project image style',
    chooseStyleSuffix: 'before generating images.',
    character: 'Character',
    chooseCharacter: 'Choose a character',
    describe: 'Describe the image',
    describePlaceholder: 'Appearance, colors, materials, mood, and details',
    create: 'Create image',
    working: 'Working…',
    upload: 'Upload an image',
    deleteImage: 'Delete image',
    loadError: 'Could not load images.',
    generateError: 'Could not generate image.',
    deleteError: 'Could not delete image.',
  },
};
