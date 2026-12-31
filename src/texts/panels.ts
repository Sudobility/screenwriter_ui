import { byPlatform } from './platform';

/** The texts of the `panels` area: the editor's document panels. */
export interface PanelsTexts {
  /** `CommentsPanel`. */
  comments: {
    /** `{open}`: comments that are pending or TODO. */
    count: string;
    /** `{open}`, `{todo}`: shown instead of `count` when there are TODOs. */
    countTodo: string;
    /** `{target}`: one of the `target…` texts below. */
    on: string;
    /** Shown while the editor has no cursor to attach a comment to. */
    noTarget: string;
    /** `{heading}`: the scene's heading, or `untitledHeading`. */
    targetScene: string;
    untitledHeading: string;
    /** `{scene}`: the scene's heading, or `aScene`. */
    targetLineIn: string;
    aScene: string;
    targetLine: string;
    targetSelection: string;
    /** Accessible name of the category picker. */
    categoryLabel: string;
    draftPlaceholder: string;
    suggestionPlaceholder: string;
    add: string;
    showHistory: string;
    /** `{count}`: TODO comments. */
    fixAllOne: string;
    fixAllOther: string;
    fixingAll: string;
    /** `{count}`: TODOs fixed, none left over. */
    fixedOne: string;
    fixedOther: string;
    /** `{count}`: TODOs fixed; `{skipped}`: TODOs left for the writer. */
    fixedSkippedOne: string;
    fixedSkippedOther: string;
    /** No open comment (completed and rejected ones are hidden). */
    empty: string;
    /** No comment at all (completed and rejected ones are shown). */
    emptyAll: string;
    untitledScene: string;
    /** Heading of the comments attached to no scene. */
    wholeScript: string;
    sourceAi: string;
    sourceWriter: string;
    sourceMember: string;
    statusPending: string;
    statusTodo: string;
    statusRejected: string;
    statusCompleted: string;
    /** The label before a comment's suggestion. */
    suggestion: string;
    /** `{name}`: the author; `{when}`: date and time. */
    byline: string;
    jump: string;
    reply: string;
    confirm: string;
    complete: string;
    reject: string;
    fixWithAi: string;
    hideAi: string;
    reopen: string;
    replyPlaceholder: string;
    send: string;
  };
  /** `NoteFixes`: the AI "fix this note" block. */
  noteFixes: {
    suggest: string;
    suggestOther: string;
    thinking: string;
    /** For a note about no single scene. */
    aboutWhole: string;
    noScene: string;
    noFix: string;
    staleOnApply: string;
    /** `{summary}`: what the accepted fix did. */
    applied: string;
    /** `{n}`: the fix's number; its summary follows. */
    fix: string;
    /** `{type}`: one of the `type…` texts, for a line the fix removes. */
    removed: string;
    typeAction: string;
    typeCharacter: string;
    typeParenthetical: string;
    typeDialogue: string;
    typeTransition: string;
    accept: string;
    show: string;
    dismiss: string;
  };
  /** `SnapshotsPanel`. */
  snapshots: {
    intro: string;
    /** Accessible name and placeholder of the name field. */
    nameLabel: string;
    /** Accessible name of the note field. */
    noteLabel: string;
    notePlaceholder: string;
    save: string;
    yours: string;
    none: string;
    automatic: string;
    versions: string;
    noVersions: string;
    /** `{when}`, `{reason}`, `{words}`: one automatic version point. */
    versionLine: string;
    kindManual: string;
    kindAuto: string;
    /** `{reason}`: why the snapshot was taken automatically. */
    kindAutoReason: string;
    currentBase: string;
    /** `{when}`: creation time; `{name}`: the snapshot it came from, or `earlier`. */
    createdFrom: string;
    earlier: string;
    confirmOpen: string;
    replace: string;
    cancel: string;
    open: string;
    fork: string;
    /** Accessible name of the fork's title field. */
    forkTitleLabel: string;
    /** `{title}`: the document's title, or `untitled`; `{name}`: the snapshot. */
    forkTitle: string;
    untitled: string;
    createFork: string;
  };
  /** `RevisionsPanel` and `RevisionIndicator`. */
  revisions: {
    /** `{name}`: the active revision's short name ("Blue"). */
    indicator: string;
    indicatorHint: string;
    mode: string;
    modeHint: string;
    /** The mode button's hint while no revision was started. */
    modeNeedsRevision: string;
    /** `{name}`: the active revision's short name. */
    on: string;
    off: string;
    showMarks: string;
    startTitle: string;
    /** Accessible name of the colour picker. */
    colourLabel: string;
    /** Accessible name of the date field. */
    dateLabel: string;
    /** React Native only: the form a date is typed in. */
    datePlaceholder: string;
    start: string;
    /** `{name}`: the chosen revision's short name. */
    startNamed: string;
    startHint: string;
    sets: string;
    clearAll: string;
    noSets: string;
    /** `{count}`: marked elements of a set. */
    marked: string;
    clearSet: string;
    pages: string;
    noPages: string;
    /** `{command}`: the id of the command that was refused. */
    commandFailed: string;
  };
}

