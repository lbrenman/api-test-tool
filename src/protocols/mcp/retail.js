'use strict';
// What the retail MCP server (/mcp/retail, "mcp-retail-server") offers: a small customer-service server for
// demos where a gateway exposes a remote MCP server as a secure proxy. Same interface as catalog.js, so the same
// router (router.js) serves it.
//
// Products are the lab's own (ctx.resources), so check_product_availability matches /v1/products. Orders are
// canned: an order number (ORD-10001 …) always yields the same order, built from the number with a seeded RNG,
// and nothing is ever stored. cancel_my_order and contact_support answer as if they acted, but change nothing,
// so many people can call them on the same orders at once.
const Ajv2020 = require('ajv/dist/2020');
const { McpError } = require('./catalog');

const ajv = new Ajv2020({ allErrors: true, strict: false });

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const ORDER_ID = { type: 'string', pattern: '^[Oo][Rr][Dd]-?\\d{5}$', description: 'Order number, e.g. ORD-10001 (ORD-10001 … ORD-10006 show each status)' };
const SAMPLE_ORDERS = ['ORD-10001', 'ORD-10002', 'ORD-10003', 'ORD-10004', 'ORD-10005', 'ORD-10006'];
const STATUSES = ['processing', 'pending_payment', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
const CANCELLABLE = new Set(['processing', 'pending_payment']);
const CARRIERS = ['UPS', 'FedEx', 'USPS', 'DHL'];
const TOPICS = ['order', 'return', 'shipping', 'product', 'billing', 'other'];

const DEFS = [
  { name: 'cancel_my_order', title: 'Cancel my order', write: true,
    description: 'Cancel an existing order before it ships. Orders that are processing or awaiting payment can be cancelled; shipped orders need a return instead.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { orderId: ORDER_ID, reason: { type: 'string', maxLength: 500, description: 'Why the customer is cancelling (optional)' } }, required: ['orderId'] },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false } },
  { name: 'check_product_availability', title: 'Check product availability',
    description: 'Check if a product is in stock and available for purchase. Look it up by productId, sku or a name search; quantity is how many the customer wants.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {
      productId: { type: 'integer', minimum: 1, description: 'Product id, as in /v1/products' },
      sku: { type: 'string', description: 'Product SKU, e.g. SKU-00001' },
      query: { type: 'string', minLength: 2, description: 'Words from the product name (returns up to 5 matches)' },
      quantity: { type: 'integer', minimum: 1, maximum: 1000, default: 1 } } },
    annotations: RO },
  { name: 'contact_support', title: 'Contact support',
    description: 'Get in touch with our customer support team. Opens a support ticket and returns its number, the expected response time and other ways to reach us.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {
      topic: { type: 'string', enum: TOPICS, default: 'other' },
      message: { type: 'string', minLength: 1, maxLength: 2000, description: 'What the customer needs help with' },
      orderId: ORDER_ID,
      email: { type: 'string', description: 'Where support should reply (optional)' } }, required: ['message'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'return_policy', title: 'Return policy',
    description: 'Get information about our return policy and procedures. With a productId, also says whether that product can be returned.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { productId: { type: 'integer', minimum: 1, description: 'Check one product (optional)' } } },
    annotations: RO },
  { name: 'shipping_policy', title: 'Shipping policy',
    description: 'Learn about shipping options, delivery times and costs, for domestic or international delivery.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { destination: { type: 'string', enum: ['domestic', 'international'], description: 'Leave out for both' } } },
    annotations: RO },
  { name: 'track_order', title: 'Track order',
    description: 'Track the status and delivery of an order: where it is, the carrier and tracking number, and the expected delivery date.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { orderId: ORDER_ID }, required: ['orderId'] },
    annotations: RO },
];
const VALIDATORS = new Map(DEFS.map((d) => [d.name, ajv.compile(d.inputSchema)]));

