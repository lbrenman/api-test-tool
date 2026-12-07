'use strict';
// Retail MCP server (/mcp/retail): server info, the six tools over the lab's products and canned orders,
// resources, templates and prompts, both protocol eras, open access whatever AUTH_MODE is (MCP_RETAIL_AUTH),
// the switch, and that /mcp itself is untouched.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { listen } = require('./helpers');
const { apiKind } = require('../src/middleware/inspector');

let t;
before(async () => { t = await listen({ SEED_SAMPLE_FILES: 'false' }); });
after(async () => { await t.stop(); });

const api = () => request(t.app);
const M = 'io.modelcontextprotocol/';
const V = '2026-07-28';
const META = { [`${M}protocolVersion`]: V, [`${M}clientCapabilities`]: {} };
let nextId = 1;

function modern(method, params = {}, path = '/mcp/retail') {
  const name = params.name ?? params.uri;
  let r = api().post(path).set('Content-Type', 'application/json').set('Accept', 'application/json, text/event-stream')
    .set('MCP-Protocol-Version', V).set('Mcp-Method', method);
  if (name !== undefined) r = r.set('Mcp-Name', name);
  return r.send({ jsonrpc: '2.0', id: nextId++, method, params: { ...params, _meta: META } });
}
const call = async (name, args) => (await modern('tools/call', { name, arguments: args }).expect(200)).body.result;

test('legacy initialize names mcp-retail-server 0.1.0 and lists the six tools', async () => {
  const init = await api().post('/mcp/retail').set('Accept', 'application/json, text/event-stream')
    .send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'gw', version: '1' } } }).expect(200);
  assert.deepEqual([init.body.result.serverInfo.name, init.body.result.serverInfo.version], ['mcp-retail-server', '0.1.0']);
  assert.equal(init.body.result.protocolVersion, '2025-06-18');
  const sid = init.get('Mcp-Session-Id');
  assert.ok(sid);
  const list = await api().post('/mcp/retail').set('Mcp-Session-Id', sid).set('MCP-Protocol-Version', '2025-06-18').set('Accept', 'application/json, text/event-stream')
    .send({ jsonrpc: '2.0', id: 2, method: 'tools/list' }).expect(200);
  const tools = list.body.result.tools;
  assert.deepEqual(tools.map((x) => x.name).sort(), ['cancel_my_order', 'check_product_availability', 'contact_support', 'return_policy', 'shipping_policy', 'track_order']);
  assert.equal(tools.find((x) => x.name === 'cancel_my_order').title, 'Cancel my order');
  assert.match(tools.find((x) => x.name === 'cancel_my_order').description, /^Cancel an existing order before it ships/);
  assert.ok(tools.every((x) => !('write' in x) && x.inputSchema && x.annotations));
  // The session belongs to /mcp/retail, not /mcp.
  await api().post('/mcp').set('Mcp-Session-Id', sid).set('MCP-Protocol-Version', '2025-06-18').send({ jsonrpc: '2.0', id: 3, method: 'tools/list' }).expect(404);
});

test('2026-07-28 requests work and carry the retail serverInfo', async () => {
  const r = await modern('server/discover').expect(200);
  assert.equal(r.body.result._meta[`${M}serverInfo`].name, 'mcp-retail-server');
  assert.match(r.body.result.instructions, /ORD-10001/);
  assert.equal(r.body.result.capabilities.resources.subscribe, false);
  const main = await modern('server/discover', {}, '/mcp').expect(200);
  assert.equal(main.body.result._meta[`${M}serverInfo`].name, 'api-test-tool-mcp');
});

test('check_product_availability reads the lab products', async () => {
  const p = await t.ctx.resources.get('products', 1);
  const byId = await call('check_product_availability', { productId: 1 });
  assert.equal(byId.isError, undefined);
  assert.equal(byId.structuredContent.name, p.name);
  assert.equal(byId.structuredContent.stockQty, p.stockQty);
  const bySku = await call('check_product_availability', { sku: p.sku.toLowerCase(), quantity: 100000 });
  assert.equal(bySku.isError, true); // quantity above the schema maximum
  const many = await call('check_product_availability', { sku: p.sku, quantity: (p.stockQty || 0) + 1 });
  assert.equal(many.structuredContent.available, false);
  const none = await call('check_product_availability', { productId: 999999 });
  assert.equal(none.isError, true);
  const nothing = await call('check_product_availability', {});
  assert.equal(nothing.isError, true);
  const q = await call('check_product_availability', { query: p.name.split(' ')[0] });
  assert.ok(q.structuredContent.productId || q.structuredContent.products.length);
});

