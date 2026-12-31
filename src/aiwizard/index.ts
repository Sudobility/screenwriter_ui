// The `aiwizard` area: the AI panel. One line per export.

/** The AI panel's body: a searchable list of actions, then the chosen action's screen. Props: documentId, host, onJumpTo, onViewStoryboard, onClose, readClipboard (seam), onCopy (seam). `AiWizardBody` is its old web name. */
export { AiWizard, AiWizardBody, type AiWizardProps } from './AiWizard';
/** The wizard's first screen: the grouped, searchable action list. Props: onOpen(action), query, onQueryChange. */
export { AiListScreen, type AiListScreenProps } from './AiListScreen';
/** The action registry (`AI_ACTIONS`, `GROUP_LABEL` hold the English defaults), its lookups, and `useAiActionTexts()`: the host's wording of it. */
export {
  AI_ACTIONS,
  GROUP_LABEL,
  GROUP_ORDER,
  actionById,
  useFilteredGroups,
  useAiActionTexts,
  type AiAction,
  type AiGroup,
  type AiActionTexts,
} from './actions';
/** What an action's screen is given, and the building blocks of the review / polish / trim screens. */
export {
  VERDICT,
  NoteBody,
  ReportView,
  SuggestionReview,
  Progress,
  type AiWizardCtx,
  type AiHook,
  type NoteBodyProps,
  type ReportViewProps,
  type SuggestionReviewProps,
  type ProgressProps,
} from './shared';
