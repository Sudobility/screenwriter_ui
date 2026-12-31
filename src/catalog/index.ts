// The `catalog` area: the editor's sidebar and the detail of what it selects.

/** The editor's left navigation: an icon rail (Beats, Scenes, Storyboards, Story, Notes, one per entity kind, "+") and the open section's list. Props: host, selectedEntityId, selectedStageId, onSelectEntity(entityId, stageId?), onJumpToScene(elementId), onShowScript, onShowBeats, onSelectStoryboard(sceneId), selectedStoryboardSceneId. */
export { EditorSidebar, type EditorSidebarProps } from './EditorSidebar';
/** The detail of the selected entity, life stage, story item or note. Props: host, entityId, stageId, onJumpTo(elementId), onSelectStage(stageId), onDeleted, scriptTitle, documentId, projectId; seams: imageSeams (`EntityImageSeams` of the images area), onChooseStyle, downloadImage, onPrintItem(entityId, stageId, scriptTitle), canPrintItem(entity, stageId). */
export {
  EntityDetailView,
  type EntityDetailViewProps,
} from './EntityDetailView';
