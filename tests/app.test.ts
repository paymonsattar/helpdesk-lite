import request from 'supertest';
import { app } from '../src/app';

describe('GET /', () => {
  it('returns 200 with a hello message as JSON', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ message: 'Hello from HelpDesk Lite' });
  });
});