const RETURNS = {
  windowDays: 30,
  conditions: ['Items must be unused, in their original packaging, with the receipt or order number.', 'Products tagged clearance are final sale.', 'Opened software and personalised items cannot be returned.'],
  howTo: ['Ask for a return with the order number (contact_support, topic "return").', 'Print the prepaid label we email you.', 'Drop the parcel at any carrier location within 14 days.'],
  refunds: 'Refunds go to the original payment method within 5-10 business days of the return arriving. Return shipping is free for defective items, 6.95 otherwise.',
  exchanges: 'Exchanges for a different size or colour ship free once the return is scanned.',
};
const SHIPPING = {
  domestic: [
    { option: 'standard', days: '5-7 business days', cost: 5.99, freeOver: 50 },
    { option: 'express', days: '2-3 business days', cost: 14.99 },
    { option: 'next_day', days: '1 business day (order by 2 pm)', cost: 24.99 },
  ],
  international: [
    { option: 'international_standard', days: '7-14 business days', cost: 19.99, note: 'Duties and taxes are paid on delivery' },
    { option: 'international_express', days: '3-5 business days', cost: 39.99, note: 'Duties and taxes included' },
  ],
  currency: 'USD',
  notes: ['Orders ship from our warehouse within one business day.', 'Tracking numbers are emailed when the order ships.', 'We do not ship to PO boxes with express or next_day.'],
};
const SUPPORT = {
  hours: 'Monday-Friday 8 am-8 pm, Saturday 9 am-5 pm (Eastern)',
  channels: [{ channel: 'chat', responseTime: 'under 5 minutes' }, { channel: 'email', address: 'support@retail.example', responseTime: 'within 24 hours' }, { channel: 'phone', number: '+1-555-0100', responseTime: 'under 10 minutes' }],
};

const PROMPTS = [
  { name: 'order_status_update', title: 'Order status update', description: 'Draft a short message to a customer about where their order is, with the order attached.',
    arguments: [{ name: 'orderId', description: 'Order number, e.g. ORD-10003', required: true }] },
  { name: 'help_with_return', title: 'Help with a return', description: 'Walk a customer through returning an order, with the order and the return policy attached.',
    arguments: [{ name: 'orderId', description: 'Order number', required: true }, { name: 'reason', description: 'Why they want to return it', required: false }] },
  { name: 'product_recommendation', title: 'Recommend a product', description: 'Suggest an in-stock alternative to a product, with the product attached.',
    arguments: [{ name: 'productId', description: 'Product id', required: true }] },
];

// Deterministic RNG (mulberry32) and hash, so the same order number or message always gives the same answer.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const normId = (s) => `ORD-${String(s).replace(/\D/g, '')}`;
const round = (n) => Math.round(n * 100) / 100;
const dayStr = (d) => d.toISOString().slice(0, 10);

