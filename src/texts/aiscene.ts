import { byPlatform } from './platform';

/** The texts of the `aiscene` area: the AI sections that work on scenes and the script. */
export interface AisceneTexts {
  /** Shared by the sections of this area. */
  aiScene: {
    /** A scene without a heading, inside a sentence. */
    untitledScene: string;
    /** A scene without a heading, as a title of its own. */
    untitledSceneTitle: string;
    /**
     * When the caret is in no scene. The web draws it in place of the scene's
     * heading ("Scene: (click…)"); React Native draws it as the whole line.
     */
    chooseScene: string;
    /** The scope name of the sections that work on the caret's scene. */
    currentScene: string;
    /** `{count}`: elements left out. Appended to an "Inserted…" note, so it starts with a space. */
    skippedNoStyle: string;
    /** Appended to a note about a change, so it starts with a space. */
    undoHint: string;
    insert: string;
    discard: string;
    /** Label of the "how strongly to rewrite" choice. */
    intensityLabel: string;
    intensityLight: string;
    intensityMedium: string;
    intensityBold: string;
    /** `{age}`: a life stage of a character. */
    ageOption: string;
  };
  /** `AssignBeatSection`. */
  assignBeat: {
    heading: string;
    blurb: string;
    noBeats: string;
    /** `{count}`. */
    availableOne: string;
    availableOther: string;
    scopeLabel: string;
    scopeScene: string;
    scopeScript: string;
    /** `{heading}` (drawn bold). */
    scene: string;
    runScene: string;
    runScript: string;
    assigning: string;
    /** `{done}`, `{total}`. */
    progress: string;
    /** `{title}`: the beat. */
    assignedOne: string;
    noFit: string;
    /** `{assigned}`, `{total}`. */
    assignedMany: string;
    failed: string;
  };
  /** `InsertShotsSection`. */
  insertShots: {
    heading: string;
    blurb: string;
    scopeLabel: string;
    scopeScene: string;
    scopeScript: string;
    /** `{heading}` (drawn bold). */
    scene: string;
    /** `{count}`: shots the scene already has. Follows the scene line, so it starts with a space. */
    existingOne: string;
    existingOther: string;
    runScene: string;
    runScript: string;
    working: string;
    /** `{done}`, `{total}`. */
    progress: string;
    /** `{count}`. */
    insertedOne: string;
    insertedOther: string;
    insertedNone: string;
    /** `{count}`: shots. The start of the whole-script result. */
    acrossShotsOne: string;
    acrossShotsOther: string;
    /** `{shots}`: the `acrossShots…` text; `{count}`: scenes. */
    acrossScenesOne: string;
    acrossScenesOther: string;
    failed: string;
  };
  /** `RevisionSummarySection`. */
  revisionSummary: {
    heading: string;
    blurb: string;
    noSnapshots: string;
    /** Accessible name of the snapshot choice. */
    snapshotLabel: string;
    /** A snapshot without a name. */
    snapshotFallback: string;
    /** `{name}`, `{date}`. */
    snapshotOption: string;
    run: string;
    comparing: string;
    takeFirst: string;
    noContent: string;
    arcDrift: string;
    kindAdded: string;
    kindCut: string;
    kindRewritten: string;
    kindMoved: string;
    kindOther: string;
  };
  /** `ScriptBreakdownSection`. */
  scriptBreakdown: {
    heading: string;
    blurb: string;
    run: string;
    rerun: string;
    busy: string;
    copy: string;
    empty: string;
    none: string;
    cast: string;
    extras: string;
    stunts: string;
    props: string;
    wardrobe: string;
    makeupHair: string;
    setDressing: string;
    vehicles: string;
    animals: string;
    sfx: string;
    vfx: string;
    sound: string;
    special: string;
  };
  /** `TensionCurveSection`. */
  tensionCurve: {
    heading: string;
    blurb: string;
    run: string;
    rescore: string;
    busy: string;
    empty: string;
    noScores: string;
    /** Accessible name of the drawing. */
    chartLabel: string;
    /** `{heading}`, `{intensity}`: what a point says. */
    point: string;
    /** `{heading}`, `{intensity}`, `{note}`. */
    pointWithNote: string;
    lowTension: string;
    /** `{heading}`, `{intensity}`. */
    sag: string;
  };
  /** `GenerateScriptSection`. */
  generateScript: {
    heading: string;
    blurb: string;
    storyLabel: string;
    storyPlaceholder: string;
    titleLabel: string;
    run: string;
    busy: string;
    /** `{count}`. */
    insertedOne: string;
    insertedOther: string;
  };
  /** `PolishDialogueSection`. */
  polishDialogue: {
    heading: string;
    /** `{name}`: the character. */
    blurb: string;
    scopeLabel: string;
    allScenes: string;
    stageLabel: string;
    /** `{count}`: lines to send. */
    runOne: string;
    runOther: string;
    busy: string;
    noSkeleton: string;
    /** `{name}`. */
    noDialogue: string;
    /** `{sent}`, `{total}`. */
    truncated: string;
    nothing: string;
    /** `{count}`. */
    appliedOne: string;
    appliedOther: string;
    /** `{count}`. Appended to the "Applied…" note, so it starts with a space. */
    stale: string;
    /** Name of a proposal's checkbox when its scene has no heading. */
    applyLine: string;
    /** `{count}`. */
    applyOne: string;
    applyOther: string;
  };
  /** `PolishSceneSection`. */
  polishScene: {
    heading: string;
    blurb: string;
    /** `{scope}` (drawn bold), `{heading}`. */
    scopeWithScene: string;
    /** `{scope}` (drawn bold), `{hint}`. */
    scopeNoScene: string;
    /** `{name}`: accessible name of a character's life-stage choice. */
    ageLabel: string;
    /** Accessible name of the "how much" choice. */
    intensityAria: string;
    noSkeleton: string;
    unsupported: string;
    noSpeakers: string;
    run: string;
    busy: string;
    before: string;
    after: string;
    replace: string;
    replaced: string;
    changed: string;
  };
  /** `SmartPasteSection`. */
  smartPaste: {
    heading: string;
    blurb: string;
    /** The choice's placeholder and accessible name. */
    select: string;
    charactersLabel: string;
    charactersAbout: string;
    charactersRun: string;
    charactersBusy: string;
    scriptLabel: string;
    scriptAbout: string;
    scriptRun: string;
    scriptBusy: string;
    storyLabel: string;
    storyAbout: string;
    storyRun: string;
    storyBusy: string;
    plotsLabel: string;
    plotsAbout: string;
    plotsRun: string;
    plotsBusy: string;
    clipEmpty: string;
    clipDenied: string;
    pasteEmpty: string;
    /** `{count}`: words on the clipboard. */
    wordsStyledOne: string;
    wordsStyledOther: string;
    wordsPlainOne: string;
    wordsPlainOther: string;
    /** Label of the box to paste into. */
    boxLabel: string;
    boxPlaceholder: string;
    /** `{kind}`: a `…Label` text; `{max}`: a formatted number. */
    tooLongWords: string;
    tooLongChars: string;
    reread: string;
    noCharacters: string;
    /** `{name}`: accessible name of a character's checkbox. */
    applyCharacter: string;
    badgeNew: string;
    badgeExisting: string;
    badgeSame: string;
    /** `{age}`, `{fields}`: a new life stage of a new character. */
    stageNew: string;
    /** `{age}`, `{fields}`: a new life stage of an existing character. */
    stageAdds: string;
    /** In place of `{fields}` when a new stage has only an age. */
    stageAgeOnly: string;
    /** `{age}`, `{fields}`. */
    stageFills: string;
    /** `{age}`. */
    stageSame: string;
    /** `{names}`. */
    aliases: string;
    /** `{count}`: characters ticked. */
    applyCount: string;
    apply: string;
    noPlots: string;
    plotNew: string;
    plotFill: string;
    plotKept: string;
    beforeFirstHeading: string;
    /** `{heading}` (drawn bold). */
    targetScene: string;
    targetEnd: string;
    /** `{count}`, `{names}`. */
    charactersAddedOne: string;
    charactersAddedOther: string;
    /** `{count}`, `{names}`. */
    charactersUpdated: string;
    charactersFailed: string;
    nothingToChange: string;
    /** `{changes}`: the parts above, joined. */
    charactersDone: string;
    /** `{count}`, `{names}`. */
    plotsWrittenOne: string;
    plotsWrittenOther: string;
    /** `{count}`. Appended to the plots note. */
    plotsKeptOne: string;
    plotsKeptOther: string;
    /** `{changes}`. */
    plotsDone: string;
    /** `{count}`: elements. */
    insertedOne: string;
    insertedOther: string;
    /** `{inserted}`: an `inserted…` text; `{heading}`. */
    insertedAfter: string;
    /** `{inserted}`. */
    insertedAtEnd: string;
    /** In place of `{heading}` in `insertedAfter` when the scene has none. */
    theCurrentScene: string;
  };
}

