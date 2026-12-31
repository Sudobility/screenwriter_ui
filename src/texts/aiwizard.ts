import { byPlatform } from './platform';

/** The texts of the `aiwizard` area: the AI panel (action list, the review / polish / trim screens, their results). */
export interface AiwizardTexts {
  /** `AiWizard`: the panel's bar, its banners and its list screen. */
  aiWizard: {
    /** Title of the list screen and accessible name of the panel. */
    title: string;
    close: string;
    back: string;
    checking: string;
    unavailableTitle: string;
    unavailableBody: string;
    unknownAction: string;
    testMode: string;
    /** Accessible name of the consent prompt. */
    consentLabel: string;
    consentTitle: string;
    consentBody: string;
    consentAccept: string;
    consentDecline: string;
    dismiss: string;
    /** Accessible name of the search field. */
    searchLabel: string;
    searchPlaceholder: string;
    /** `{query}`. */
    noMatch: string;
  };
  /** The headings of the action groups, by `AiGroup`. */
  aiGroups: {
    generate: string;
    review: string;
    polish: string;
    analyze: string;
    assistant: string;
  };
  /**
   * The list rows of the actions: `<id>Title`, `<id>Blurb` and
   * `<id>Keywords` (extra search words, lower case), the action's id in
   * camel case (`insert-shots` is `insertShots`).
   */
  aiActions: {
    generateTitle: string;
    generateBlurb: string;
    generateKeywords: string[];
    insertShotsTitle: string;
    insertShotsBlurb: string;
    insertShotsKeywords: string[];
    storyboardTitle: string;
    storyboardBlurb: string;
    storyboardKeywords: string[];
    assignBeatTitle: string;
    assignBeatBlurb: string;
    assignBeatKeywords: string[];
    smartPasteTitle: string;
    smartPasteBlurb: string;
    smartPasteKeywords: string[];
    reviewTitle: string;
    reviewBlurb: string;
    reviewKeywords: string[];
    focusedReviewTitle: string;
    focusedReviewBlurb: string;
    focusedReviewKeywords: string[];
    breakdownTitle: string;
    breakdownBlurb: string;
    breakdownKeywords: string[];
    tensionTitle: string;
    tensionBlurb: string;
    tensionKeywords: string[];
    polishTitle: string;
    polishBlurb: string;
    polishKeywords: string[];
    trimTitle: string;
    trimBlurb: string;
    trimKeywords: string[];
    polishSceneTitle: string;
    polishSceneBlurb: string;
    polishSceneKeywords: string[];
    toneTitle: string;
    toneBlurb: string;
    toneKeywords: string[];
    alternatesTitle: string;
    alternatesBlurb: string;
    alternatesKeywords: string[];
    loglineTitle: string;
    loglineBlurb: string;
    loglineKeywords: string[];
    revisionTitle: string;
    revisionBlurb: string;
    revisionKeywords: string[];
    assistantTitle: string;
    assistantBlurb: string;
    assistantKeywords: string[];
    agentTitle: string;
    agentBlurb: string;
    agentKeywords: string[];
  };
  /** The "Coverage review" screen. */
  aiCoverage: {
    heading: string;
    blurb: string;
    scopeLabel: string;
    scopeScript: string;
    scopeScene: string;
    noScene: string;
    /** `{heading}` (drawn bold), `{context}` (one of the `context…` texts), `{outdated}` (an `outdated…` text or nothing). */
    sceneFull: string;
    /** Fills `{context}`; starts with its own punctuation. */
    contextFirst: string;
    /** `{count}`: scenes before this one. */
    contextBeforeOne: string;
    contextBeforeOther: string;
    /** `{count}`: outdated summaries. Fills `{outdated}`, so it starts with a space. */
    outdatedOne: string;
    outdatedOther: string;
    /** `{heading}` (drawn bold). */
    sceneAlso: string;
    checkingSummaries: string;
    /** `{heading}` (drawn bold), `{missing}`, `{scenes}` (a `scenesBefore…` text), `{have}` (a `have…` text, by `{missing}`), `{position}`, `{first}`. */
    blocked: string;
    /** `{count}`. */
    scenesBeforeOne: string;
    scenesBeforeOther: string;
    haveOne: string;
    haveOther: string;
    /** A scene without a heading, as `{first}`. */
    untitled: string;
    runScene: string;
    runScript: string;
    cancelled: string;
  };
  /** The "Focused review" screen. */
  aiFocusedReview: {
    heading: string;
    blurb: string;
    kindLabel: string;
    onlyScene: string;
    /** `{kind}`: the kind's name in lower case. */
    run: string;
    cancelled: string;
    noIssues: string;
    /** `{count}`, `{kind}`. */
    addedOne: string;
    addedOther: string;
    /** `{verdict}`. */
    verdict: string;
    /** `{verdict}`, `{rationale}`. */
    verdictRationale: string;
  };
  /** The names of the focused-review kinds, by `ReviewKind` in camel case (`loose-end` is `looseEnd`). */
  aiReviewKinds: {
    general: string;
    character: string;
    pacing: string;
    visual: string;
    continuity: string;
    looseEnd: string;
    dialogue: string;
    structure: string;
    theme: string;
    tone: string;
    format: string;
    stakes: string;
    studioExec: string;
    firstTen: string;
    representation: string;
    cliche: string;
    accuracy: string;
    clearance: string;
    scenePurpose: string;
    subtext: string;
  };
  /** The "Polish dialogue" screen. */
  aiPolish: {
    heading: string;
    blurb: string;
    /** `{scope}` (drawn bold: the `scopeName` text), `{scene}` (a `scopeHeading` or `scopeChoose` text). */
    scope: string;
    scopeName: string;
    /** `{heading}`. Fills `{scene}`, so it starts with its own punctuation. */
    scopeHeading: string;
    /** Fills `{scene}` (drawn muted), so it starts with a space. */
    scopeChoose: string;
    run: string;
    cancelled: string;
    foundNothing: string;
  };
  /** The "Trim for length" screen. */
  aiTrim: {
    heading: string;
    blurbScene: string;
    blurbScript: string;
    runScene: string;
    runScript: string;
    cancelled: string;
  };
  /** `ReportView`: a coverage report. */
  aiReport: {
    /** `{heading}`. */
    scopeScene: string;
    scopeScript: string;
    /** `{date}`. */
    lastReview: string;
    verdictRecommend: string;
    verdictConsider: string;
    verdictPass: string;
    summary: string;
    strengths: string;
    weaknesses: string;
    notesByScene: string;
    /** A scene without a heading, as the title of its notes. */
    scene: string;
    /** Accessible name of a note that jumps to its scene. */
    jumpToScene: string;
    severityPraise: string;
    severityMinor: string;
    severityModerate: string;
    severityMajor: string;
  };
  /** `SuggestionReview`: accepting and rejecting polish / trim suggestions. */
  aiSuggestions: {
    stale: string;
    runAgain: string;
    outOfDate: string;
    accepted: string;
    rejected: string;
    /** Accessible name of a suggestion's checkbox. */
    selectLabel: string;
    /** The text beside a suggestion's checkbox, ticked and not. */
    selected: string;
    notSelected: string;
    before: string;
    after: string;
    allDecided: string;
    acceptSelected: string;
    acceptAll: string;
    reject: string;
    /** `{count}`, `{accepted}`, `{rejected}`. */
    decided: string;
    /** `{accepted}`, `{rejected}`, `{pending}`. */
    counts: string;
    /** `{stale}`. Appended to `counts`. */
    countsStale: string;
  };
  /** `Progress`: a running AI job. */
  aiProgress: {
    /** `{stage}`, `{done}`, `{total}`. */
    stage: string;
    working: string;
    cancel: string;
  };
}

