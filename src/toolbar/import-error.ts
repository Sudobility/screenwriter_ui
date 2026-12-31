import { isApiError } from '@sudobility/screenwriter_client';
import { fill } from '../texts';
import { DEFAULT_TOOLBAR_TEXTS, type ToolbarTexts } from '../texts/toolbar';

export interface DescribedError {
  code: string;
  message: string;
  /** IMPORT_INVALID: what the validator objected to. */
  issues: string[];
}

/**
 * A component's error mapping, when the app brings its own: any failure to a
 * message (and optionally the validator's issues and a code).
 */
export type DescribeError = (error: unknown) => {
  message: string;
  issues?: string[];
  code?: string;
};

/** A failure as its own message, unworded: React Native's default (its old library had no mapping). */
export const rawMessage: DescribeError = e => ({
  message: e instanceof Error ? e.message : String(e),
});

/**
 * Turns a failed import or export into text a writer can act on. `appName`
 * is the host brand (e.g. "ViaInk"); `texts` is the host's `importError`
 * group (English by default).
 */
export function describeError(
  e: unknown,
  appName: string,
  texts: ToolbarTexts['importError'] = DEFAULT_TOOLBAR_TEXTS.importError
): DescribedError {
  if (!isApiError(e)) {
    return {
      code: 'UNKNOWN',
      message: e instanceof Error ? e.message : String(e),
      issues: [],
    };
  }
  const message = e.message;
  switch (e.code) {
    case 'UNSUPPORTED_FORMAT':
      return {
        code: e.code,
        message: fill(texts.unsupportedFormat, { appName, message }),
        issues: [],
      };
    case 'IMPORT_FAILED':
      return {
        code: e.code,
        message: fill(texts.importFailed, { message }),
        issues: [],
      };
    case 'IMPORT_INVALID': {
      const raw =
        (
          e.details as
            { issues?: { code?: string; message?: string }[] } | undefined
        )?.issues ?? [];
      return {
        code: e.code,
        message: texts.importInvalid,
        issues: raw.map(i =>
          fill(texts.issue, {
            code: i.code ?? texts.issueCode,
            message: i.message ?? '',
          })
        ),
      };
    }
    case 'IMPORT_TOO_LARGE':
      return {
        code: e.code,
        message: fill(texts.tooLarge, { message }),
        issues: [],
      };
    case 'NETWORK_ERROR':
      return {
        code: e.code,
        message: fill(texts.network, { message }),
        issues: [],
      };
    default:
      return { code: e.code, message, issues: [] };
  }
}
