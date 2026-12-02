process.env.NODE_ENV = 'test';

const assert = require('assert');
const request = require('supertest');
const app = require('./index');

async function runTests() {
  console.log('Running Field Transfer API security & lifecycle tests...');

  // 1. Upload creates transfer with 6-digit PIN and deleteToken
  const uploadRes = await request(app)
    .post('/api/field-transfer/upload')
    .send({
      filename: 'test_pillars.csv',
      content: 'P1,547651.161,762636.060,65.000,BM\nP2,547700.000,762700.000,66.000,BM',
      pointCount: 2,
      jobName: 'Mowe Test',
      ttlMinutes: 60
    });

  assert.strictEqual(uploadRes.status, 201, `Expected 201, got ${uploadRes.status}`);
  assert.strictEqual(uploadRes.body.success, true);
  assert.match(uploadRes.body.code, /^\d{6}$/, 'PIN must be 6 digits');
  assert.ok(uploadRes.body.deleteToken && uploadRes.body.deleteToken.length >= 16, 'deleteToken must be returned on upload');

  const { code, deleteToken } = uploadRes.body;

  // 2. GET /:code returns content and does NOT leak deleteToken
  const getRes = await request(app).get(`/api/field-transfer/${code}`);
  assert.strictEqual(getRes.status, 200);
  assert.strictEqual(getRes.body.code, code);
  assert.strictEqual(getRes.body.deleteToken, undefined, 'GET must never expose deleteToken');
  assert.ok(getRes.body.content.includes('P1,547651.161'));

  // 3. DELETE /:code without token returns 403
  const delNoToken = await request(app).delete(`/api/field-transfer/${code}`);
  assert.strictEqual(delNoToken.status, 403, 'DELETE without token must be rejected with 403');

  // 4. DELETE /:code with wrong token returns 403
  const delBadToken = await request(app)
    .delete(`/api/field-transfer/${code}`)
    .set('x-delete-token', 'wrong-token-value');
  assert.strictEqual(delBadToken.status, 403, 'DELETE with wrong token must be rejected with 403');

  // 5. DELETE /:code with valid deleteToken succeeds (200)
  const delValid = await request(app)
    .delete(`/api/field-transfer/${code}`)
    .set('x-delete-token', deleteToken);
  assert.strictEqual(delValid.status, 200);
  assert.strictEqual(delValid.body.success, true);

  // 6. GET after delete returns 404
  const getAfterDel = await request(app).get(`/api/field-transfer/${code}`);
  assert.strictEqual(getAfterDel.status, 404);

  console.log('All Field Transfer API tests passed!');
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Field Transfer API test failed:', err);
    process.exit(1);
  });
