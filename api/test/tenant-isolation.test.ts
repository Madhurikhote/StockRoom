import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_BASE_URL ?? 'http://localhost:5000';

type LoginResponse = {
  token?: string;
  accessToken?: string;
  user?: { id?: string | number; companyId?: string | number; email?: string };
};

async function login(email: string, password: string): Promise<{ token: string; user: LoginResponse['user'] }> {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  assert.equal(res.status, 200, `Expected 200 logging in as ${email}, got ${res.status}`);
  const data = (await res.json()) as LoginResponse;
  const token = data.token ?? data.accessToken ?? '';
  return { token, user: data.user };
}

async function createStockItem(
  token: string,
  companyId: string,
  sku: string,
  name: string,
  quantity = 1,
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-company-id': companyId,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}/api/data`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ companyId, sku, name, quantity, location: 'MAIN' }),
  });

  assert.ok(
    res.status === 200 || res.status === 201,
    `Expected 200/201 creating ${sku} for ${companyId}, got ${res.status}`,
  );
  return res.json();
}

test('Company A user cannot see Company B stock item', async () => {
  const companyAId = process.env.COMPANY_A_ID ?? 'company-a';
  const companyBId = process.env.COMPANY_B_ID ?? 'company-b';

  const userA = await login(
    process.env.COMPANY_A_EMAIL ?? 'user-a@company-a.test',
    process.env.COMPANY_A_PASSWORD ?? 'Password123!',
  );
  const userB = await login(
    process.env.COMPANY_B_EMAIL ?? 'user-b@company-b.test',
    process.env.COMPANY_B_PASSWORD ?? 'Password123!',
  );

  const itemASku = `SKU-A-${Date.now()}`;
  const itemBSku = `SKU-B-${Date.now()}`;

  await createStockItem(userA.token, companyAId, itemASku, 'Company A Lehenga', 1);
  await createStockItem(userB.token, companyBId, itemBSku, 'Company B Lehenga', 1);

  const headersA: Record<string, string> = {
    'x-company-id': companyAId,
  };
  if (userA.token) headersA.Authorization = `Bearer ${userA.token}`;

  const res = await fetch(`${BASE_URL}/api/data?companyId=${encodeURIComponent(companyBId)}`, {
    headers: headersA,
  });

  if (res.status === 401 || res.status === 403 || res.status === 404) {
    assert.ok(true);
    return;
  }

  assert.equal(res.status, 200, `Unexpected status ${res.status} reading stock as Company A`);
  const payload = (await res.json()) as {
    stockItems?: Array<{ sku?: string; companyId?: string; company_id?: string }>;
    items?: Array<{ sku?: string; companyId?: string; company_id?: string }>;
  };

  const rows = payload.stockItems ?? payload.items ?? [];
  const leakedItemB = rows.some(
    (row) => row.sku === itemBSku || row.companyId === companyBId || row.company_id === companyBId,
  );
  assert.equal(leakedItemB, false, `Company A response leaked Company B item ${itemBSku}`);
});
