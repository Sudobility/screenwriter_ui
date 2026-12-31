import { byPlatform } from './platform';

/** The texts of the `toolbar` area: one flat group per component. */
export interface ToolbarTexts {
  /** `DualDialogueToggle`. */
  dualDialogue: {
    /** Tooltip and accessible name where there is no keyboard (React Native). */
    label: string;
    /** The same on the web, naming the shortcut. */
    labelWithShortcut: string;
    /** Why it is disabled: the caret is not in a dialogue block. */
    needCaret: string;
    /** Why it is disabled: there is no block before this one. */
    needBlockBefore: string;
    /** Why it is disabled: the block before this one is not dialogue. */
    needBlockRightBefore: string;
  };
  /** `SceneOmitToggle`. */
  sceneOmit: {
    omit: string;
    restore: string;
  };
  /** `FixFormattingButton`. */
  fixFormatting: {
    label: string;
    /** `{count}`: what a press would fix. */
    labelCount: string;
    /** Tooltip when there is nothing to fix. */
    clean: string;
    /** `{count}` headings or cues. */
    caseIssues: string;
    /** `{count}` empty lines. */
    emptyIssues: string;
    /** `{count}` lines. */
    spaceIssues: string;
    /** Between the parts of the list of issues. */
    separator: string;
    /** Tooltip when there are issues; `{list}` is the parts joined. */
    issues: string;
  };
  /** `InsertShotButton`. */
  insertShot: {
    label: string;
  };
  /** `TechniqueMenu`. */
  technique: {
    label: string;
    /** `{label}`: the technique; `{count}`: its blanks. */
    done: string;
  };
  /** `ExportMenu`. */
  exportMenu: {
    export: string;
    exporting: string;
    /** Label of the Fountain format. */
    fountain: string;
    /** Label of the Final Draft format. */
    fdx: string;
    /** Label of the JSON backup format. */
    json: string;
    pdf: string;
    /** `{filename}`. */
    exported: string;
    dismiss: string;
    /** Title of the "lossy export" dialog; `{format}` in capitals. */
    lossTitle: string;
    cancel: string;
    downloadAnyway: string;
  };
  /** `ImportScript`. */
  importScript: {
    button: string;
    importing: string;
    /** Beside the button where a file can be dropped (web). */
    dropHint: string;
    dismiss: string;
    resultsTitle: string;
    stayHere: string;
    openDocument: string;
    /** Followed by the format. */
    detectedFormat: string;
    /** Followed by the document's title. */
    document: string;
  };
  /** `describeError`: a failed import or export, in words a writer can act on. */
  importError: {
    /** The product's name, used when a component gets no `appName`. */
    appName: string;
    /** `{appName}`, `{message}` (the server's). */
    unsupportedFormat: string;
    /** `{message}`. */
    importFailed: string;
    importInvalid: string;
    /** One validation issue: `{code}`, `{message}`. */
    issue: string;
    /** The `{code}` of an issue that has none. */
    issueCode: string;
    /** `{message}`. */
    tooLarge: string;
    /** `{message}`. */
    network: string;
  };
  /** `ConversionReportView`. */
  conversionReport: {
    /** `{count}`. */
    lost: string;
    /** `{count}`. */
    warnings: string;
    /** `{count}`. */
    notes: string;
    /** `{count}`. */
    errors: string;
    /** Between the counts of the summary line. */
    separator: string;
    /** `{elements}`, `{scenes}`. */
    stats: string;
    lossBanner: string;
    clean: string;
    groupErrors: string;
    groupLoss: string;
    groupWarn: string;
    groupInfo: string;
    /** A group's heading: `{title}`, `{count}`. */
    groupTitle: string;
    /** After a diagnostic that occurred `{count}` times. */
    times: string;
    /** After a diagnostic: the `{feature}` it is about. */
    feature: string;
  };
}

export const DEFAULT_TOOLBAR_TEXTS: ToolbarTexts = {
  dualDialogue: {
    label: 'Dual dialogue',
    labelWithShortcut: 'Dual dialogue (Ctrl/Cmd+Alt+D)',
    needCaret: 'Put the caret in a dialogue block',
    needBlockBefore: 'Dual dialogue needs a dialogue block before this one',
    needBlockRightBefore:
      'Dual dialogue needs a dialogue block right before this one',
  },
  sceneOmit: {
    omit: 'Omit scene',
    restore: 'Restore scene',
  },
  fixFormatting: {
    label: 'Fix formatting',
    labelCount: 'Fix formatting ({count})',
    clean:
      'Formatting is clean: capitals, empty lines and spacing are all in order',
    caseIssues: '{count} heading(s) or cue(s) typed in lower case',
    emptyIssues: '{count} empty line(s)',
    spaceIssues: '{count} line(s) with stray spaces',
    separator: ', ',
    issues: '{list}. Click to fix them all; you can undo it.',
  },
  insertShot: {
    label: 'Insert a SHOT heading at the caret',
  },
  technique: {
    label: 'Insert technique',
    done: '{label} inserted: fill in the {count} [bracketed] blanks.',
  },
  exportMenu: {
    export: 'Export',
    exporting: byPlatform('Exporting...', 'Exporting…'),
    fountain: 'Fountain (.fountain)',
    fdx: 'Final Draft (.fdx)',
    json: 'Backup (JSON)',
    pdf: 'PDF (print)',
    exported: 'Exported {filename}',
    dismiss: 'Dismiss',
    lossTitle: 'Export to {format}: some features are not kept',
    cancel: 'Cancel',
    downloadAnyway: 'Download anyway',
  },
  importScript: {
    button: 'Import script',
    importing: byPlatform('Importing...', 'Importing…'),
    dropHint: 'or drop a file on the list',
    dismiss: 'Dismiss',
    resultsTitle: 'Import results',
    stayHere: 'Stay here',
    openDocument: 'Open document',
    detectedFormat: 'Detected format:',
    document: 'Document:',
  },
  importError: {
    appName: 'ViaInk',
    unsupportedFormat:
      'This file is not a format {appName} can import (Fountain, Final Draft FDX, Fade In). {message}',
    importFailed:
      'The file looks like a script but could not be read: {message}',
    importInvalid:
      'The file was read, but the resulting document failed validation and was not created.',
    issue: '{code}: {message}',
    issueCode: 'issue',
    tooLarge: 'The file is too large to import. {message}',
    network:
      'Could not reach the server: {message}. Check your connection and try again.',
  },
  conversionReport: {
    lost: '{count} lost',
    warnings: '{count} warnings',
    notes: '{count} notes',
    errors: '{count} errors',
    separator: ' - ',
    stats: '({elements} elements, {scenes} scenes)',
    lossBanner:
      'Some features did not survive this conversion. Review the list below.',
    clean: 'Nothing to report: the conversion was clean.',
    groupErrors: 'Errors',
    groupLoss: 'Lost (did not survive the conversion)',
    groupWarn: 'Warnings',
    groupInfo: 'Notes',
    groupTitle: '{title} ({count})',
    times: '(x{count})',
    feature: '[{feature}]',
  },
};
