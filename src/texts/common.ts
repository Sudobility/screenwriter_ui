/** The texts of the `common` area: one or more flat groups. */
export interface CommonTexts {
  /** `PanelFrame`. */
  panelFrame: {
    /** The Close control's tooltip and accessible name. */
    close: string;
  };
  /** `AiNotices`: the status lines every AI action shows. */
  aiNotices: {
    testMode: string;
    unavailable: string;
    /** Accessible name of the consent notice. */
    consentLabel: string;
    consentTitle: string;
    consentBody: string;
    consentAccept: string;
    consentDecline: string;
    dismiss: string;
    /** `{count}`: credits left. */
    credits: string;
  };
  /** `AiRunButton`. */
  aiRun: {
    /** Shown in place of the label while the action runs. */
    busy: string;
  };
}

export const DEFAULT_COMMON_TEXTS: CommonTexts = {
  panelFrame: {
    close: 'Close',
  },
  aiNotices: {
    testMode:
      'Test mode — these results are canned samples, not real AI output',
    unavailable: 'AI is not configured on this server, so this is unavailable.',
    consentLabel: 'AI consent',
    consentTitle: 'Use AI on your writing?',
    consentBody:
      'To do this, the text or image you choose (a description, selected visual look, story, or script excerpt) is sent to an AI provider, which returns the result. Nothing is applied to your script until you accept it.',
    consentAccept: 'I agree',
    consentDecline: 'Not now',
    dismiss: 'Dismiss',
    credits: 'Credits: {count}',
  },
  aiRun: {
    busy: '…',
  },
};
