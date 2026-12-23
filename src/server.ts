import { createApp } from './app';
import { systemClock } from './clock';
import { InMemoryTicketStore } from './tickets/in-memory-ticket-store';

const port = Number(process.env.PORT ?? 3000);

const app = createApp({
  ticketStore: new InMemoryTicketStore(),
  clock: systemClock,
});

app.listen(port, (error) => {
  if (error) {
    throw error;
  }
  console.log(`HelpDesk Lite listening on http://localhost:${port}`);
});
