# @sudobility/screenwriter_ui

Screenwriter's UI components for web and React Native, built on
[`@sudobility/ui`](https://github.com/Sudobility/ui).

## Exports

Host: `ScreenwriterUiProvider`, `useTexts`, `useIcon`, `Icon`, `useNavigation`, `useNotify`,
`DEFAULT_SCREENWRITER_TEXTS`, `DEFAULT_SCREENWRITER_ICONS`, `fill`, `plural` and their types.

- **common**: `IconButton`, `PanelFrame`, `AiRunButton`, `OutlineButton`, `ChipSelect`, `Section`, `SectionHeading`, `StatusLine`, `AiNotices`, `WordDiff`, `useAiActions`, `explainAiError`, `CreditPaywallProvider`, `useCreditPaywall`, `useModelTick`, `KeyShortcut`, `DynamicText`, `Field`, `Check`, `TOOLBAR_*` / `BUTTON_*` class constants.
- **toolbar**: `DualDialogueToggle`, `SceneOmitToggle`, `FixFormattingButton`, `InsertShotButton`, `TechniqueMenu`, `ExportMenu`, `ImportScript`, `ConversionReportView`, `describeError`, `dualStateOf`, `currentScene`.
- **search**: `FindReplaceBar`, `createProviders`, `compareOrder`, `afterMount`, types `FindNav`, `SearchProvider`, `SearchHit`, `SearchOptions`.
- **panels**: `CommentsPanel`, `NoteFixes`, `SnapshotsPanel`, `RevisionsPanel`, `RevisionIndicator`.
- **setup**: `TitlePagePanel`, `PageSetupPanel`, `LockingSection`, `ProjectStyleSettings`, `TITLE_PAGE_FIELDS`, `resolveSampleImageUrl`.
- **aitext**: `AgentActSection`, `AlternatesSection`, `AssistantSection`, `CharacterInterviewBox`, `GenerateSkeletonBox`, `VoiceProfileBox`, `ToneSection`, `LoglineSynopsisSection`, `TONES`, `describeAgentOperation`.
- **aiscene**: `AssignBeatSection`, `InsertShotsSection`, `RevisionSummarySection`, `ScriptBreakdownSection`, `TensionCurveSection`, `GenerateScriptSection`, `PolishDialogueSection`, `PolishSceneSection`, `SmartPasteSection`.
- **aiwizard**: `AiWizard` (alias `AiWizardBody`), `AiListScreen`, `AI_ACTIONS`, `GROUP_LABEL`, `GROUP_ORDER`, `actionById`, `useFilteredGroups`, `useAiActionTexts`, `ReportView`, `SuggestionReview`, `NoteBody`, `Progress`, `VERDICT`.
- **images**: `ImageUploadButton`, `ImageTile`, `CharacterSheetSection`, `LocationSheetSection`, `PropSheetSection`, `StoryboardSection`, `StoryboardDetail`, `GenerateStoryboardButton`, `ProductionImagesSection`, `useImageUris`, `useLookTiles`, types `ImageSeams` / `EntityImageSeams`.
- **catalog**: `EditorSidebar`, `EntityDetailView`.
- **beats**: `BeatBoardCanvas`, `CharacterSkeletonEditor`.

Each component exports its `Props` type. What only one platform can do is an optional prop the app
passes (on React Native: `pickImage`, `loadLooks`, `onDownload`, `readClipboard`; on web: `onPrintItem`,
`canPrintItem`, `confirm`). The out-of-credits paywall is the app's: give its openers to
`CreditPaywallProvider value`.

## Wiring

Mount the provider once near the root, then render components with props.

### Web

```tsx
import { ScreenwriterUiProvider } from '@sudobility/screenwriter_ui';

<ScreenwriterUiProvider
  texts={texts} // built from the app's i18n
  icons={icons} // optional: the app's heroicons
  href={path => `/${lang}${path}`}
  navigate={navigate} // React Router
  notify={(...a) => getInfoService().show(...a)}
>
  <App />
</ScreenwriterUiProvider>;
```

Tailwind `content`: `./node_modules/@sudobility/screenwriter_ui/dist/**/*.js`.

### React Native

The same provider, with `navigate` wired to React Navigation. Metro reads
`src` through the `react-native` export condition; Tailwind `content`:
`./node_modules/@sudobility/screenwriter_ui/src/**/*.{ts,tsx}`.

## Development

    bun install
    bun run verify
    ~/projects/ui/scripts/dev-sync.sh . ../<app>   # try it in an app before a release

## Platforms

Every component is written once on the `@sudobility/ui` contract; where the
two platforms behave differently a `UI_PLATFORM` branch says so in the same
file. One platform pair remains under `src/platform/`: `SearchLocator`
(find-in-page highlighting, which has no neutral form).
