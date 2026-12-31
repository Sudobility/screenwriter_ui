// The `beats` area: the beat board and the character skeleton form.

/** The beats flowchart board: nodes, dependency arrows, inline editing. Props: host. */
export { BeatBoardCanvas, type BeatBoardCanvasProps } from './BeatBoardCanvas';
/** The structured skeleton form (Physical / Social / Psychological). Props: skeleton, onFieldCommit(key, value), socialExtra. */
export {
  CharacterSkeletonEditor,
  type CharacterSkeletonEditorProps,
} from './CharacterSkeletonEditor';
