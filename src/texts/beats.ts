/** The texts of the `beats` area: one or more flat groups. */
export interface BeatsTexts {
  /** `BeatBoardCanvas`: the beats flowchart board. */
  beatBoard: {
    empty: string;
    /** Under `empty`, where dependencies are dragged (the web). */
    emptyHint: string;
    /** Under `empty`, where dependencies are tapped (React Native). */
    emptyHintTouch: string;
    /** The add button of the empty board. */
    addBeatEmpty: string;
    /** The add button of the toolbar. */
    addBeat: string;
    /** Tooltip of the toolbar's add button. */
    addBeatTitle: string;
    /** The title a new beat starts with. */
    newBeatTitle: string;
    deleteLink: string;
    /** Tooltip of "Delete link" with a dependency selected. */
    deleteLinkTitle: string;
    /** Tooltip of "Delete link" with none selected. */
    deleteLinkDisabledTitle: string;
    /** The toolbar's one-line help, where dependencies are dragged (the web). */
    hint: string;
    /** The toolbar's one-line help, where dependencies are tapped (React Native). */
    hintTouch: string;
    /** Shown for a beat without a title. */
    untitled: string;
    titlePlaceholder: string;
    bodyPlaceholder: string;
    save: string;
    cancel: string;
    /** `{count}`: scenes assigned to the beat (1). */
    sceneCountOne: string;
    /** `{count}`: scenes assigned to the beat (0, 2 or more). */
    sceneCountOther: string;
    /** Name of a beat's left connector. */
    portIn: string;
    /** Name of a beat's right connector, where it is dragged (the web). */
    portOut: string;
    /** Name of a beat's right connector, where it is tapped (React Native). */
    portOutTouch: string;
    /** Tooltip of a dependency arrow (the web). */
    linkTitle: string;
    /** Accessible name of a dependency arrow (React Native). */
    linkTitleTouch: string;
  };
  /** `CharacterSkeletonEditor`: the structured skeleton form. */
  skeletonEditor: {
    /** A chip that reveals an optional field. `{label}`: the field's label. */
    addField: string;
    /** Accessible name of a field's remove control. `{label}`: the field's label. */
    removeField: string;
    /** After the label of a required field. */
    requiredMark: string;
    /** What a field's remove control shows. */
    removeMark: string;
  };
}

export const DEFAULT_BEATS_TEXTS: BeatsTexts = {
  beatBoard: {
    empty: 'No beats yet.',
    emptyHint:
      'Add a beat here (or start from a template in the Beats list on the left), then arrange them and drag from a beat’s right connector to another’s left to show dependencies.',
    emptyHintTouch:
      'Add a beat here (or start from a template in the Beats list), then arrange them and tap a beat’s right connector, then another beat, to show dependencies.',
    addBeatEmpty: 'Add beat',
    addBeat: 'Beat',
    addBeatTitle: 'Add a new beat',
    newBeatTitle: 'New beat',
    deleteLink: 'Delete link',
    deleteLinkTitle: 'Delete the selected dependency (Delete)',
    deleteLinkDisabledTitle: 'Select a dependency arrow first',
    hint: 'Drag a beat’s right › onto another beat to add a dependency. Click a beat to edit it; click an arrow then press Delete to remove it.',
    hintTouch:
      'Tap a beat’s right › then another beat to add a dependency. Tap a beat to edit it; tap an arrow then Delete link.',
    untitled: '(untitled beat)',
    titlePlaceholder: 'Beat title',
    bodyPlaceholder: 'Description',
    save: 'Save',
    cancel: 'Cancel',
    sceneCountOne: '{count} scene',
    sceneCountOther: '{count} scenes',
    portIn: 'Incoming dependencies arrive here',
    portOut: 'Drag to another beat to add a dependency',
    portOutTouch: 'Start dependency from this beat',
    linkTitle: 'Click to select, then press Delete to remove this dependency',
    linkTitleTouch: 'Dependency arrow',
  },
  skeletonEditor: {
    addField: '+ {label}',
    removeField: 'Remove {label}',
    requiredMark: '*',
    removeMark: '×',
  },
};
