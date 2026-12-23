import { Router } from 'express';
import type { Clock } from '../clock';
import { validationFailed } from '../http/errors';
import { newTicketSchema, toErrorDetails } from './new-ticket-schema';
import type { TicketStore } from './ticket-store';
import { REASONS } from './validation-messages';

export interface TicketsRouterDeps {
  ticketStore: TicketStore;
  clock: Clock;
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createTicketsRouter({
  ticketStore,
  clock,
}: TicketsRouterDeps): Router {
  const router = Router();

  router.post('/', (req, res) => {
    // Express leaves req.body undefined when the Content-Type isn't JSON.
    const body: unknown = req.body;
    if (!isJsonObject(body)) {
      res
        .status(400)
        .json(
          validationFailed([
            { field: 'body', reason: REASONS.bodyMustBeJsonObject },
          ]),
        );
      return;
    }

    const parsed = newTicketSchema.safeParse(body);
    if (!parsed.success) {
      res.status(400).json(validationFailed(toErrorDetails(parsed.error)));
      return;
    }

    const now = clock().toISOString();
    const ticket = ticketStore.create({
      ...parsed.data,
      status: 'open',
      assigneeId: null,
      resolution: null,
      createdAt: now,
      updatedAt: now,
      closedAt: null,
    });

    res.status(201).location(`/tickets/${ticket.id}`).json(ticket);
  });

  return router;
}
