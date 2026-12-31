// The `aiscene` area: the AI sections that work on scenes and the script.

/** Assigns the current scene, or every scene, to the beat it serves. Props: host, scene. */
export {
  AssignBeatSection,
  type AssignBeatSectionProps,
} from './AssignBeatSection';
/** Breaks the current scene, or every scene without shots, into shooting-script shots. Props: host, scene, onJumpTo. */
export {
  InsertShotsSection,
  type InsertShotsSectionProps,
} from './InsertShotsSection';
/** A story-level summary of what changed since a snapshot. Props: documentId, host. */
export {
  RevisionSummarySection,
  type RevisionSummarySectionProps,
} from './RevisionSummarySection';
/** A production breakdown by scene and category. Props: host, onJumpTo, onCopy. */
export {
  ScriptBreakdownSection,
  type ScriptBreakdownSectionProps,
} from './ScriptBreakdownSection';
/** The per-scene tension curve with its low points. Props: host, onJumpTo. */
export {
  TensionCurveSection,
  type TensionCurveSectionProps,
} from './TensionCurveSection';
/** Writes a script from a story, previewed before it is inserted. Props: host, onInserted. */
export {
  GenerateScriptSection,
  type GenerateScriptSectionProps,
} from './GenerateScriptSection';
/** Rewords one character's lines to fit their skeleton, applied line by line. Props: host, entity. */
export {
  PolishDialogueSection,
  type PolishDialogueSectionProps,
} from './PolishDialogueSection';
/** Rewrites the current scene to fit its speakers' skeletons, as a before / after. Props: host, scene. */
export {
  PolishSceneSection,
  type PolishSceneSectionProps,
} from './PolishSceneSection';
/** Turns clipboard text into characters, a script or plots, reviewed before it is written. Props: host, scene, onInserted, readClipboard. */
export {
  SmartPasteSection,
  type SmartPasteSectionProps,
  type SmartPasteKind,
} from './SmartPasteSection';
