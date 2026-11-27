const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const http = require('node:http');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_jwt_secret';
process.env.JWT_EXPIRE = '1d';
process.env.NODE_ENV = 'test';

const app = require('../server');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { authorize } = require('../middleware/auth');
const ApiResponse = require('../utils/apiResponse');
const { appEvents, EVENT_TYPES } = require('../events/eventEmitter');
const registerEventHandlers = require('../events/eventHandlers');

const makeRequest = (method, path, body = null, headers = {}) =>
  new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    req.headers = {
      host: 'localhost',
      'content-type': 'application/json',
      ...Object.fromEntries(
        Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
      ),
    };

    const payload = body ? JSON.stringify(body) : null;
    if (payload) {
      req.headers['content-length'] = String(Buffer.byteLength(payload));
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      const raw = Buffer.concat(chunks).toString('utf8');
      origEnd(chunk, encoding, cb);
      try {
        resolve({ status: res.statusCode, body: JSON.parse(raw) });
      } catch {
        resolve({ status: res.statusCode, body: raw });
      }
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });

    process.nextTick(() => {
      if (payload) req.push(payload);
      req.push(null);
    });
  });

describe('Support Ticket System Backend Tests', () => {
  describe('Health & 404 Handling', () => {
    it('GET /api/health returns 200 and success: true', async () => {
      const res = await makeRequest('GET', '/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.message, 'API is running');
    });

    it('GET /api/unknown returns 404', async () => {
      const res = await makeRequest('GET', '/api/unknown');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
    });
  });

  describe('Authentication & Role Access Control', () => {
    it('rejects unauthenticated access to protected routes with 401', async () => {
      const res = await makeRequest('GET', '/api/tickets');
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });

    it('rejects invalid JWT token with 401', async () => {
      const res = await makeRequest('GET', '/api/tickets', null, {
        Authorization: 'Bearer invalid.jwt.token',
      });
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });

    it('rejects non-admin user on admin routes with 403', async () => {
      const origFindById = User.findById;
      User.findById = async () => ({ _id: 'user123', name: 'Regular', role: 'user' });
      try {
        const token = jwt.sign({ id: 'user123', role: 'user' }, process.env.JWT_SECRET);
        const res = await makeRequest('GET', '/api/admin/dashboard', null, {
          Authorization: `Bearer ${token}`,
        });
        assert.equal(res.status, 403);
        assert.equal(res.body.success, false);
      } finally {
        User.findById = origFindById;
      }
    });

    it('public registration ignores admin role in body and assigns user role', async () => {
      const origFindOne = User.findOne;
      const origCreate = User.create;
      let createdPayload = null;

      User.findOne = async () => null;
      User.create = async (data) => {
        createdPayload = data;
        return {
          _id: 'newUserId',
          name: data.name,
          email: data.email,
          role: data.role,
          generateAuthToken: () => 'mock-jwt-token',
        };
      };

      try {
        const res = await makeRequest('POST', '/api/auth/register', {
          name: 'Attacker',
          email: 'attacker@example.com',
          password: 'password123',
          role: 'admin',
        });
        assert.equal(res.status, 201);
        assert.equal(createdPayload.role, 'user');
        assert.equal(res.body.data.user.role, 'user');
      } finally {
        User.findOne = origFindOne;
        User.create = origCreate;
      }
    });

    it('authorize middleware blocks unauthorized roles', () => {
      const middleware = authorize('admin');
      let statusCode = null;
      let jsonPayload = null;
      let nextCalled = false;

      const req = { user: { role: 'user' } };
      const res = {
        status(code) { statusCode = code; return this; },
        json(data) { jsonPayload = data; return this; },
      };

      middleware(req, res, () => { nextCalled = true; });
      assert.equal(nextCalled, false);
      assert.equal(statusCode, 403);
      assert.equal(jsonPayload.success, false);
    });
  });

  describe('Input Validation Middleware', () => {
    it('rejects registration with invalid email and short password', async () => {
      const res = await makeRequest('POST', '/api/auth/register', {
        name: '',
        email: 'not-an-email',
        password: '123',
      });
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.equal(res.body.message, 'Validation failed');
      assert.ok(Array.isArray(res.body.errors));
      assert.ok(res.body.errors.length >= 2);
    });

    it('rejects ticket creation with missing title/description', async () => {
      const origFindById = User.findById;
      User.findById = async () => ({ _id: 'u1', role: 'user' });
      try {
        const token = jwt.sign({ id: 'u1', role: 'user' }, process.env.JWT_SECRET);
        const res = await makeRequest(
          'POST',
          '/api/tickets',
          { title: '', description: '' },
          { Authorization: `Bearer ${token}` }
        );
        assert.equal(res.status, 400);
        assert.equal(res.body.message, 'Validation failed');
      } finally {
        User.findById = origFindById;
      }
    });

    it('rejects invalid status on admin ticket update', async () => {
      const origFindById = User.findById;
      User.findById = async () => ({ _id: 'a1', role: 'admin' });
      try {
        const token = jwt.sign({ id: 'a1', role: 'admin' }, process.env.JWT_SECRET);
        const res = await makeRequest(
          'PUT',
          '/api/admin/tickets/507f1f77bcf86cd799439011',
          { status: 'invalid_status' },
          { Authorization: `Bearer ${token}` }
        );
        assert.equal(res.status, 400);
        assert.equal(res.body.message, 'Validation failed');
      } finally {
        User.findById = origFindById;
      }
    });
  });

  describe('Event-Driven Workflow & Activity Logging', () => {
    it('STATUS_CHANGED to resolved triggers both STATUS_CHANGED and TICKET_RESOLVED logs', async () => {
      const origCreate = ActivityLog.create;
      const loggedEvents = [];
      ActivityLog.create = async (doc) => {
        loggedEvents.push(doc);
        return doc;
      };

      appEvents.removeAllListeners();
      registerEventHandlers();

      try {
        appEvents.emit(EVENT_TYPES.STATUS_CHANGED, {
          ticket: { _id: 't1', title: 'Test Ticket' },
          user: { _id: 'a1' },
          oldStatus: 'in-progress',
          newStatus: 'resolved',
        });

        await new Promise((r) => setTimeout(r, 20));
        assert.equal(loggedEvents.length, 2);
        assert.equal(loggedEvents[0].eventType, 'STATUS_CHANGED');
        assert.equal(loggedEvents[1].eventType, 'TICKET_RESOLVED');
      } finally {
        ActivityLog.create = origCreate;
        appEvents.removeAllListeners();
      }
    });
  });

  describe('ApiResponse Utility', () => {
    it('formats paginated response correctly', () => {
      let statusCode = null;
      let body = null;
      const res = {
        status(code) { statusCode = code; return this; },
        json(data) { body = data; return this; },
      };

      ApiResponse.paginated(res, [{ id: 1 }], { page: 1, limit: 10, total: 1, pages: 1 });
      assert.equal(statusCode, 200);
      assert.equal(body.success, true);
      assert.deepEqual(body.pagination, { page: 1, limit: 10, total: 1, pages: 1 });
    });
  });
});
