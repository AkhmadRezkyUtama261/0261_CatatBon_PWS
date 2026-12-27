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
  let adminUserId = null;
  let testUserId = null;

  try {
    // 1. Health & Swagger
    const health = await reqJson('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.data.database, 'connected');

    const swaggerJson = await reqJson('/api-docs.json');
    assert.equal(swaggerJson.status, 200);
    assert.equal(swaggerJson.data.openapi, '3.0.3');
    assert.ok(swaggerJson.data.paths['/api/admin/users/{id}'].put);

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

    // 4. Admin login + self-protection checks + verify user
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@catatbon.com';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';
    const adminLogin = await reqJson('/api/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: adminPassword },
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.data.access_token;
    adminUserId = adminLogin.data.data.user.id;

    const selfFreeze = await reqJson(`/api/admin/users/${adminUserId}/freeze`, {
      method: 'PATCH',
      token: adminToken,
    });
    assert.equal(selfFreeze.status, 400);

    const selfDelete = await reqJson(`/api/admin/users/${adminUserId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(selfDelete.status, 400);

    const verifyRes = await reqJson(`/api/admin/users/${testUserId}/verify`, {
      method: 'PATCH',
      token: adminToken,
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.data.status, 'ACTIVE');

    // 5. Verified user login + GET /api/auth/me + refresh token
    const userLogin = await reqJson('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'password123' },
    });
    assert.equal(userLogin.status, 200);
    let userToken = userLogin.data.data.access_token;
    const refreshToken = userLogin.data.data.refresh_token;

    const meRes = await reqJson('/api/auth/me', { token: userToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.data.user.email, email);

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

    const updatedContact = await reqJson(`/api/contacts/${contactId}`, {
      method: 'PUT',
      token: userToken,
      body: { name: 'Budi Santoso Uji', address: 'Jl. Merdeka No. 10', phone_number: '081234567890' },
    });
    assert.equal(updatedContact.status, 200);
    assert.equal(updatedContact.data.data.name, 'Budi Santoso Uji');

    const searchContacts = await reqJson('/api/contacts?search=budi', { token: userToken });
    assert.equal(searchContacts.status, 200);
    assert.equal(searchContacts.data.data.length, 1);

    // 7. Debts CRUDS + overdue detection + edit
    const createdDebt = await reqJson('/api/debts', {
      method: 'POST',
      token: userToken,
      body: { contact_id: contactId, initial_amount: 500000, due_date: '2025-01-01' },
    });
    assert.equal(createdDebt.status, 201);
    assert.equal(createdDebt.data.data.is_overdue, true);
    const debtId = createdDebt.data.data.id;

    const debtFilter = await reqJson('/api/debts?search=budi&status=BELUM_LUNAS&overdue=true', {
      token: userToken,
    });
    assert.equal(debtFilter.status, 200);
    assert.equal(debtFilter.data.data.length, 1);

    const debtDetail = await reqJson(`/api/debts/${debtId}`, { token: userToken });
    assert.equal(debtDetail.status, 200);
    assert.equal(debtDetail.data.data.initial_amount, 500000);

    const debtUpdated = await reqJson(`/api/debts/${debtId}`, {
      method: 'PUT',
      token: userToken,
      body: { initial_amount: 550000, due_date: '2025-02-01' },
    });
    assert.equal(debtUpdated.status, 200);
    assert.equal(debtUpdated.data.data.remaining_amount, 550000);

    const deleteBlocked = await reqJson(`/api/contacts/${contactId}`, {
      method: 'DELETE',
      token: userToken,
    });
    assert.equal(deleteBlocked.status, 409);

    // 8. Payments CRUDS + numeric search + edit + auto LUNAS + recalculate
    const pay1 = await reqJson('/api/payments', {
      method: 'POST',
      token: userToken,
      body: { debt_id: debtId, amount_paid: 200000, payment_date: '2026-12-27', notes: 'Cicilan 1' },
    });
    assert.equal(pay1.status, 201);
    assert.equal(pay1.data.data.debt.remaining_amount, 350000);
    assert.equal(pay1.data.data.debt.status, 'BELUM_LUNAS');
    const payment1Id = pay1.data.data.payment.id;

    const pay1Updated = await reqJson(`/api/payments/${payment1Id}`, {
      method: 'PUT',
      token: userToken,
      body: { amount_paid: 250000, notes: 'Cicilan 1 revisi' },
    });
    assert.equal(pay1Updated.status, 200);
    assert.equal(pay1Updated.data.data.debt.remaining_amount, 300000);

    const paySearchAmount = await reqJson(`/api/payments?debt_id=${debtId}&search=250000`, {
      token: userToken,
    });
    assert.equal(paySearchAmount.status, 200);
    assert.equal(paySearchAmount.data.data.length, 1);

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
    assert.equal(payDetail.data.data.amount_paid, 250000);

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

    // 10. Admin update, freeze, activate, and logout
    const adminUpdate = await reqJson(`/api/admin/users/${testUserId}`, {
      method: 'PUT',
      token: adminToken,
      body: { name: 'Tester E2E Updated' },
    });
    assert.equal(adminUpdate.status, 200);
    assert.equal(adminUpdate.data.data.name, 'Tester E2E Updated');

    const freezeRes = await reqJson(`/api/admin/users/${testUserId}/freeze`, {
      method: 'PATCH',
      token: adminToken,
    });
    assert.equal(freezeRes.status, 200);

    const blockedAfterFreeze = await reqJson('/api/contacts', { token: userToken });
    assert.equal(blockedAfterFreeze.status, 403);

    const activateRes = await reqJson(`/api/admin/users/${testUserId}/activate`, {
      method: 'PATCH',
      token: adminToken,
    });
    assert.equal(activateRes.status, 200);
    assert.equal(activateRes.data.data.status, 'ACTIVE');

    const logoutRes = await reqJson('/api/auth/logout', { method: 'POST', token: userToken });
    assert.equal(logoutRes.status, 200);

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
