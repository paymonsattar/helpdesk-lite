import request from 'supertest';
import { createApp } from '../src/app';
import { InMemoryTicketStore } from '../src/tickets/in-memory-ticket-store';

describe('GET /', () => {
  it('returns 200 with a hello message as JSON', async () => {
    const app = createApp({
      ticketStore: new InMemoryTicketStore(),
      clock: () => new Date('2026-12-22T10:15:30.123Z'),
    });

    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ message: 'Hello from HelpDesk Lite' });
  });
});