export const DEFAULT_AISCENE_TEXTS: AisceneTexts = {
  aiScene: {
    untitledScene: '(untitled scene)',
    untitledSceneTitle: 'Untitled scene',
    chooseScene: byPlatform(
      '(click in the script to choose a scene)',
      'Tap in the script to choose a scene.'
    ),
    currentScene: 'Current scene',
    skippedNoStyle:
      ' {count} skipped because this template has no style for them.',
    undoHint: ' You can undo this from the editor.',
    insert: 'Insert into script',
    discard: 'Discard',
    intensityLabel: 'How much',
    intensityLight: 'Light',
    intensityMedium: 'Medium',
    intensityBold: 'Bold',
    ageOption: 'Age {age}',
  },
  assignBeat: {
    heading: 'Assign scenes to beats',
    blurb:
      'Let the AI assign each scene to the beat it best serves. A scene belongs to one beat.',
    noBeats: byPlatform(
      'No beats yet. Open the Beats page (the beat icon in the editor toolbar) and add beats first, from a template or your own.',
      'No beats yet. Open the Beats page and add beats first, from a template or your own.'
    ),
    availableOne: '{count} beat available.',
    availableOther: '{count} beats available.',
    scopeLabel: 'What to assign',
    scopeScene: 'Current scene',
    scopeScript: 'Every scene in the script',
    scene: 'Scene: {heading}',
    runScene: 'Assign this scene',
    runScript: 'Assign all scenes',
    assigning: 'Assigning…',
    progress: '{done} / {total} scenes…',
    assignedOne: 'Assigned to “{title}”.',
    noFit: 'No beat fit this scene.',
    assignedMany: 'Assigned {assigned} of {total} scenes to beats.',
    failed: 'Could not assign beats.',
  },
  insertShots: {
    heading: 'Break scene into shots',
    blurb:
      'Insert shooting-script SHOT headings — the camera setups that cover the action — which you can then storyboard.',
    scopeLabel: 'What to break down',
    scopeScene: 'Current scene',
    scopeScript: 'Every scene without shots',
    scene: 'Scene: {heading}',
    existingOne: ' — already has {count} shot; more will be added.',
    existingOther: ' — already has {count} shots; more will be added.',
    runScene: 'Break this scene into shots',
    runScript: 'Add shots across the script',
    working: 'Working…',
    progress: '{done} / {total} scenes…',
    insertedOne: 'Inserted {count} shot.',
    insertedOther: 'Inserted {count} shots.',
    insertedNone: 'No shots were inserted.',
    acrossShotsOne: 'Inserted {count} shot',
    acrossShotsOther: 'Inserted {count} shots',
    acrossScenesOne: '{shots} across {count} scene without shots.',
    acrossScenesOther: '{shots} across {count} scenes without shots.',
    failed: 'Could not insert shots.',
  },
  revisionSummary: {
    heading: 'What changed since…',
    blurb:
      'A story-level summary of what changed between a snapshot and the current script.',
    noSnapshots:
      'Take a snapshot first (Snapshots panel), then come back to compare.',
    snapshotLabel: 'Snapshot to compare',
    snapshotFallback: 'Snapshot',
    snapshotOption: '{name} — {date}',
    run: 'Summarize changes',
    comparing: 'Comparing…',
    takeFirst:
      'Take a snapshot first, then compare the current script against it.',
    noContent: 'Could not read one of the versions.',
    arcDrift: 'Arc drift',
    kindAdded: 'added',
    kindCut: 'cut',
    kindRewritten: 'rewritten',
    kindMoved: 'moved',
    kindOther: 'other',
  },
  scriptBreakdown: {
    heading: 'Script breakdown',
    blurb:
      'A production breakdown — cast, props, wardrobe, VFX, stunts and more — scene by scene.',
    run: 'Break down the script',
    rerun: 'Re-run breakdown',
    busy: 'Breaking down…',
    copy: 'Copy breakdown',
    empty: 'Add some scenes first.',
    none: 'No production elements were found.',
    cast: 'Cast',
    extras: 'Extras',
    stunts: 'Stunts',
    props: 'Props',
    wardrobe: 'Wardrobe',
    makeupHair: 'Makeup/Hair',
    setDressing: 'Set dressing',
    vehicles: 'Vehicles',
    animals: 'Animals',
    sfx: 'SFX',
    vfx: 'VFX',
    sound: 'Sound',
    special: 'Special',
  },
  tensionCurve: {
    heading: 'Tension curve',
    blurb: byPlatform(
      'A per-scene dramatic-intensity graph. Click a point to jump to that scene.',
      'A per-scene dramatic-intensity graph. Tap a point to jump to that scene.'
    ),
    run: 'Plot tension curve',
    rescore: 'Rescore',
    busy: 'Scoring scenes…',
    empty: 'Add some scenes first.',
    noScores: 'The AI returned no scores.',
    chartLabel: 'Tension curve',
    point: '{heading} — intensity {intensity}',
    pointWithNote: '{heading} — intensity {intensity}: {note}',
    lowTension: 'Low-tension scenes:',
    sag: '{heading} ({intensity})',
  },
  generateScript: {
    heading: 'Generate script',
    blurb:
      'Tell the story in plain words; the AI writes it as a screenplay you can review before it goes into the script. Longer stories cost more credits.',
    storyLabel: 'Story',
    storyPlaceholder:
      'e.g. A lighthouse keeper finds a door in the rock one stormy night...',
    titleLabel: 'Title (optional)',
    run: 'Generate script',
    busy: 'Writing the script...',
    insertedOne: 'Inserted {count} element.',
    insertedOther: 'Inserted {count} elements.',
  },
  polishDialogue: {
    heading: "Polish dialogue with this character's skeleton",
    blurb:
      "Rewords {name}'s lines to fit who they are. You review every change before it is applied.",
    scopeLabel: 'Lines from',
    allScenes: 'All scenes',
    stageLabel: 'Write as',
    runOne: 'Polish {count} line',
    runOther: 'Polish {count} lines',
    busy: 'Polishing...',
    noSkeleton: byPlatform(
      'No skeleton filled in yet, so the AI has only the name to go on. Add details above for better results.',
      'No skeleton filled in yet, so the AI has only the name to go on. Add details for better results.'
    ),
    noDialogue: '{name} has no dialogue in the script yet.',
    truncated: 'Only the first {sent} of {total} lines are sent at once.',
    nothing: 'The AI found nothing worth changing: these lines already fit.',
    appliedOne: 'Applied {count} line.',
    appliedOther: 'Applied {count} lines.',
    stale: ' {count} skipped because the line changed since the AI saw it.',
    applyLine: 'Apply this line',
    applyOne: 'Apply {count} line',
    applyOther: 'Apply {count} lines',
  },
  polishScene: {
    heading: 'Polish scene with characters',
    blurb:
      "Rewrites the current scene's dialogue and action to fit each speaking character's skeleton. You compare before and after, then replace or discard.",
    scopeWithScene: 'Scope: {scope}: {heading}',
    scopeNoScene: 'Scope: {scope} {hint}',
    ageLabel: '{name} age',
    intensityAria: 'Scene polish intensity',
    noSkeleton: 'no skeleton yet',
    unsupported:
      'This scene has notes or other elements the AI cannot carry, so replacing it would lose them. Move them out first.',
    noSpeakers: 'No character speaks in this scene yet.',
    run: 'Polish scene',
    busy: 'Polishing...',
    before: 'Before',
    after: 'After',
    replace: 'Replace scene',
    replaced: 'Scene replaced. You can undo this from the editor.',
    changed:
      'The scene changed since the AI saw it, so nothing was replaced. Polish it again.',
  },
  smartPaste: {
    heading: 'Smart Paste',
    blurb: byPlatform(
      'Copy text anywhere, then choose what it is. The AI reads it from the clipboard and you review the result before anything is written.',
      'Choose what your text is. The AI reads it and you review the result before anything is written.'
    ),
    select: 'Smart Paste',
    charactersLabel: 'Characters',
    charactersAbout:
      'Finds the characters in the text and builds their skeletons. A character you already have keeps what you wrote: only blank fields are filled.',
    charactersRun: 'Build characters',
    charactersBusy: 'Reading the characters...',
    scriptLabel: 'Script',
    scriptAbout:
      'Formats the text as a script: scene headings, action, characters, dialogue. Your words are kept as they are.',
    scriptRun: 'Format as script',
    scriptBusy: 'Formatting the script...',
    storyLabel: 'Story',
    storyAbout:
      'Takes the text as a story and writes a script from it: the AI writes the scenes, action and dialogue.',
    storyRun: 'Write script from story',
    storyBusy: 'Writing the script...',
    plotsLabel: 'Plots',
    plotsAbout:
      'Finds the main plot and the subplots in the text. A plot you already wrote is kept: only empty ones are filled, new subplots are added.',
    plotsRun: 'Build plots',
    plotsBusy: 'Reading the plots...',
    clipEmpty: byPlatform(
      'The clipboard has no text. Copy the text first, or paste it into the box below.',
      'The clipboard has no text. Paste or type it below.'
    ),
    clipDenied: byPlatform(
      'The browser did not allow reading the clipboard. Paste the text into the box below instead.',
      'Could not read the clipboard. Paste or type the text below.'
    ),
    pasteEmpty: 'That paste had no text in it.',
    wordsStyledOne: byPlatform(
      'Clipboard: {count} word, styled text',
      '{count} word, styled text'
    ),
    wordsStyledOther: byPlatform(
      'Clipboard: {count} words, styled text',
      '{count} words, styled text'
    ),
    wordsPlainOne: byPlatform(
      'Clipboard: {count} word, plain text',
      '{count} word'
    ),
    wordsPlainOther: byPlatform(
      'Clipboard: {count} words, plain text',
      '{count} words'
    ),
    boxLabel: byPlatform('Paste the text here', 'Paste or type the text here'),
    // React Native's box has no placeholder.
    boxPlaceholder: byPlatform('Click here and press Ctrl+V / Cmd+V', ''),
    tooLongWords: byPlatform(
      'That is too long for {kind}: at most {max} words at once. Copy a smaller part and read the clipboard again. Nothing was sent or charged.',
      'That is too long for {kind}: at most {max} words at once. Nothing was sent or charged.'
    ),
    tooLongChars: byPlatform(
      'That is too long for {kind}: at most {max} characters at once. Copy a smaller part and read the clipboard again. Nothing was sent or charged.',
      'That is too long for {kind}: at most {max} characters at once. Nothing was sent or charged.'
    ),
    reread: byPlatform('Read clipboard again', 'Read clipboard'),
    noCharacters: 'The AI found no characters in that text.',
    applyCharacter: 'Apply {name}',
    badgeNew: 'new',
    badgeExisting: 'existing',
    badgeSame: 'nothing new',
    stageNew: 'Age {age}: {fields}',
    stageAdds: 'Adds age {age}: {fields}',
    stageAgeOnly: 'age only',
    stageFills: 'Age {age}: fills {fields}',
    stageSame: 'Age {age}: nothing to fill, your own text is kept',
    aliases: 'Also known as: {names}',
    applyCount: 'Apply ({count})',
    apply: 'Apply',
    noPlots: 'The AI found no plots in that text.',
    plotNew: 'new subplot',
    plotFill: 'fills empty',
    plotKept: 'kept as you wrote it',
    beforeFirstHeading: '(before the first scene heading)',
    targetScene: 'Goes after the scene {heading}.',
    targetEnd: byPlatform(
      'Goes at the end of the script (click in the script to choose a scene).',
      'Goes at the end of the script (tap in the script to choose a scene).'
    ),
    charactersAddedOne: '{count} character added ({names})',
    charactersAddedOther: '{count} characters added ({names})',
    charactersUpdated: '{count} updated ({names})',
    charactersFailed: '{count} could not be written ({names})',
    nothingToChange: 'Nothing to change',
    charactersDone:
      '{changes}. See Catalog, Characters. You can undo this from the editor.',
    plotsWrittenOne: '{count} plot written ({names})',
    plotsWrittenOther: '{count} plots written ({names})',
    plotsKeptOne: '; {count} kept as you wrote it',
    plotsKeptOther: '; {count} kept as you wrote them',
    plotsDone:
      '{changes}. See Catalog, Story. You can undo this from the editor.',
    insertedOne: 'Inserted {count} element',
    insertedOther: 'Inserted {count} elements',
    insertedAfter: '{inserted} after "{heading}".',
    insertedAtEnd: '{inserted}.',
    theCurrentScene: 'the current scene',
  },
};
