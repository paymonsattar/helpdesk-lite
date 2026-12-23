import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { InMemoryTicketStore } from '../src/tickets/in-memory-ticket-store';
import type { TicketStore } from '../src/tickets/ticket-store';
import {
  REASONS,
  VALIDATION_FAILED_MESSAGE,
} from '../src/tickets/validation-messages';

const NOW = '2026-12-22T10:15:30.123Z';
const ISO_UTC_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const ALLOWED_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const READ_ONLY_FIELDS: [string, unknown][] = [
  ['id', 99],
  ['status', 'closed'],
  ['assigneeId', 7],
  ['resolution', 'Fixed it'],
  ['createdAt', '2020-01-01T00:00:00.000Z'],
  ['updatedAt', '2020-01-01T00:00:00.000Z'],
  ['closedAt', '2020-01-01T00:00:00.000Z'],
];

const validBody = {
  title: 'Printer on fire',
  description: 'Smoke is coming out of the printer on floor 2.',
  requesterEmail: 'jo@example.com',
};

interface Detail {
  field: string;
  reason: string;
  allowed?: string[];
}

type Send = (app: Express) => request.Test;

function buildApp(
  ticketStore: TicketStore = new InMemoryTicketStore(),
): Express {
  return createApp({ ticketStore, clock: () => new Date(NOW) });
}

function postJson(body: unknown): Send {
  return (app) =>
    request(app)
      .post('/tickets')
      .send(body as object);
}

/**
 * Asserts a 400 VALIDATION_FAILED with exactly the given details (any order),
 * and that no ticket was created, checked two ways:
 * the store's create() is never called, and the next valid POST still gets id 1.
 */
async function expectRejected(send: Send, details: Detail[]): Promise<void> {
  const create = jest.fn();
  const spyStore: TicketStore = { create };
  const res = await send(buildApp(spyStore));

  expect(res.status).toBe(400);
  expect(res.headers['content-type']).toMatch(/application\/json/);
  expect(res.body).toEqual({
    error: {
      code: 'VALIDATION_FAILED',
      message: VALIDATION_FAILED_MESSAGE,
      details: expect.arrayContaining(details) as Detail[],
    },
  });
  expect(
    (res.body as { error: { details: Detail[] } }).error.details,
  ).toHaveLength(details.length);
  expect(create).not.toHaveBeenCalled();

  const app = buildApp();
  await send(app);
  const next = await postJson(validBody)(app);
  expect(next.status).toBe(201);
  expect((next.body as { id: number }).id).toBe(1);
}

