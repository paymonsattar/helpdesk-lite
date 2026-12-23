import { VALIDATION_FAILED_MESSAGE } from '../tickets/validation-messages';

export type ErrorCode = 'VALIDATION_FAILED';

export interface ErrorDetail {
  field: string;
  reason: string;
  allowed?: string[];
}

export interface ErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: ErrorDetail[];
  };
}

export function validationFailed(details: ErrorDetail[]): ErrorBody {
  return {
    error: {
      code: 'VALIDATION_FAILED',
      message: VALIDATION_FAILED_MESSAGE,
      details,
    },
  };
}
