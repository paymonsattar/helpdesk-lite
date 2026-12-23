import type { Ticket } from './ticket';
import type { NewTicketRecord, TicketStore } from './ticket-store';

export class InMemoryTicketStore implements TicketStore {
  private readonly tickets = new Map<number, Ticket>();
  private nextId = 1;

  create(data: NewTicketRecord): Ticket {
    const ticket: Ticket = { id: this.nextId++, ...data };
    this.tickets.set(ticket.id, ticket);
    return { ...ticket };
  }
}