export const DEFAULT_PANELS_TEXTS: PanelsTexts = {
  comments: {
    count: '{open} open',
    countTodo: '{open} open, {todo} TODO',
    on: 'On: {target}',
    noTarget: 'Place your cursor in the script, or select text, to comment.',
    targetScene: 'Scene — {heading}',
    untitledHeading: 'untitled',
    targetLineIn: 'A line in {scene}',
    aScene: 'a scene',
    targetLine: 'A line',
    targetSelection: 'Selected text',
    categoryLabel: 'Comment category',
    draftPlaceholder: 'Comment…',
    suggestionPlaceholder: 'Suggestion (optional, concrete action)…',
    add: 'Add comment',
    showHistory: 'Show completed & rejected',
    fixAllOne: 'Fix all {count} TODO with AI',
    fixAllOther: 'Fix all {count} TODOs with AI',
    fixingAll: 'Fixing TODOs…',
    fixedOne: 'Fixed {count} TODO with AI. Undo from the editor if needed.',
    fixedOther: 'Fixed {count} TODOs with AI. Undo from the editor if needed.',
    fixedSkippedOne:
      'Fixed {count} TODO with AI, left {skipped} that need a manual change. Undo from the editor if needed.',
    fixedSkippedOther:
      'Fixed {count} TODOs with AI, left {skipped} that need a manual change. Undo from the editor if needed.',
    empty: 'No comments to review yet.',
    emptyAll: 'No comments yet.',
    untitledScene: 'Untitled scene',
    wholeScript: 'Whole script',
    sourceAi: 'AI review',
    sourceWriter: 'Writer',
    sourceMember: 'Reviewer',
    statusPending: 'Pending',
    statusTodo: 'TODO',
    statusRejected: 'Rejected',
    statusCompleted: 'Done',
    suggestion: 'Suggestion:',
    byline: '{name} · {when}',
    jump: 'Jump',
    reply: 'Reply',
    confirm: 'Confirm',
    complete: 'Complete',
    reject: 'Reject',
    fixWithAi: 'Fix with AI',
    hideAi: 'Hide AI',
    reopen: 'Reopen',
    replyPlaceholder: 'Reply…',
    send: 'Send',
  },
  noteFixes: {
    suggest: 'Suggest fixes',
    suggestOther: 'Suggest other fixes',
    thinking: 'Thinking of fixes...',
    aboutWhole: 'About the script as a whole: no single scene to change.',
    noScene:
      'That scene is no longer in the script, or has no lines to change.',
    noFix:
      'The AI found no way to fix this by changing lines of this scene. It may need a change in the story or in another scene.',
    staleOnApply:
      'The scene changed since these fixes were suggested, so nothing was applied. Ask for fixes again.',
    applied: 'Applied: {summary} You can undo this from the editor.',
    fix: 'Fix {n}:',
    removed: '{type}: removed',
    typeAction: 'Action',
    typeCharacter: 'Character',
    typeParenthetical: 'Parenthetical',
    typeDialogue: 'Dialogue',
    typeTransition: 'Transition',
    accept: 'Accept this fix',
    show: 'Show in script',
    dismiss: 'Dismiss fixes',
  },
  snapshots: {
    intro:
      'A snapshot freezes the script as it is now. Open one to go back to it, or fork one to try a different branch in a new document.',
    nameLabel: 'Snapshot name',
    noteLabel: 'Snapshot note',
    notePlaceholder: 'Note (optional)',
    save: 'Save snapshot',
    yours: 'Your snapshots',
    none: 'None yet.',
    automatic: 'Automatic snapshots',
    versions: 'Automatic version points',
    noVersions: 'None yet (one is recorded every few minutes while you edit).',
    versionLine: byPlatform(
      '{when} - {reason} - {words} words',
      '{when} — {reason} — {words} words'
    ),
    kindManual: 'manual',
    kindAuto: 'auto',
    kindAutoReason: 'auto: {reason}',
    currentBase: 'current base',
    createdFrom: byPlatform('{when} - from {name}', '{when} — from {name}'),
    earlier: 'earlier snapshot',
    confirmOpen:
      'Replace the current document content with this snapshot? Your current state is saved automatically first.',
    replace: 'Replace content',
    cancel: 'Cancel',
    open: 'Open',
    fork: 'Fork',
    forkTitleLabel: 'Fork title',
    forkTitle: '{title} - {name}',
    untitled: 'Untitled',
    createFork: 'Create fork',
  },
  revisions: {
    indicator: 'REV: {name}',
    indicatorHint: byPlatform(
      'Revision Mode is on: edits are marked. Click to open Revisions.',
      'Revision Mode is on. Open Revisions.'
    ),
    mode: 'Revision mode',
    modeHint: 'Mark every edit with the current revision',
    modeNeedsRevision: 'Start a revision first',
    on: 'On: {name}',
    off: 'Off',
    showMarks: 'Show revision marks',
    startTitle: 'Start new revision',
    colourLabel: 'Revision colour',
    dateLabel: 'Revision date',
    datePlaceholder: 'yyyy-mm-dd',
    start: 'Start revision',
    startNamed: 'Start revision: {name}',
    startHint:
      'Starting a revision turns Revision Mode on. Edits are marked with an asterisk in the margin; pages carry the colour and date.',
    sets: 'Revision sets',
    clearAll: 'Clear all marks',
    noSets: 'No revisions yet.',
    marked: '{count} marked',
    clearSet: 'Clear marks',
    pages: 'Revised pages',
    noPages: 'No revised pages.',
    commandFailed: 'Could not run {command}.',
  },
};
