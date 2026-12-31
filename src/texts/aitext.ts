/** The texts of the `aitext` area: the AI sections that work on text. */
export interface AitextTexts {
  /** `AgentActSection`. */
  agentAct: {
    heading: string;
    blurb: string;
    placeholder: string;
    propose: string;
    apply: string;
    noActions: string;
    /** `{category}`, `{body}`. */
    comment: string;
    /** Appended to `comment` when the operation carries one. `{suggestion}`. */
    commentSuggestion: string;
    /** `{from}`, `{to}`. */
    rename: string;
    /** After an applied operation. `{message}`: what applying it did. */
    done: string;
    /** Stands for a scene without a heading. */
    untitledScene: string;
  };
  /** `AlternatesSection`. */
  alternates: {
    heading: string;
    blurb: string;
    run: string;
    noCaret: string;
    noLine: string;
    stale: string;
    replaced: string;
    failed: string;
  };
  /** `AssistantSection`. */
  assistant: {
    heading: string;
    blurb: string;
    placeholder: string;
    ask: string;
    /** Before the writer's own message (ends with a space). */
    you: string;
    noScript: string;
    /** A cited scene without a heading. */
    untitledScene: string;
  };
  /** `CharacterInterviewBox`. `{name}` is the character's name. */
  characterInterview: {
    /** `{name}`. */
    heading: string;
    /** `{name}`. */
    blurb: string;
    /** `{name}`. */
    placeholder: string;
    ask: string;
    /** Before the writer's own message (ends with a space). */
    you: string;
    /** Before the character's answer (ends with a space). `{name}`. */
    speaker: string;
  };
  /** `GenerateSkeletonBox`. */
  generateSkeleton: {
    toggle: string;
    prompt: string;
    placeholder: string;
    generate: string;
    generating: string;
    close: string;
    nothing: string;
    /** `{count}` (1), `{fields}`: the names of the fields, joined with `fieldSeparator`. */
    filledOne: string;
    /** `{count}`, `{fields}`. */
    filledOther: string;
    fieldSeparator: string;
  };
  /** `VoiceProfileBox`. */
  voiceProfile: {
    heading: string;
    /** `{count}` (1): the character's lines in the script. */
    blurbOne: string;
    /** `{count}`. */
    blurbOther: string;
    analysing: string;
    noDialogue: string;
    generate: string;
    regenerate: string;
    summary: string;
    vocabulary: string;
    rhythm: string;
    tics: string;
    sample: string;
  };
  /** `ToneSection`. */
  tone: {
    heading: string;
    blurb: string;
    /** Accessible name of the tone picker. */
    select: string;
    /**
     * The names of the tones, in the order of `TONES` (darker, lighter,
     * funnier, more tense, more romantic, more formal, more casual, pulpier).
     * Only the name shown changes: the AI is always sent the English tone.
     */
    tones: string[];
    run: string;
    apply: string;
    noScene: string;
    stale: string;
    /** `{count}` (1). */
    appliedOne: string;
    /** `{count}`. */
    appliedOther: string;
    noChanges: string;
    /** In place of the new text of a line the AI cut. */
    cut: string;
  };
  /** `LoglineSynopsisSection`. */
  loglineSynopsis: {
    heading: string;
    blurb: string;
    generate: string;
    regenerate: string;
    writing: string;
    empty: string;
    logline: string;
    synopsis: string;
    treatment: string;
    /** Before the list of genres (ends with a space). */
    genre: string;
    genreSeparator: string;
    copy: string;
  };
}

export const DEFAULT_AITEXT_TEXTS: AitextTexts = {
  agentAct: {
    heading: 'Ask the AI to act',
    blurb:
      'Describe a change (“flag the slow scenes”, “rename Quinn to Quinlan”). The AI proposes steps; nothing happens until you apply each one.',
    placeholder: 'What should the AI do?',
    propose: 'Propose',
    apply: 'Apply',
    noActions: 'No actions proposed.',
    comment: 'Comment ({category}): {body}',
    commentSuggestion: ' — {suggestion}',
    rename: 'Rename character “{from}” → “{to}” everywhere',
    done: '✓ {message}',
    untitledScene: 'a scene',
  },
  alternates: {
    heading: 'Alternate lines',
    blurb:
      'A few other ways to write the line under the caret. Pick one to replace it.',
    run: 'Suggest alternates',
    noCaret: 'Put the caret on a line first.',
    noLine: 'Put the caret on an action, dialogue or similar line.',
    stale: 'The line changed since — generate alternates again.',
    replaced: 'Line replaced.',
    failed: 'Could not replace the line.',
  },
  assistant: {
    heading: 'Ask about the script',
    blurb:
      'Questions only — the assistant answers from the script and cites scenes. It never changes the script.',
    placeholder: 'Ask a question about the script…',
    ask: 'Ask',
    you: 'You: ',
    noScript: 'There is no script yet to ask about.',
    untitledScene: 'Untitled scene',
  },
  characterInterview: {
    heading: 'Interview {name}',
    blurb:
      'Ask {name} a question; they answer in character. Read-only — it never changes the script.',
    placeholder: 'Ask {name} something…',
    ask: 'Ask',
    you: 'You: ',
    speaker: '{name}: ',
  },
  generateSkeleton: {
    toggle: '✨ Generate from description',
    prompt: 'Describe the character in your own words',
    placeholder:
      "e.g. Maya is a 47 year old trauma surgeon who hasn't slept properly in years...",
    generate: 'Generate skeleton',
    generating: 'Generating...',
    close: 'Close',
    nothing:
      'Nothing new to fill in: every field the description covers already has a value.',
    filledOne:
      'Filled in {count} field: {fields}. Fields you had already filled in were kept.',
    filledOther:
      'Filled in {count} fields: {fields}. Fields you had already filled in were kept.',
    fieldSeparator: ', ',
  },
  voiceProfile: {
    heading: 'Voice profile',
    blurbOne:
      'How this character speaks, from their {count} line in the script. A reference only — it never changes the script.',
    blurbOther:
      'How this character speaks, from their {count} lines in the script. A reference only — it never changes the script.',
    analysing: 'Analysing…',
    noDialogue: 'No dialogue yet',
    generate: 'Generate voice profile',
    regenerate: 'Regenerate',
    summary: 'Summary',
    vocabulary: 'Vocabulary',
    rhythm: 'Rhythm',
    tics: 'Habits',
    sample: 'Sample line',
  },
  tone: {
    heading: 'Tonal pass',
    blurb:
      'Rewrite the current scene toward a tone, keeping the plot. Review each change before applying.',
    select: 'Tone',
    tones: [
      'darker',
      'lighter',
      'funnier',
      'more tense',
      'more romantic',
      'more formal',
      'more casual',
      'pulpier',
    ],
    run: 'Shift tone',
    apply: 'Apply',
    noScene: 'Put the caret in a scene with lines to retone first.',
    stale: 'The scene changed since — run the tone pass again.',
    appliedOne: 'Applied {count} edit.',
    appliedOther: 'Applied {count} edits.',
    noChanges: 'No changes suggested for this scene.',
    cut: '(cut)',
  },
  loglineSynopsis: {
    heading: 'Logline & synopsis',
    blurb:
      'Pitch material — logline, genre, synopsis and a short treatment — written from the whole script.',
    generate: 'Generate logline & synopsis',
    regenerate: 'Regenerate',
    writing: 'Writing…',
    empty: 'Write some script first.',
    logline: 'Logline',
    synopsis: 'Synopsis',
    treatment: 'Treatment',
    genre: 'Genre: ',
    genreSeparator: ', ',
    copy: 'Copy',
  },
};