export const DEFAULT_AIWIZARD_TEXTS: AiwizardTexts = {
  aiWizard: {
    title: 'AI',
    close: 'Close',
    back: 'Back',
    checking: 'Checking whether AI is available...',
    unavailableTitle: 'AI is not configured on this server.',
    unavailableBody:
      'Review and polish need an AI provider. Ask whoever runs the server to set it up, then reopen this panel.',
    unknownAction: 'Unknown action.',
    testMode:
      'Test mode — these results are canned samples, not real AI output',
    consentLabel: 'AI consent',
    consentTitle: 'Use AI on your writing?',
    consentBody:
      'To review or polish, the script text is sent to an AI provider, which returns notes or suggestions. Nothing changes until you accept a suggestion.',
    consentAccept: 'I agree',
    consentDecline: 'Not now',
    dismiss: 'Dismiss',
    searchLabel: 'Search AI actions',
    searchPlaceholder: 'Search actions…',
    noMatch: 'No actions match “{query}”.',
  },
  aiGroups: {
    generate: 'Generate',
    review: 'Review',
    polish: 'Polish',
    analyze: 'Analyze',
    assistant: 'Assistant',
  },
  aiActions: {
    generateTitle: 'Generate script',
    generateBlurb: 'Write a draft script from a story you describe.',
    generateKeywords: ['write', 'draft', 'create', 'story'],
    insertShotsTitle: 'Break scene into shots',
    insertShotsBlurb:
      'Insert shooting-script SHOT headings for the camera setups.',
    insertShotsKeywords: [
      'shots',
      'shooting script',
      'camera',
      'coverage',
      'setups',
      'breakdown',
    ],
    storyboardTitle: 'Generate storyboard',
    storyboardBlurb:
      "Draw line-art storyboard frames for the current scene's shots.",
    storyboardKeywords: [
      'storyboard',
      'frames',
      'shots',
      'line art',
      'images',
      'visual',
      'scene',
    ],
    assignBeatTitle: 'Assign scenes to beats',
    assignBeatBlurb:
      'Let the AI assign each scene to the story beat it serves.',
    assignBeatKeywords: [
      'beat',
      'beats',
      'structure',
      'beat sheet',
      'assign',
      'outline',
    ],
    smartPasteTitle: 'Smart paste',
    smartPasteBlurb:
      'Turn pasted text into characters, a formatted script, or plots.',
    smartPasteKeywords: ['paste', 'import', 'clipboard', 'characters', 'plots'],
    reviewTitle: 'Coverage review',
    reviewBlurb: 'Summary, strengths, weaknesses and notes by scene.',
    reviewKeywords: ['coverage', 'notes', 'feedback', 'verdict'],
    focusedReviewTitle: 'Focused review',
    focusedReviewBlurb:
      'A targeted pass (character, pacing, visual…) filed as comments.',
    focusedReviewKeywords: [
      'character',
      'pacing',
      'visual',
      'continuity',
      'loose end',
      'comments',
    ],
    breakdownTitle: 'Script breakdown',
    breakdownBlurb: 'Production elements (props, cast, locations…) by scene.',
    breakdownKeywords: ['production', 'props', 'cast', 'elements'],
    tensionTitle: 'Tension curve',
    tensionBlurb: 'Plot the dramatic tension across the scenes and spot sags.',
    tensionKeywords: ['pacing', 'curve', 'drama', 'structure'],
    polishTitle: 'Polish dialogue',
    polishBlurb: 'Tighter dialogue in the current scene, accepted one by one.',
    polishKeywords: ['dialogue', 'tighten', 'suggestions'],
    trimTitle: 'Trim for length',
    trimBlurb: 'Shorter versions of lines to cut page count.',
    trimKeywords: ['shorten', 'cut', 'length', 'pages'],
    polishSceneTitle: 'Polish scene',
    polishSceneBlurb:
      "Rework the current scene using the characters' skeletons.",
    polishSceneKeywords: ['scene', 'rewrite', 'skeleton'],
    toneTitle: 'Tone',
    toneBlurb: 'Shift the tone of a scene (darker, lighter, funnier…).',
    toneKeywords: ['mood', 'style', 'voice'],
    alternatesTitle: 'Alternate lines',
    alternatesBlurb: 'Offer alternate takes on a selected line of dialogue.',
    alternatesKeywords: ['variations', 'options', 'line', 'dialogue'],
    loglineTitle: 'Logline & synopsis',
    loglineBlurb: 'Turn the script into a logline, synopsis and treatment.',
    loglineKeywords: ['pitch', 'summary', 'treatment'],
    revisionTitle: 'Revision summary',
    revisionBlurb: 'Summarize what changed since the last revision.',
    revisionKeywords: ['changes', 'diff', 'history'],
    assistantTitle: 'Assistant',
    assistantBlurb: 'Ask the AI about the script in your own words.',
    assistantKeywords: ['chat', 'ask', 'question', 'help'],
    agentTitle: 'Agent act',
    agentBlurb: 'Let the AI take multi-step actions on the script.',
    agentKeywords: ['automate', 'steps', 'act', 'tasks'],
  },
  aiCoverage: {
    heading: 'Review',
    blurb: 'Coverage notes: summary, strengths, weaknesses and notes by scene.',
    scopeLabel: 'What to review',
    scopeScript: 'Complete script',
    scopeScene: 'Current scene',
    noScene: byPlatform(
      'To review one scene, click in it in the script first.',
      'To review one scene, tap in it in the script first.'
    ),
    sceneFull:
      'Reviews {heading} in full{context}. Costs far fewer credits than the complete script.{outdated}',
    contextFirst: ' (it is the first scene)',
    contextBeforeOne: ', with the {count} scene before it as summaries',
    contextBeforeOther: ', with the {count} scenes before it as summaries',
    outdatedOne:
      ' {count} of those summaries is from before the scene was last changed; a review of the complete script refreshes them.',
    outdatedOther:
      ' {count} of those summaries are from before the scene was last changed; a review of the complete script refreshes them.',
    sceneAlso: 'Current scene: {heading} can also be reviewed on its own.',
    checkingSummaries: 'Checking which scenes have a summary...',
    blocked:
      '{heading} cannot be reviewed on its own yet: {missing} of the {scenes} before it {have} no summary (first: scene {position}, {first}). Review the complete script once; that summarises every scene.',
    scenesBeforeOne: '{count} scene',
    scenesBeforeOther: '{count} scenes',
    haveOne: 'has',
    haveOther: 'have',
    untitled: 'untitled',
    runScene: 'Review this scene',
    runScript: 'Review this script',
    cancelled: 'Review cancelled.',
  },
  aiFocusedReview: {
    heading: 'Focused review',
    blurb:
      'A targeted pass that files its findings as pending comments to triage in the Comments panel.',
    kindLabel: 'Review kind',
    onlyScene: 'Only the current scene',
    run: 'Run {kind} review',
    cancelled: 'Review cancelled.',
    noIssues: 'No issues found — nothing to comment on.',
    addedOne:
      'Added {count} comment ({kind}). Open the Comments panel to triage them.',
    addedOther:
      'Added {count} comments ({kind}). Open the Comments panel to triage them.',
    verdict: 'Verdict: {verdict}',
    verdictRationale: 'Verdict: {verdict} — {rationale}',
  },
  aiReviewKinds: {
    general: 'General',
    character: 'Character',
    pacing: 'Pacing',
    visual: 'Visual',
    continuity: 'Continuity',
    looseEnd: 'Loose end',
    dialogue: 'Dialogue',
    structure: 'Structure',
    theme: 'Theme',
    tone: 'Tone',
    format: 'Format',
    stakes: 'Stakes',
    studioExec: 'Studio exec',
    firstTen: 'First ten',
    representation: 'Representation',
    cliche: 'Cliche',
    accuracy: 'Accuracy',
    clearance: 'Clearance',
    scenePurpose: 'Scene purpose',
    subtext: 'Subtext',
  },
  aiPolish: {
    heading: 'Polish',
    blurb:
      'Tighter dialogue, as suggestions you accept or reject one by one. Nothing changes until you accept.',
    scope: 'Scope: {scope}{scene}',
    scopeName: 'Current scene',
    scopeHeading: ': {heading}',
    scopeChoose: byPlatform(
      ' (click in the script to choose a scene)',
      ' (tap in the script to choose a scene)'
    ),
    run: 'Polish dialogue',
    cancelled: 'Polish cancelled.',
    foundNothing: 'The AI found nothing worth changing in that scene.',
  },
  aiTrim: {
    heading: 'Trim for length',
    blurbScene:
      'Shorter versions of lines in the current scene, to cut page count. Review and accept each, like polish.',
    blurbScript:
      'Shorter versions of lines across the whole script, to cut page count. Review and accept each, like polish.',
    runScene: 'Trim the current scene',
    runScript: 'Trim the script',
    cancelled: 'Trim cancelled.',
  },
  aiReport: {
    scopeScene: 'Review of one scene: {heading}',
    scopeScript: 'Review of the complete script',
    lastReview: 'Last review: {date}',
    verdictRecommend: 'Recommend',
    verdictConsider: 'Consider',
    verdictPass: 'Pass',
    summary: 'Summary',
    strengths: 'Strengths',
    weaknesses: 'Weaknesses',
    notesByScene: 'Notes by scene',
    scene: 'Scene',
    jumpToScene: 'Jump to this scene',
    severityPraise: 'praise',
    severityMinor: 'minor',
    severityModerate: 'moderate',
    severityMajor: 'major',
  },
  aiSuggestions: {
    stale:
      'The script changed since these suggestions were made. The out-of-date ones are marked and were not applied; you can accept the rest or run it again.',
    runAgain: 'Run again',
    outOfDate: 'Out of date: this line changed',
    accepted: 'Accepted: already in your script',
    selectLabel: 'Select suggestion',
    rejected: 'Rejected',
    selected: 'Selected',
    notSelected: 'Not selected',
    before: 'Before',
    after: 'After',
    allDecided: 'Every suggestion has been decided. Run it again for new ones.',
    acceptSelected: 'Accept selected',
    acceptAll: 'Accept all',
    reject: 'Reject',
    decided:
      'Already decided ({count}): {accepted} accepted, {rejected} rejected',
    counts: '{accepted} accepted, {rejected} rejected, {pending} pending',
    countsStale: ', {stale} out of date',
  },
  aiProgress: {
    stage: '{stage} ({done}/{total})',
    working: 'Working...',
    cancel: 'Cancel',
  },
};
