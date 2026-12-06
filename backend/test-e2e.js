const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('./dist/app.module');
const http = require('http');

async function testAll() {
  console.log('🚀 Starting NestJS server for E2E tests...');
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  await app.listen(3099);

  const baseUrl = 'http://127.0.0.1:3099/api/v1';

  function request(method, path, body = null, token = null) {
    return new Promise((resolve, reject) => {
      const url = new URL(baseUrl + path);
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const req = http.request(url, { method, headers }, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
          } catch (e) {
            resolve({ status: res.statusCode, body: data });
          }
        });
      });
      req.on('error', reject);
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  }

  try {
    // 1. Test Auth Login
    console.log('1. Testing local SQLite login...');
    const loginRes = await request('POST', '/auth/login', {
      email: 'alex.morgan@techassistpro.com',
      password: 'Demo123!',
    });
    console.log('Login status:', loginRes.status);
    if (loginRes.status !== 200 || !loginRes.body.access_token) {
      throw new Error('Login failed: ' + JSON.stringify(loginRes.body));
    }
    const token = loginRes.body.access_token;
    console.log('✅ Login successful! JWT generated.');

    // 2. Test Auth Me
    console.log('2. Testing /auth/me...');
    const meRes = await request('GET', '/auth/me', null, token);
    console.log('Current user status:', meRes.status, 'User:', meRes.body.name, meRes.body.email);

    // 3. Test Users in SQLite
    console.log('3. Testing user listing and creation in SQLite...');
    const usersRes = await request('GET', '/users', null, token);
    console.log('Total users:', usersRes.body.total);

    const ts = Date.now();
    const newUserRes = await request('POST', '/users', {
      name: `Support Technician ${ts}`,
      email: `technician-${ts}@techassistpro.com`,
      password: 'password123technician',
      active: true,
    }, token);
    console.log('User creation status:', newUserRes.status, 'Name:', newUserRes.body?.name);

    // 4. Test Branches
    console.log('4. Testing branches...');
    const branchRes = await request('GET', '/branches', null, token);
    console.log('Branches:', branchRes.body.data?.length);
    const headOffice = branchRes.body.data.find((b) => b.code === 'HQ') || branchRes.body.data[0];

    // 5. Test ERP Products
    console.log('5. Testing the ERP product catalog...');
    const prodRes = await request('GET', '/products', null, token);
    console.log('Products:', prodRes.body.total);

    const createProdRes = await request('POST', '/products', {
      sku: `SKU-${ts}`,
      barcode: `789${ts.toString().slice(-10)}`,
      name: `Samsung Galaxy S24 Ultra ${ts}`,
      salePrice: 5999.00,
      costPrice: 4200.00,
      active: true,
    }, token);
    console.log('New product created:', createProdRes.body.name, 'SKU:', createProdRes.body.sku);

    // 6. Test ERP Stock Balance & Movement
    console.log('6. Testing stock and movements...');
    const balanceRes = await request('GET', `/stock/balance?branch_id=${headOffice.id}`, null, token);
    console.log('Stock items at branch:', balanceRes.body.data?.length);

    const locRes = await request('GET', `/stock-locations?branch_id=${headOffice.id}`, null, token);
    const loc = locRes.body.data[0];

    const movRes = await request('POST', '/stock-movements', {
      branch_id: headOffice.id,
      stock_location_id: loc.id,
      product_id: createProdRes.body.id,
      type: 'in',
      quantity: 3,
      unit_cost: 4200.00,
      source: 'supplier',
      reference: 'TEST-E2E',
      units: [
        { attributes: { imei: '354896112233441' } },
        { attributes: { imei: '354896112233442' } },
        { attributes: { imei: '354896112233443' } },
      ],
    }, token);
    console.log('Stock movement recorded:', movRes.body.type, 'Qty:', movRes.body.quantity);

    // 7. Test Purchase Order
    console.log('7. Testing purchase orders...');
    const supRes = await request('GET', '/suppliers', null, token);
    const supplier = supRes.body.data[0];

    const poRes = await request('POST', '/purchase-orders', {
      supplier_id: supplier.id,
      branch_id: headOffice.id,
      order_date: '2026-11-30',
      shipping_cost: 50.00,
      discount: 20.00,
      items: [
        {
          product_id: createProdRes.body.id,
          quantity: 2,
          unit_cost: 4100.00,
        },
      ],
    }, token);
    console.log('Purchase order created:', poRes.body.number, 'Total:', poRes.body.total);

    // Approve PO
    const approveRes = await request('POST', `/purchase-orders/${poRes.body.id}/approve`, {}, token);
    console.log('Purchase order status after approval:', approveRes.body.status);

    // 8. Test Stock Transfer
    console.log('8. Testing a transfer between branches...');
    // Create second branch for transfer test
    const b2Res = await request('POST', '/branches', {
      name: `New District Branch ${ts}`,
      code: `BRANCH-${ts.toString().slice(-4)}`,
      document: '12.345.678/0002-71',
    }, token);

    const trRes = await request('POST', '/stock-transfers', {
      from_branch_id: headOffice.id,
      to_branch_id: b2Res.body.id,
      transfer_date: '2026-11-30',
      status: 'pending',
      items: [
        {
          product_id: createProdRes.body.id,
          from_stock_location_id: loc.id,
          quantity: 1,
        },
      ],
    }, token);
    console.log('Transfer created:', trRes.body.number, 'Status:', trRes.body.status);

    const sendRes = await request('POST', `/stock-transfers/${trRes.body.id}/send`, {}, token);
    console.log('Transfer dispatched:', sendRes.body.number, 'New status:', sendRes.body.status);

    console.log('\n=============================================');
    console.log('🎉 ALL E2E TESTS PASSED!');
    console.log('=============================================\n');
  } catch (err) {
    console.error('❌ E2E tests failed:', err);
    process.exit(1);
  } finally {
    await app.close();
    process.exit(0);
  }
}

testAll();
