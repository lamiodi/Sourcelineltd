process.env.NODE_ENV = 'test';

const assert = require('assert');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('./index');
const emailRoutes = require('./routes/email');
const { getJwtSecret } = require('./middleware/authMiddleware');

async function runTests() {
  console.log('Running Admin Email API tests...');

  // 1. Unauthenticated requests must return 401
  const unauthCfg = await request(app).get('/api/email/config');
  assert.strictEqual(unauthCfg.status, 401);

  const unauthHist = await request(app).get('/api/email/history');
  assert.strictEqual(unauthHist.status, 401);

  const unauthSend = await request(app)
    .post('/api/email/send')
    .send({ to: 'client@example.com', subject: 'Hi', message: 'Test' });
  assert.strictEqual(unauthSend.status, 401);

  const token = jwt.sign({ id: 1, username: 'admin', role: 'admin' }, getJwtSecret(), {
    expiresIn: '1h'
  });

  // 2. Config returns expected senderEmail
  const cfgRes = await request(app)
    .get('/api/email/config')
    .set('Authorization', `Bearer ${token}`);
  assert.strictEqual(cfgRes.status, 200);
  assert.strictEqual(cfgRes.body.senderEmail, 'fajimi.adebayo@sourcelinelimited.com');

  // 3. Validation checks
  const badEmailRes = await request(app)
    .post('/api/email/send')
    .set('Authorization', `Bearer ${token}`)
    .send({ to: 'not-an-email', subject: 'Test', message: 'Body' });
  assert.strictEqual(badEmailRes.status, 400);
  assert.ok(badEmailRes.body.invalidEmails.includes('not-an-email'));

  const missingSubjRes = await request(app)
    .post('/api/email/send')
    .set('Authorization', `Bearer ${token}`)
    .send({ to: 'client@example.com', subject: '   ', message: 'Body' });
  assert.strictEqual(missingSubjRes.status, 400);

  const missingBodyRes = await request(app)
    .post('/api/email/send')
    .set('Authorization', `Bearer ${token}`)
    .send({ to: 'client@example.com', subject: 'Valid Subject', message: '' });
  assert.strictEqual(missingBodyRes.status, 400);

  const tooMany = Array.from({ length: 51 }, (_, i) => `user${i}@example.com`);
  const tooManyRes = await request(app)
    .post('/api/email/send')
    .set('Authorization', `Bearer ${token}`)
    .send({ to: tooMany, subject: 'Valid Subject', message: 'Hello' });
  assert.strictEqual(tooManyRes.status, 400);

  // 4. Mock Resend success: verifies sender, replyTo, XSS escaping, and history tracking
  const capturedPayloads = [];
  emailRoutes.setResendClient({
    emails: {
      send: async (payload) => {
        capturedPayloads.push(payload);
        return { data: { id: 're_mock_12345' }, error: null };
      }
    }
  });

  const sendRes = await request(app)
    .post('/api/email/send')
    .set('Authorization', `Bearer ${token}`)
    .send({
      to: 'Client@Example.com, partner@example.com',
      cc: 'cc@example.com',
      recipientName: 'Chief Adewale',
      subject: 'Survey Quotation\r\nInjected',
      message: 'Hello <script>alert(1)</script>\nLine 2',
      branded: true
    });

  assert.strictEqual(sendRes.status, 200);
  assert.strictEqual(sendRes.body.success, true);
  assert.strictEqual(sendRes.body.data.id, 're_mock_12345');
  assert.strictEqual(sendRes.body.data.from, 'fajimi.adebayo@sourcelinelimited.com');

  assert.strictEqual(capturedPayloads.length, 1);
  const sentPayload = capturedPayloads[0];
  assert.ok(sentPayload.from.includes('fajimi.adebayo@sourcelinelimited.com'));
  assert.strictEqual(sentPayload.replyTo, 'fajimi.adebayo@sourcelinelimited.com');
  assert.deepStrictEqual(sentPayload.to, ['client@example.com', 'partner@example.com']);
  assert.deepStrictEqual(sentPayload.cc, ['cc@example.com']);
  assert.strictEqual(sentPayload.subject, 'Survey Quotation Injected');
  assert.ok(!sentPayload.html.includes('<script>'), 'HTML must escape <script> tags');
  assert.ok(sentPayload.html.includes('&lt;script&gt;'));

  const histRes = await request(app)
    .get('/api/email/history')
    .set('Authorization', `Bearer ${token}`);
  assert.strictEqual(histRes.status, 200);
  assert.strictEqual(histRes.body.length, 1);
  assert.strictEqual(histRes.body[0].id, 're_mock_12345');

  // 5. Mock Resend error object ({ data: null, error }) returns 502
  emailRoutes.setResendClient({
    emails: {
      send: async () => ({
        data: null,
        error: { message: 'Domain not verified' }
      })
    }
  });

  const failRes = await request(app)
    .post('/api/email/send')
    .set('Authorization', `Bearer ${token}`)
    .send({
      to: 'client@example.com',
      subject: 'Retry',
      message: 'Body'
    });
  assert.strictEqual(failRes.status, 502);
  assert.strictEqual(failRes.body.message, 'Domain not verified');

  emailRoutes.setResendClient(undefined);
  console.log('All Admin Email API tests passed!');
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Admin Email API test failed:', err);
    process.exit(1);
  });