describe('POST /tickets', () => {
  describe('AC1: valid input returns 201 with the ticket and a Location header', () => {
    it('returns 201 with a JSON body', async () => {
      const res = await postJson(validBody)(buildApp());

      expect(res.status).toBe(201);
      expect(res.headers['content-type']).toMatch(/application\/json/);
    });

    it('returns the full ticket with every contract field', async () => {
      const res = await postJson(validBody)(buildApp());

      expect(res.body).toEqual({
        id: 1,
        title: 'Printer on fire',
        description: 'Smoke is coming out of the printer on floor 2.',
        requesterEmail: 'jo@example.com',
        priority: 'medium',
        status: 'open',
        assigneeId: null,
        resolution: null,
        createdAt: NOW,
        updatedAt: NOW,
        closedAt: null,
      });
    });

    it('sets a Location header pointing at the new ticket', async () => {
      const res = await postJson(validBody)(buildApp());

      expect(res.headers['location']).toBe(
        `/tickets/${(res.body as { id: number }).id}`,
      );
    });

    it.each([
      ['1 character', 'x'],
      ['120 characters', 'x'.repeat(120)],
    ])('accepts a title of %s', async (_label, title) => {
      const res = await postJson({ ...validBody, title })(buildApp());

      expect(res.status).toBe(201);
      expect((res.body as { title: string }).title).toBe(title);
    });

    it('accepts a description of 5000 characters', async () => {
      const description = 'd'.repeat(5000);
      const res = await postJson({ ...validBody, description })(buildApp());

      expect(res.status).toBe(201);
      expect((res.body as { description: string }).description).toBe(
        description,
      );
    });

    it('trims strings and lowercases the email', async () => {
      const res = await postJson({
        title: '  Printer on fire  ',
        description: '\n Smoke everywhere \t',
        requesterEmail: '  Jo@Example.COM ',
      })(buildApp());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        title: 'Printer on fire',
        description: 'Smoke everywhere',
        requesterEmail: 'jo@example.com',
      });
    });
  });

  describe('AC2: server-generated id, status open, no assignee, UTC timestamps', () => {
    it('sets status open and leaves assignee, resolution and closedAt null', async () => {
      const res = await postJson(validBody)(buildApp());

      expect(res.body).toMatchObject({
        status: 'open',
        assigneeId: null,
        resolution: null,
        closedAt: null,
      });
    });

    it('sets createdAt and updatedAt from the injected clock', async () => {
      const res = await postJson(validBody)(buildApp());

      expect(res.body).toMatchObject({ createdAt: NOW, updatedAt: NOW });
    });

    it('formats timestamps as UTC ISO 8601 with milliseconds', async () => {
      const res = await postJson(validBody)(buildApp());
      const body = res.body as { createdAt: string; updatedAt: string };

      expect(body.createdAt).toMatch(ISO_UTC_MS);
      expect(body.updatedAt).toMatch(ISO_UTC_MS);
    });

    it('gives each new ticket a different id', async () => {
      const app = buildApp();

      const first = await postJson(validBody)(app);
      const second = await postJson(validBody)(app);

      expect((first.body as { id: number }).id).toBe(1);
      expect((second.body as { id: number }).id).toBe(2);
    });

    it('starts each app with a clean store', async () => {
      const a = await postJson(validBody)(buildApp());
      const b = await postJson(validBody)(buildApp());

      expect((a.body as { id: number }).id).toBe(1);
      expect((b.body as { id: number }).id).toBe(1);
    });
  });

  describe('AC3: priority defaults to medium and must be an allowed value', () => {
    it('defaults priority to medium', async () => {
      const res = await postJson(validBody)(buildApp());

      expect((res.body as { priority: string }).priority).toBe('medium');
    });

    it.each(ALLOWED_PRIORITIES)('saves priority %s', async (priority) => {
      const res = await postJson({ ...validBody, priority })(buildApp());

      expect(res.status).toBe(201);
      expect((res.body as { priority: string }).priority).toBe(priority);
    });

    it.each([
      ['an unknown value', 'critical'],
      ['the wrong case', 'HIGH'],
      ['null', null],
    ])('rejects a priority of %s', async (_label, priority) => {
      await expectRejected(postJson({ ...validBody, priority }), [
        {
          field: 'priority',
          reason: REASONS.notAllowedValue,
          allowed: ALLOWED_PRIORITIES,
        },
      ]);
    });
  });

  describe('AC4: invalid input returns 400 and creates no ticket', () => {
    it.each(['title', 'description', 'requesterEmail'])(
      'rejects a missing %s',
      async (field) => {
        const body: Record<string, unknown> = { ...validBody };
        delete body[field];

        await expectRejected(postJson(body), [
          { field, reason: REASONS.required },
        ]);
      },
    );

    it.each([
      ['title', '', REASONS.titleLength],
      ['title', '   ', REASONS.titleLength],
      ['description', '', REASONS.descriptionLength],
      ['description', ' \n\t ', REASONS.descriptionLength],
    ])(
      'rejects %s %j (empty or whitespace only)',
      async (field, value, reason) => {
        await expectRejected(postJson({ ...validBody, [field]: value }), [
          { field, reason },
        ]);
      },
    );

    it('rejects a title of 121 characters', async () => {
      await expectRejected(postJson({ ...validBody, title: 'x'.repeat(121) }), [
        { field: 'title', reason: REASONS.titleLength },
      ]);
    });

    it('rejects a description of 5001 characters', async () => {
      await expectRejected(
        postJson({ ...validBody, description: 'd'.repeat(5001) }),
        [{ field: 'description', reason: REASONS.descriptionLength }],
      );
    });

    it.each([
      ['not-an-email'],
      ['a@'],
      ['@b.com'],
      [''],
      [`${'a'.repeat(243)}@example.com`], // 255 characters: valid format, too long
    ])('rejects the email %j', async (requesterEmail) => {
      await expectRejected(postJson({ ...validBody, requesterEmail }), [
        { field: 'requesterEmail', reason: REASONS.invalidEmail },
      ]);
    });

    it.each([
      ['title', 123],
      ['description', null],
      ['requesterEmail', []],
    ])('rejects %s of the wrong type (%j)', async (field, value) => {
      await expectRejected(postJson({ ...validBody, [field]: value }), [
        { field, reason: REASONS.mustBeString },
      ]);
    });

    it('lists every failing field exactly once', async () => {
      await expectRejected(
        postJson({ title: '', requesterEmail: 'nope', priority: 'critical' }),
        [
          { field: 'title', reason: REASONS.titleLength },
          { field: 'description', reason: REASONS.required },
          { field: 'requesterEmail', reason: REASONS.invalidEmail },
          {
            field: 'priority',
            reason: REASONS.notAllowedValue,
            allowed: ALLOWED_PRIORITIES,
          },
        ],
      );
    });

    it('gives one detail for a field that breaks two rules', async () => {
      // Over 254 characters and no "@".
      await expectRejected(
        postJson({ ...validBody, requesterEmail: 'x'.repeat(300) }),
        [{ field: 'requesterEmail', reason: REASONS.invalidEmail }],
      );
    });

    it('gives one detail each for several unknown or read-only fields', async () => {
      await expectRejected(postJson({ ...validBody, id: 5, foo: 'bar' }), [
        { field: 'id', reason: REASONS.readOnlyField },
        { field: 'foo', reason: REASONS.unknownField },
      ]);
    });

    describe('body must be a JSON object sent as application/json', () => {
      const bodyDetail = [
        { field: 'body', reason: REASONS.bodyMustBeJsonObject },
      ];

      it('rejects a request with no body or Content-Type', async () => {
        await expectRejected(
          (app) => request(app).post('/tickets'),
          bodyDetail,
        );
      });

      it('rejects a text/plain body', async () => {
        await expectRejected(
          (app) =>
            request(app)
              .post('/tickets')
              .set('Content-Type', 'text/plain')
              .send(JSON.stringify(validBody)),
          bodyDetail,
        );
      });

      it('rejects a JSON array body', async () => {
        await expectRejected(postJson([validBody]), bodyDetail);
      });
    });
  });

  describe('AC5: server-owned fields are rejected and never saved', () => {
    it.each(READ_ONLY_FIELDS)(
      'rejects the read-only field %s',
      async (field, value) => {
        await expectRejected(postJson({ ...validBody, [field]: value }), [
          { field, reason: REASONS.readOnlyField },
        ]);
      },
    );

    it('rejects an unknown field', async () => {
      await expectRejected(postJson({ ...validBody, foo: 'bar' }), [
        { field: 'foo', reason: REASONS.unknownField },
      ]);
    });

    it('lists only the read-only field when the rest of the body is valid', async () => {
      await expectRejected(
        postJson({ ...validBody, priority: 'high', status: 'closed' }),
        [{ field: 'status', reason: REASONS.readOnlyField }],
      );
    });
  });
});
