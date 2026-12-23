import { z } from 'zod';
import type { ErrorDetail } from '../http/errors';
import { PRIORITIES } from './ticket';
import { REASONS } from './validation-messages';

/** Fields the server owns. Sending one is rejected as read-only (ADR 003). */
const READ_ONLY_FIELDS: ReadonlySet<string> = new Set([
  'id',
  'status',
  'assigneeId',
  'resolution',
  'createdAt',
  'updatedAt',
  'closedAt',
]);

/** Enum fields whose error detail lists the allowed values. */
const ALLOWED_VALUES: Readonly<Record<string, readonly string[]>> = {
  priority: PRIORITIES,
};

/** A string field: "is required" when absent, "must be a string" for any other type (including null). */
const requiredString = () =>
  z.string({
    error: (issue) =>
      issue.input === undefined ? REASONS.required : REASONS.mustBeString,
  });

export const newTicketSchema = z.strictObject({
  title: requiredString()
    .trim()
    .min(1, REASONS.titleLength)
    .max(120, REASONS.titleLength),
  description: requiredString()
    .trim()
    .min(1, REASONS.descriptionLength)
    .max(5000, REASONS.descriptionLength),
  requesterEmail: requiredString()
    .trim()
    .toLowerCase()
    .max(254, REASONS.invalidEmail)
    .pipe(z.email(REASONS.invalidEmail)),
  priority: z
    .enum(PRIORITIES, { error: REASONS.notAllowedValue })
    .default('medium'),
});

export type NewTicketInput = z.infer<typeof newTicketSchema>;

/**
 * Maps zod issues to contract error details: at most one detail per field
 * (the first issue wins), except unknown and read-only fields, which get one
 * detail each.
 */
export function toErrorDetails(error: z.ZodError): ErrorDetail[] {
  const details: ErrorDetail[] = [];
  const seen = new Set<string>();

  const add = (detail: ErrorDetail) => {
    if (seen.has(detail.field)) return;
    seen.add(detail.field);
    details.push(detail);
  };

  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) {
        add({
          field: key,
          reason: READ_ONLY_FIELDS.has(key)
            ? REASONS.readOnlyField
            : REASONS.unknownField,
        });
      }
      continue;
    }

    const field = String(issue.path[0] ?? 'body');
    const allowed = ALLOWED_VALUES[field];
    add(
      allowed
        ? { field, reason: issue.message, allowed: [...allowed] }
        : { field, reason: issue.message },
    );
  }

  return details;
}