function makeRetailCatalog(ctx) {
  const res = ctx.resources;
  const products = async () => (await res.all('products')).sort((a, b) => a.id - b.id);

  // An order is a pure function of its number and today's date (dates move with the calendar so they look live).
  async function order(orderId) {
    const id = normId(orderId);
    const n = Number(id.slice(4));
    const r = rng(n);
    const status = STATUSES[(n - 10001 + STATUSES.length * 1000) % STATUSES.length];
    const all = await products();
    const items = [];
    const count = all.length ? 1 + Math.floor(r() * 3) : 0;
    for (let i = 0; i < count; i += 1) {
      const p = all[Math.floor(r() * all.length)];
      const quantity = 1 + Math.floor(r() * 3);
      items.push({ productId: p.id, sku: p.sku, name: p.name, quantity, unitPrice: p.price, currency: p.currency });
    }
    const currency = items[0]?.currency || 'USD';
    const subtotal = round(items.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
    const shipping = subtotal >= 50 ? 0 : 5.99;
    const today = new Date(`${dayStr(new Date())}T00:00:00Z`);
    const ago = { processing: 1, pending_payment: 0, shipped: 3, out_for_delivery: 4, delivered: 9, cancelled: 6 }[status];
    const placed = new Date(today.getTime() - ago * 86400000);
    const at = (days) => dayStr(new Date(placed.getTime() + days * 86400000));
    const carrier = CARRIERS[n % CARRIERS.length];
    const shippedStates = ['shipped', 'out_for_delivery', 'delivered'];
    return {
      orderId: id, status, placedAt: at(0),
      customer: { name: ['Alex Morgan', 'Sam Patel', 'Jordan Lee', 'Taylor Kim', 'Casey Nguyen', 'Riley Garcia'][n % 6], email: `customer${n}@retail.example` },
      items, subtotal, shipping, total: round(subtotal + shipping), currency,
      shippingMethod: shipping ? 'standard' : 'standard (free)',
      ...(shippedStates.includes(status) ? { carrier, trackingNumber: `${carrier.slice(0, 2).toUpperCase()}${String(hash(id)).padStart(10, '0')}` } : {}),
      estimatedDelivery: status === 'cancelled' ? null : status === 'delivered' ? at(7) : at(status === 'out_for_delivery' ? 4 : 7),
      cancellable: CANCELLABLE.has(status),
      _events: [
        { date: at(0), event: 'Order placed' },
        ...(status === 'pending_payment' ? [{ date: at(0), event: 'Awaiting payment confirmation' }] : [{ date: at(0), event: 'Payment confirmed' }]),
        ...(status === 'processing' || shippedStates.includes(status) ? [{ date: at(1), event: 'Picked and packed at warehouse' }] : []),
        ...(shippedStates.includes(status) ? [{ date: at(2), event: `Shipped with ${carrier}` }, { date: at(3), event: 'In transit' }] : []),
        ...(status === 'out_for_delivery' || status === 'delivered' ? [{ date: at(4), event: 'Out for delivery' }] : []),
        ...(status === 'delivered' ? [{ date: at(7), event: 'Delivered, left at front door' }] : []),
        ...(status === 'cancelled' ? [{ date: at(1), event: 'Cancelled at the customer\'s request; refund issued' }] : []),
      ],
    };
  }
  const publicOrder = (o) => { const { _events, ...rest } = o; return rest; }; // eslint-disable-line no-unused-vars

  const availability = (p, quantity) => {
    const discontinued = Boolean(p.discontinuedAt);
    const stockQty = Number(p.stockQty) || 0;
    const status = discontinued ? 'discontinued' : stockQty <= 0 || !p.inStock ? 'out_of_stock' : stockQty < 10 ? 'low_stock' : 'in_stock';
    const available = !discontinued && p.inStock !== false && stockQty >= quantity;
    return {
      productId: p.id, sku: p.sku, name: p.name, price: p.price, currency: p.currency,
      status, stockQty, requestedQuantity: quantity, available,
      shipsIn: available ? '1 business day' : status === 'discontinued' ? null : '2-3 weeks (backorder)',
    };
  };

  const handlers = {
    async cancel_my_order(a) {
      const o = await order(a.orderId);
      if (!o.cancellable) {
        const why = o.status === 'cancelled' ? 'This order is already cancelled.' : `This order has ${o.status === 'delivered' ? 'been delivered' : 'already shipped'}, so it can't be cancelled. Use return_policy to start a return instead.`;
        return { orderId: o.orderId, cancelled: false, status: o.status, message: why };
      }
      return {
        orderId: o.orderId, cancelled: true, previousStatus: o.status, status: 'cancelled',
        refund: { amount: o.total, currency: o.currency, method: 'original payment method', expectedBy: dayStr(new Date(Date.now() + 5 * 86400000)) },
        reason: a.reason ?? null,
        confirmation: `CXL-${String(hash(`${o.orderId}cancel`) % 1000000).padStart(6, '0')}`,
        message: `Order ${o.orderId} is cancelled. A refund of ${o.total} ${o.currency} is on its way.`,
      };
    },
    async check_product_availability(a) {
      const quantity = a.quantity ?? 1;
      if (a.productId === undefined && !a.sku && !a.query) throw tool('Give productId, sku or query to say which product to check');
      const all = await products();
      let hits;
      if (a.productId !== undefined) hits = all.filter((p) => p.id === a.productId);
      else if (a.sku) hits = all.filter((p) => String(p.sku).toLowerCase() === a.sku.toLowerCase());
      else { const words = a.query.toLowerCase().split(/\s+/).filter(Boolean); hits = all.filter((p) => words.every((w) => String(p.name).toLowerCase().includes(w))).slice(0, 5); }
      if (!hits.length) throw tool(`No product matches ${a.productId !== undefined ? `id ${a.productId}` : a.sku ? `SKU ${a.sku}` : `"${a.query}"`}`);
      if (hits.length === 1) return availability(hits[0], quantity);
      return { matches: hits.length, products: hits.map((p) => availability(p, quantity)) };
    },
    async contact_support(a) {
      const topic = a.topic ?? 'other';
      const ticketId = `CS-${String(hash(`${topic}|${a.orderId ?? ''}|${a.message}`) % 1000000).padStart(6, '0')}`;
      return {
        ticketId, topic, status: 'open', ...(a.orderId ? { orderId: normId(a.orderId) } : {}),
        replyTo: a.email ?? null,
        expectedResponse: topic === 'billing' ? 'within 1 business day' : 'within 24 hours',
        ...SUPPORT,
        message: `Thanks, ticket ${ticketId} is open. Our team will reply ${a.email ? `to ${a.email} ` : ''}within 24 hours.`,
      };
    },
    async return_policy(a) {
      const out = { ...RETURNS };
      if (a.productId !== undefined) {
        const p = (await products()).find((x) => x.id === a.productId);
        if (!p) throw tool(`Product ${a.productId} not found`);
        const finalSale = (p.tags || []).includes('clearance');
        out.product = { productId: p.id, name: p.name, returnable: !finalSale, reason: finalSale ? 'Clearance items are final sale' : `Returnable within ${RETURNS.windowDays} days of delivery` };
      }
      return out;
    },
    async shipping_policy(a) {
      if (!a.destination) return SHIPPING;
      return { [a.destination]: SHIPPING[a.destination], currency: SHIPPING.currency, notes: SHIPPING.notes };
    },
    async track_order(a) {
      const o = await order(a.orderId);
      return { ...publicOrder(o), events: o._events };
    },
  };

  class ToolFailure extends Error {}
  function tool(message) { return new ToolFailure(message); }

  const textOf = (v) => JSON.stringify(v, null, 2);
  const toolError = (message, extra) => ({ content: [{ type: 'text', text: message }], isError: true, ...(extra ? { structuredContent: extra } : {}) });

  function tools() { return DEFS.map(({ write, ...d }) => d); } // eslint-disable-line no-unused-vars
  const toolDef = (name) => DEFS.find((d) => d.name === name);

  async function callTool(name, args) {
    if (!toolDef(name)) throw new McpError(-32602, `Unknown tool: ${name}`);
    const a = args === undefined || args === null ? {} : args;
    if (typeof a !== 'object' || Array.isArray(a)) return toolError('Invalid arguments: arguments must be an object');
    const validate = VALIDATORS.get(name);
    if (!validate(a)) {
      const errors = validate.errors.map((e) => ({ field: (e.instancePath.replace(/^\//, '').replace(/\//g, '.') || (e.params?.missingProperty ?? e.params?.additionalProperty ?? '(arguments)')), message: e.message }));
      return toolError(`Invalid arguments: ${errors.map((e) => `${e.field} ${e.message}`).join('; ')}`, { errors });
    }
    try {
      const out = await handlers[name](a);
      return { content: [{ type: 'text', text: textOf(out) }], structuredContent: out };
    } catch (e) {
      if (e instanceof ToolFailure) return toolError(e.message);
      throw e;
    }
  }

  // ---- resources ----
  const DOCS = {
    'retail://policies/returns': { name: 'return-policy', title: 'Return policy', mimeType: 'text/markdown', text: () => [
      '# Return policy', '', `Return most items within ${RETURNS.windowDays} days of delivery.`, '', '## Conditions', ...RETURNS.conditions.map((c) => `- ${c}`),
      '', '## How to return', ...RETURNS.howTo.map((s, i) => `${i + 1}. ${s}`), '', '## Refunds', RETURNS.refunds, '', '## Exchanges', RETURNS.exchanges].join('\n') },
    'retail://policies/shipping': { name: 'shipping-policy', title: 'Shipping policy', mimeType: 'text/markdown', text: () => [
      '# Shipping policy', '', '| Option | Delivery | Cost (USD) |', '|---|---|---|',
      ...[...SHIPPING.domestic, ...SHIPPING.international].map((o) => `| ${o.option} | ${o.days} | ${o.cost}${o.freeOver ? ` (free over ${o.freeOver})` : ''} |`),
      '', ...SHIPPING.notes.map((n) => `- ${n}`)].join('\n') },
    'retail://support/contact': { name: 'support-contact', title: 'Contact customer support', mimeType: 'application/json', text: () => textOf(SUPPORT) },
    'retail://orders/samples': { name: 'sample-orders', title: 'Sample order numbers', mimeType: 'application/json',
      text: async () => textOf({ orders: await Promise.all(SAMPLE_ORDERS.map(async (id) => { const o = await order(id); return { orderId: o.orderId, status: o.status, total: o.total, currency: o.currency }; })) }) },
  };

  function listResources() {
    return { resources: Object.entries(DOCS).map(([uri, d]) => ({ uri, name: d.name, title: d.title, mimeType: d.mimeType })) };
  }
  function templates() {
    return { resourceTemplates: [
      { uriTemplate: 'retail://orders/{orderId}', name: 'order', title: 'Order with its tracking history', mimeType: 'application/json' },
      { uriTemplate: 'retail://products/{productId}/availability', name: 'product-availability', title: 'Product stock and availability', mimeType: 'application/json' },
    ] };
  }
  const notFound = (uri) => new McpError(-32602, `Resource not found: ${uri}`, { uri });
  async function readResource(uri) {
    const doc = DOCS[uri];
    if (doc) return { contents: [{ uri, mimeType: doc.mimeType, text: await doc.text() }] };
    let m = /^retail:\/\/orders\/([Oo][Rr][Dd]-?\d{5})$/.exec(String(uri || ''));
    if (m) return { contents: [{ uri, mimeType: 'application/json', text: textOf((await callTool('track_order', { orderId: m[1] })).structuredContent) }] };
    m = /^retail:\/\/products\/(\d+)\/availability$/.exec(String(uri || ''));
    if (m) {
      const p = (await products()).find((x) => x.id === Number(m[1]));
      if (!p) throw notFound(uri);
      return { contents: [{ uri, mimeType: 'application/json', text: textOf(availability(p, 1)) }] };
    }
    throw notFound(uri);
  }

  // ---- prompts ----
  function listPrompts() { return { prompts: PROMPTS }; }
  const embed = async (uri) => ({ type: 'resource', resource: (await readResource(uri)).contents[0] });
  async function getPrompt(name, args = {}) {
    const p = PROMPTS.find((x) => x.name === name);
    if (!p) throw new McpError(-32602, `Unknown prompt: ${name}`);
    const missing = p.arguments.filter((x) => x.required && (args[x.name] === undefined || args[x.name] === '')).map((x) => x.name);
    if (missing.length) throw new McpError(-32602, `Missing required argument${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`);
    const user = (content) => ({ role: 'user', content });
    if (name !== 'product_recommendation' && !/^[Oo][Rr][Dd]-?\d{5}$/.test(String(args.orderId))) throw new McpError(-32602, 'Invalid argument: orderId must look like ORD-10001');
    try {
      if (name === 'order_status_update') {
        return { description: p.description, messages: [
          user({ type: 'text', text: 'Write a short, friendly message to this customer saying where their order is and when it should arrive. Mention the tracking number if there is one.' }),
          user(await embed(`retail://orders/${normId(args.orderId)}`)),
        ] };
      }
      if (name === 'help_with_return') {
        return { description: p.description, messages: [
          user({ type: 'text', text: `A customer wants to return this order${args.reason ? ` because: ${args.reason}` : ''}. Using the return policy, tell them whether they can and the exact steps.` }),
          user(await embed(`retail://orders/${normId(args.orderId)}`)),
          user(await embed('retail://policies/returns')),
        ] };
      }
      return { description: p.description, messages: [
        user({ type: 'text', text: 'This product may not be available. Suggest what the customer can do: wait for restock, or a similar in-stock product (use check_product_availability).' }),
        user(await embed(`retail://products/${Number(args.productId)}/availability`)),
      ] };
    } catch (e) {
      if (e instanceof McpError && e.message.startsWith('Resource not found')) throw new McpError(-32602, `Invalid argument: ${e.message.replace('Resource not found: ', '')} does not exist`);
      throw e;
    }
  }

  async function complete(ref, argument) {
    const value = String(argument?.value ?? '');
    let pool = [];
    const productIds = async () => (await products()).map((d) => String(d.id));
    if (ref?.type === 'ref/prompt') {
      if (argument?.name === 'orderId') pool = SAMPLE_ORDERS;
      else if (argument?.name === 'productId') pool = await productIds();
    } else if (ref?.type === 'ref/resource') {
      if (ref.uri === 'retail://orders/{orderId}') pool = SAMPLE_ORDERS;
      else if (ref.uri === 'retail://products/{productId}/availability') pool = await productIds();
    }
    const hits = pool.filter((v) => v.toLowerCase().startsWith(value.toLowerCase()));
    return { completion: { values: hits.slice(0, 100), total: hits.length, hasMore: hits.length > 100 } };
  }

  return { tools, toolDef, callTool, listResources, templates, readResource, listPrompts, getPrompt, complete };
}

const SERVER_INFO = { name: 'mcp-retail-server', title: 'Retail customer service (mock)', version: '0.1.0' };
const INSTRUCTIONS = 'Retail customer-service tools: track or cancel orders (try ORD-10001 to ORD-10006), check product availability against the store catalog, read the return and shipping policies, and open a support ticket. A mock: orders are canned and nothing is stored.';

module.exports = { makeRetailCatalog, retailToolDefs: () => DEFS, SAMPLE_ORDERS, SERVER_INFO, INSTRUCTIONS };
