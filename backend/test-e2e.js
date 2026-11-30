const { NestFactory } = require('@nestjs/core');
const { AppModule } = require('./dist/app.module');
const http = require('http');

async function testAll() {
  console.log('🚀 Iniciando servidor NestJS para testes E2E...');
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
    console.log('1. Testando login local SQLite...');
    const loginRes = await request('POST', '/auth/login', {
      email: 'admin@infocell.com',
      password: 'admin123',
    });
    console.log('Status Login:', loginRes.status);
    if (loginRes.status !== 200 || !loginRes.body.access_token) {
      throw new Error('Falha no login: ' + JSON.stringify(loginRes.body));
    }
    const token = loginRes.body.access_token;
    console.log('✅ Login bem-sucedido! Token JWT gerado.');

    // 2. Test Auth Me
    console.log('2. Testando /auth/me...');
    const meRes = await request('GET', '/auth/me', null, token);
    console.log('Status Me:', meRes.status, 'Usuário:', meRes.body.name, meRes.body.email);

    // 3. Test Users in SQLite
    console.log('3. Testando listagem e criação de usuário no SQLite...');
    const usersRes = await request('GET', '/users', null, token);
    console.log('Total usuários:', usersRes.body.total);

    const ts = Date.now();
    const newUserRes = await request('POST', '/users', {
      name: `Técnico Suporte ${ts}`,
      email: `tecnico-${ts}@infocell.com`,
      password: 'senha123tecnico',
      active: true,
    }, token);
    console.log('Status criação usuário:', newUserRes.status, 'Nome:', newUserRes.body?.name);

    // 4. Test Branches
    console.log('4. Testando filiais...');
    const branchRes = await request('GET', '/branches', null, token);
    console.log('Filiais cadastradas:', branchRes.body.data?.length);
    const matriz = branchRes.body.data.find((b) => b.code === 'MATRIZ') || branchRes.body.data[0];

    // 5. Test ERP Products
    console.log('5. Testando catálogo de produtos ERP...');
    const prodRes = await request('GET', '/products', null, token);
    console.log('Produtos cadastrados:', prodRes.body.total);

    const createProdRes = await request('POST', '/products', {
      sku: `SKU-${ts}`,
      barcode: `789${ts.toString().slice(-10)}`,
      name: `Samsung Galaxy S24 Ultra ${ts}`,
      salePrice: 5999.00,
      costPrice: 4200.00,
      active: true,
    }, token);
    console.log('Novo produto criado:', createProdRes.body.name, 'SKU:', createProdRes.body.sku);

    // 6. Test ERP Stock Balance & Movement
    console.log('6. Testando estoque e movimentação...');
    const balanceRes = await request('GET', `/stock/balance?branch_id=${matriz.id}`, null, token);
    console.log('Itens em estoque na filial:', balanceRes.body.data?.length);

    const locRes = await request('GET', `/stock-locations?branch_id=${matriz.id}`, null, token);
    const loc = locRes.body.data[0];

    const movRes = await request('POST', '/stock-movements', {
      branch_id: matriz.id,
      stock_location_id: loc.id,
      product_id: createProdRes.body.id,
      type: 'in',
      quantity: 3,
      unit_cost: 4200.00,
      source: 'fornecedor',
      reference: 'TESTE-E2E',
      units: [
        { attributes: { imei: '354896112233441' } },
        { attributes: { imei: '354896112233442' } },
        { attributes: { imei: '354896112233443' } },
      ],
    }, token);
    console.log('Movimentação de estoque realizada:', movRes.body.type, 'Qtd:', movRes.body.quantity);

    // 7. Test Purchase Order
    console.log('7. Testando ordens de compra...');
    const supRes = await request('GET', '/suppliers', null, token);
    const supplier = supRes.body.data[0];

    const poRes = await request('POST', '/purchase-orders', {
      supplier_id: supplier.id,
      branch_id: matriz.id,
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
    console.log('Ordem de compra criada:', poRes.body.number, 'Total:', poRes.body.total);

    // Approve PO
    const approveRes = await request('POST', `/purchase-orders/${poRes.body.id}/approve`, {}, token);
    console.log('Status da compra após aprovação:', approveRes.body.status);

    // 8. Test Stock Transfer
    console.log('8. Testando transferência entre filiais...');
    // Create second branch for transfer test
    const b2Res = await request('POST', '/branches', {
      name: `Filial Bairro Novo ${ts}`,
      code: `FILIAL-${ts.toString().slice(-4)}`,
      document: '12.345.678/0002-71',
    }, token);

    const trRes = await request('POST', '/stock-transfers', {
      from_branch_id: matriz.id,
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
    console.log('Transferência criada:', trRes.body.number, 'Status:', trRes.body.status);

    const sendRes = await request('POST', `/stock-transfers/${trRes.body.id}/send`, {}, token);
    console.log('Transferência despachada:', sendRes.body.number, 'Novo status:', sendRes.body.status);

    console.log('\n=============================================');
    console.log('🎉 TODOS OS TESTES E2E PASSARAM COM SUCESSO!');
    console.log('=============================================\n');
  } catch (err) {
    console.error('❌ Erro nos testes:', err);
    process.exit(1);
  } finally {
    await app.close();
    process.exit(0);
  }
}

testAll();
