/** Every validation reason string returned to clients, in one place. */
export const REASONS = {
  required: 'is required',
  mustBeString: 'must be a string',
  titleLength: 'must be 1–120 characters',
  descriptionLength: 'must be 1–5000 characters',
  invalidEmail: 'must be a valid email address of at most 254 characters',
  notAllowedValue: 'must be one of the allowed values',
  readOnlyField: 'read-only field',
  unknownField: 'unknown field',
  bodyMustBeJsonObject: 'must be a JSON object sent as application/json',
} as const;

export const VALIDATION_FAILED_MESSAGE = 'Request validation failed';
