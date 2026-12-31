// The `aitext` area: the AI sections that work on text. One line per export.

/** "Ask the AI to act": an instruction becomes a list of operations, each applied with its own button. Props: host, onJumpTo(sceneId). */
export {
  AgentActSection,
  describeAgentOperation,
  type AgentActSectionProps,
} from './AgentActSection';
/** Alternate rewrites of the line under the caret; picking one replaces it. Props: host, onJumpTo(sceneId). */
export {
  AlternatesSection,
  type AlternatesSectionProps,
} from './AlternatesSection';
/** A read-only chat about the script, citing scenes as jump links. Props: host, onJumpTo(sceneId). */
export {
  AssistantSection,
  type AssistantSectionProps,
} from './AssistantSection';
/** A chat with a character, answered in their voice. Props: host, name, aliases, profile. */
export {
  CharacterInterviewBox,
  type CharacterInterviewBoxProps,
} from './CharacterInterviewBox';
/** "Generate from description": fills the blank fields of a character skeleton. Props: existing, onApply(merged). */
export {
  GenerateSkeletonBox,
  type GenerateSkeletonBoxProps,
} from './GenerateSkeletonBox';
/** A character's voice profile, generated from their lines. Props: host, name, aliases, value, onChange(profile). */
export { VoiceProfileBox, type VoiceProfileBoxProps } from './VoiceProfileBox';
/** Tonal pass over one scene, previewed then applied. Props: host, sceneId, onJumpTo(sceneId). `TONES`: the tones the AI is asked for. */
export { ToneSection, TONES, type ToneSectionProps } from './ToneSection';
/** Logline, genre, synopsis and treatment from the whole script, to copy. Props: host, onCopy (optional). */
export {
  LoglineSynopsisSection,
  type LoglineSynopsisSectionProps,
} from './LoglineSynopsisSection';
