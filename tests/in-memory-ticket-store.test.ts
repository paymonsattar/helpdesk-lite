import { InMemoryTicketStore } from '../src/tickets/in-memory-ticket-store';
import type { NewTicketRecord } from '../src/tickets/ticket-store';

const record: NewTicketRecord = {
  title: 'Printer on fire',
  description: 'Smoke is coming out of the printer on floor 2.',
  requesterEmail: 'jo@example.com',
  priority: 'medium',
  status: 'open',
  assigneeId: null,
  resolution: null,
  createdAt: '2026-12-22T10:15:30.123Z',
  updatedAt: '2026-12-22T10:15:30.123Z',
  closedAt: null,
};

describe('InMemoryTicketStore.create', () => {
  it('assigns sequential ids starting at 1 and returns the full ticket', () => {
    const store = new InMemoryTicketStore();

    const first = store.create(record);
    const second = store.create({ ...record, title: 'Second' });

    expect(first).toEqual({ id: 1, ...record });
    expect(second).toEqual({ id: 2, ...record, title: 'Second' });
  });
});
