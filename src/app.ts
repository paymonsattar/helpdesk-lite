import express from 'express';
import type { Clock } from './clock';
import { createTicketsRouter } from './tickets/routes';
import type { TicketStore } from './tickets/ticket-store';

export interface AppDeps {
  ticketStore: TicketStore;
  clock: Clock;
}

export function createApp(deps: AppDeps): express.Express {
  const app = express();

  app.use(express.json());

  app.get('/', (_req, res) => {
    res.json({ message: 'Hello from HelpDesk Lite' });
  });

  app.use('/tickets', createTicketsRouter(deps));

  return app;
}
