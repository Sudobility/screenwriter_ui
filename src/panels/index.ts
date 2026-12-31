// The `panels` area: the editor's right-hand document panels. Each renders
// the body of a `PanelFrame` (from `common`), which the editor page draws.

/** Structured comments on the script: add, reply, triage, fix with AI. Props: host, onJumpTo, canTriage, authorName. */
export { CommentsPanel, type CommentsPanelProps } from './CommentsPanel';
/** The AI "fix this note" block under a review note or comment. Props: host, note, sceneId, onJumpTo, onApplied. */
export { NoteFixes, type NoteFixesProps } from './NoteFixes';
/** Snapshots and automatic version points: save, open, fork. Props: session, onForked, rebasedTick. */
export { SnapshotsPanel, type SnapshotsPanelProps } from './SnapshotsPanel';
/** Revision sets, Revision Mode, mark display and the Revised pages list. Props: host, layout, onGoToPage. */
export { RevisionsPanel, type RevisionsPanelProps } from './RevisionsPanel';
/** Top-bar chip shown while Revision Mode is on (`REV: Blue`). Props: host, onClick. */
export {
  RevisionIndicator,
  type RevisionIndicatorProps,
} from './RevisionsPanel';
