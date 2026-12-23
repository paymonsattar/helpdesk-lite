import type { Ticket } from './ticket';

export type NewTicketRecord = Omit<Ticket, 'id'>;

export interface TicketStore {
  create(data: NewTicketRecord): Ticket;
}
