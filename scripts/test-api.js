const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const { sequelize } = require('../src/models');

const run = async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const reqJson = async (path, { method = 'GET', token = null, body = null } = {}) => {
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== null) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (_e) {
      json = text;
    }
    return { status: res.status, data: json };
  };

  let adminToken = null;
  let testUserId = null;

  try {
    // 1. Health & Swagger
    const health = await reqJson('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.data.database, 'connected');

    const swaggerJson = await reqJson('/api-docs.json');
    assert.equal(swaggerJson.status, 200);
    assert.equal(swaggerJson.data.openapi, '3.0.3');

    const swaggerHtml = await fetch(`${baseUrl}/api-docs/`);
    assert.equal(swaggerHtml.status, 200);
    const htmlText = await swaggerHtml.text();
    assert.ok(htmlText.includes('swagger-ui'));

    // 2. Register user -> PENDING
    const email = `e2e_${Date.now()}@catatbon.test`;
    const reg = await reqJson('/api/auth/register', {
      method: 'POST',
      body: { name: 'Tester E2E', email, password: 'password123', confirm_password: 'password123' },
    });
    assert.equal(reg.status, 201);
    testUserId = reg.data.data.user.id;
    assert.equal(reg.data.data.user.status, 'PENDING');

    // 3. Unverified login blocked 403
    const loginPending = await reqJson('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'password123' },
    });
    assert.equal(loginPending.status, 403);

    // 4. Admin login + verify user
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@catatbon.com';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';
    const adminLogin = await reqJson('/api/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: adminPassword },
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.data.access_token;

    const verifyRes = await reqJson(`/api/admin/users/${testUserId}/verify`, {
      method: 'PATCH',
      token: adminToken,
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.data.status, 'ACTIVE');

    // 5. Verified user login + refresh token
    const userLogin = await reqJson('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'password123' },
    });
    assert.equal(userLogin.status, 200);
    let userToken = userLogin.data.data.access_token;
    const refreshToken = userLogin.data.data.refresh_token;

    const refreshed = await reqJson('/api/auth/refresh', {
      method: 'POST',
      body: { refresh_token: refreshToken },
    });
    assert.equal(refreshed.status, 200);
    userToken = refreshed.data.data.access_token;

    // 6. Contacts CRUDS
    const createdContact = await reqJson('/api/contacts', {
      method: 'POST',
      token: userToken,
      body: { name: 'Budi Uji', address: 'Jl. Merdeka 1', phone_number: '08123456789' },
    });
    assert.equal(createdContact.status, 201);
    const contactId = createdContact.data.data.id;

    const searchContacts = await reqJson('/api/contacts?search=budi', { token: userToken });
    assert.equal(searchContacts.status, 200);
    assert.equal(searchContacts.data.data.length, 1);

    // 7. Debts CRUDS + overdue detection
    const createdDebt = await reqJson('/api/debts', {
      method: 'POST',
      token: userToken,
      body: { contact_id: contactId, initial_amount: 500000, due_date: '2025-01-01' },
    });
    assert.equal(createdDebt.status, 201);
    assert.equal(createdDebt.data.data.is_overdue, true);
    const debtId = createdDebt.data.data.id;

    // Contact cannot be deleted while debt exists
    const deleteBlocked = await reqJson(`/api/contacts/${contactId}`, {
      method: 'DELETE',
      token: userToken,
    });
    assert.equal(deleteBlocked.status, 409);

    // 8. Payments CRUDS + auto LUNAS + recalculate
    const pay1 = await reqJson('/api/payments', {
      method: 'POST',
      token: userToken,
      body: { debt_id: debtId, amount_paid: 200000, payment_date: '2026-12-27', notes: 'Cicilan 1' },
    });
    assert.equal(pay1.status, 201);
    assert.equal(pay1.data.data.debt.remaining_amount, 300000);
    assert.equal(pay1.data.data.debt.status, 'BELUM_LUNAS');
    const payment1Id = pay1.data.data.payment.id;

    const payExcess = await reqJson('/api/payments', {
      method: 'POST',
      token: userToken,
      body: { debt_id: debtId, amount_paid: 400000, payment_date: '2026-12-27' },
    });
    assert.equal(payExcess.status, 400);

    const pay2 = await reqJson('/api/payments', {
      method: 'POST',
      token: userToken,
      body: { debt_id: debtId, amount_paid: 300000, payment_date: '2026-12-27', notes: 'Pelunasan' },
    });
    assert.equal(pay2.status, 201);
    assert.equal(pay2.data.data.debt.remaining_amount, 0);
    assert.equal(pay2.data.data.debt.status, 'LUNAS');
    const payment2Id = pay2.data.data.payment.id;

    const payDetail = await reqJson(`/api/payments/${payment1Id}`, { token: userToken });
    assert.equal(payDetail.status, 200);
    assert.equal(payDetail.data.data.amount_paid, 200000);

    const delPay2 = await reqJson(`/api/payments/${payment2Id}`, {
      method: 'DELETE',
      token: userToken,
    });
    assert.equal(delPay2.status, 200);
    assert.equal(delPay2.data.data.debt.remaining_amount, 300000);
    assert.equal(delPay2.data.data.debt.status, 'BELUM_LUNAS');

    // 9. Dashboard summary
    const summary = await reqJson('/api/dashboard/summary', { token: userToken });
    assert.equal(summary.status, 200);
    assert.equal(summary.data.data.total_active_debtors, 1);
    assert.equal(summary.data.data.total_remaining_debt, 300000);

    // 10. Freeze & Activate user
    const freezeRes = await reqJson(`/api/admin/users/${testUserId}/freeze`, {
      method: 'PATCH',
      token: adminToken,
    });
    assert.equal(freezeRes.status, 200);

    const blockedAfterFreeze = await reqJson('/api/contacts', { token: userToken });
    assert.equal(blockedAfterFreeze.status, 403);

    console.log('[OK] Semua skenario uji end-to-end CatatBon API LULUS!');
  } finally {
    if (adminToken && testUserId) {
      await reqJson(`/api/admin/users/${testUserId}`, {
        method: 'DELETE',
        token: adminToken,
      });
    }
    await new Promise((resolve) => server.close(resolve));
    await sequelize.close();
  }
};

run().catch((err) => {
  console.error('[FAIL] Uji API gagal:', err);
  process.exit(1);
});