test('orders are canned: same answer every time, nothing changes', async () => {
  const a = await call('track_order', { orderId: 'ORD-10003' });
  const b = await call('track_order', { orderId: 'ord10003' });
  assert.deepEqual(a.structuredContent, b.structuredContent);
  assert.equal(a.structuredContent.status, 'shipped');
  assert.ok(a.structuredContent.trackingNumber);
  assert.ok(a.structuredContent.events.length >= 4);
  assert.ok(a.structuredContent.items.every((i) => i.productId && i.name));

  const c1 = await call('cancel_my_order', { orderId: 'ORD-10001', reason: 'changed my mind' });
  assert.equal(c1.structuredContent.cancelled, true);
  assert.equal((await call('cancel_my_order', { orderId: 'ORD-10001' })).structuredContent.cancelled, true); // still cancellable
  assert.equal((await call('track_order', { orderId: 'ORD-10001' })).structuredContent.status, 'processing');
  const shipped = await call('cancel_my_order', { orderId: 'ORD-10003' });
  assert.equal(shipped.structuredContent.cancelled, false);
  assert.match(shipped.structuredContent.message, /return/);
  const bad = await call('track_order', { orderId: '12' });
  assert.equal(bad.isError, true);
  assert.match(bad.content[0].text, /orderId/);
});

test('policies and support', async () => {
  const s = await call('shipping_policy', { destination: 'international' });
  assert.ok(s.structuredContent.international.length && !s.structuredContent.domestic);
  assert.ok((await call('shipping_policy', {})).structuredContent.domestic.length);
  const r = await call('return_policy', { productId: 1 });
  assert.equal(r.structuredContent.windowDays, 30);
  assert.equal(typeof r.structuredContent.product.returnable, 'boolean');
  const t1 = await call('contact_support', { topic: 'order', message: 'Where is my parcel?', orderId: 'ORD-10004' });
  const t2 = await call('contact_support', { topic: 'order', message: 'Where is my parcel?', orderId: 'ORD-10004' });
  assert.match(t1.structuredContent.ticketId, /^CS-\d{6}$/);
  assert.equal(t1.structuredContent.ticketId, t2.structuredContent.ticketId);
  assert.equal((await call('contact_support', { topic: 'nope', message: 'x' })).isError, true);
  await modern('tools/call', { name: 'search_products', arguments: {} }).expect(200).then((x) => assert.equal(x.body.error.code, -32602));
});

test('resources, templates, prompts and completions', async () => {
  const res = (await modern('resources/list').expect(200)).body.result.resources;
  assert.ok(res.some((x) => x.uri === 'retail://policies/returns'));
  const doc = (await modern('resources/read', { uri: 'retail://policies/shipping' }).expect(200)).body.result.contents[0];
  assert.match(doc.text, /# Shipping policy/);
  const tpl = (await modern('resources/templates/list').expect(200)).body.result.resourceTemplates;
  assert.deepEqual(tpl.map((x) => x.uriTemplate), ['retail://orders/{orderId}', 'retail://products/{productId}/availability']);
  const order = JSON.parse((await modern('resources/read', { uri: 'retail://orders/ORD-10005' }).expect(200)).body.result.contents[0].text);
  assert.equal(order.status, 'delivered');
  const missing = await modern('resources/read', { uri: 'retail://products/999999/availability' }).expect(200);
  assert.equal(missing.body.error.code, -32602);
  const prompts = (await modern('prompts/list').expect(200)).body.result.prompts;
  assert.deepEqual(prompts.map((p) => p.name), ['order_status_update', 'help_with_return', 'product_recommendation']);
  const got = (await modern('prompts/get', { name: 'help_with_return', arguments: { orderId: 'ORD-10005', reason: 'too small' } }).expect(200)).body.result;
  assert.equal(got.messages.length, 3);
  assert.match(got.messages[0].content.text, /too small/);
  const comp = (await modern('completion/complete', { ref: { type: 'ref/prompt', name: 'order_status_update' }, argument: { name: 'orderId', value: 'ORD-1000' } }).expect(200)).body.result;
  assert.equal(comp.completion.values.length, 6);
});

test('open whatever AUTH_MODE is; MCP_RETAIL_AUTH=lab applies it; /mcp stays protected', async () => {
  await t.ctx.settings.setMany({ authMode: 'apikey', apiKeyIn: 'header', apiKeyName: 'X-API-Key', apiKey: 'k1' });
  try {
    await modern('tools/list').expect(200);
    await modern('tools/list', {}, '/mcp').expect(401);
    await t.ctx.settings.set('mcpRetailAuth', 'lab');
    await modern('tools/list').expect(401);
    await modern('tools/list').set('X-API-Key', 'k1').expect(200);
  } finally {
    for (const key of ['authMode', 'apiKeyIn', 'apiKeyName', 'apiKey', 'mcpRetailAuth']) await t.ctx.settings.reset({ key });
  }
});

test('MCP_RETAIL_ENABLED switches it off without touching /mcp; inspector sees it as mcp', async () => {
  await t.ctx.settings.set('mcpRetailEnabled', false);
  try {
    await modern('tools/list').expect(404);
    await modern('tools/list', {}, '/mcp').expect(200);
  } finally { await t.ctx.settings.reset({ key: 'mcpRetailEnabled' }); }
  await modern('tools/list').expect(200);
  await api().put('/mcp/retail').expect(405);
  const nf = await api().post('/mcp/retail/nope').send({}).expect(404);
  assert.match(nf.body.error.message, /\/mcp\/retail/);
  assert.equal(apiKind('/mcp/retail'), 'mcp');
});
