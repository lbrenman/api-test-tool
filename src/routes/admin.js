'use strict';
// /admin/api/* — backend for the dashboard (password protected).
const express = require('express');
const { seedAll, clearAll } = require('../services/seed');
const { generateSamples } = require('../services/sampleFiles');
const { NAMES } = require('../services/resources');
const { HttpError } = require('../util/problem');
const { hmacCanonical } = require('../middleware/auth');
const yaml = require('js-yaml');
const testerRouter = require('./tester');
const appApiRouter = require('./appApi');
const { generateAdminOpenApi } = require('../services/openapiAdminGen');
const { ProfileService } = require('../services/profiles');
const pkg = require('../../package.json');
const { commit } = require('../util/build');

// The last OTLP export of a signal failed: say so on the Overview page (the details are in /health).
function exportWarnings(ctx) {
  const o = ctx.telemetry?.summary().otlp;
  if (!o) return [];
  return ['traces', 'metrics', 'logs'].filter((k) => o[k] && o[k].last && !o[k].last.ok)
    .map((k) => `OpenTelemetry ${k} export to ${o.endpoint} is failing: ${o[k].last.error} (Settings → telemetry).`);
}

module.exports = function adminRouter(ctx, { adminAuth, filesApi }) {
  const r = express.Router();
  const { settings, repo, resources, files, inspector, oauth, baseUrl } = ctx;
  r.use(express.json({ limit: '20mb' }));
  r.use(express.urlencoded({ extended: false }));

  // ---- session (public)
  r.get('/session', (req, res) => res.json({ authenticated: adminAuth.valid(req), passwordRequired: adminAuth.enabled() }));
  r.post('/login', (req, res) => {
    if (adminAuth.login(req, res)) return res.json({ ok: true });
    res.status(401).json({ ok: false, error: 'Invalid password' });
  });
  r.post('/logout', (req, res) => { adminAuth.logout(req, res); res.json({ ok: true }); });

  r.use(adminAuth.requireApi);

  // ---- admin OpenAPI (the mock data API's spec is the public /openapi.json)
  r.get('/openapi.json', async (req, res) => res.json(await generateAdminOpenApi(ctx, req)));
  r.get('/openapi.yaml', async (req, res) => {
    res.type('application/yaml').send(yaml.dump(await generateAdminOpenApi(ctx, req), { noRefs: true, lineWidth: 120 }));
  });

  // ---- overview
  r.get('/overview', async (req, res) => {
    const base = baseUrl(req);
    const mode = settings.get('authMode');
    const authHeader = {
      none: '', apikey: settings.get('apiKeyIn') === 'header' ? ` -H '${settings.get('apiKeyName')}: ${settings.get('apiKey')}'` : '',
      basic: ` -u '${settings.get('basicUser')}:${settings.get('basicPass')}'`, bearer: ` -H 'Authorization: Bearer ${settings.get('bearerToken')}'`,
      jwt: " -H \"Authorization: Bearer $TOKEN\"", oauth2: " -H \"Authorization: Bearer $TOKEN\"", hmac: ' -H "Authorization: HMAC …" -H "X-Timestamp: …"',
    }[mode];
    const q = mode === 'apikey' && settings.get('apiKeyIn') === 'query' ? `?${settings.get('apiKeyName')}=${settings.get('apiKey')}` : '';
    // URLs are always single-quoted: zsh (the macOS default shell) treats an unquoted "?" as a glob.
    const quote = (u) => `'${u.replace(/'/g, "'\\''")}'`;
    const sep = (path) => (path.includes('?') ? '&' : '?');
    const withKey = (path) => (q ? `${path}${sep(path)}${q.slice(1)}` : path);
    const curls = [
      `curl -s ${quote(`${base}${withKey('/v1/employees?limit=2')}`)}${authHeader}`,
      `curl -s ${quote(`${base}${withKey('/v1/p/cursor/products?limit=5')}`)}${authHeader}`,
      `curl -s -X POST ${quote(`${base}/hooks/my-webhook`)} -H 'Content-Type: application/json' -d '{"hello":"inspector"}'`,
      `curl -s -i ${quote(`${base}${withKey('/v1/employees/1')}`)} -H 'X-Force-Error: 503'${authHeader}`,
    ];
    if (mode === 'jwt' || mode === 'oauth2') {
      const c = (await oauth.clients())[0] || { clientId: 'demo-client', secret: 'demo-secret' };
      curls.unshift(`TOKEN=$(curl -s -u ${quote(`${c.clientId}:${c.secret}`)} -d grant_type=client_credentials ${quote(`${base}/oauth/token`)} | sed -E 's/.*"access_token":"([^"]+)".*/\\1/')`);
    }
    res.json({
      version: pkg.version,
      commit,
      baseUrl: base,
      urls: { api: `${base}/v1`, profiles: `${base}/p/<profile>/v1`, ...(settings.get('mtlsEnabled') ? { mtls: `${baseUrl.mtls(req)}/p/mtls/v1` } : {}), docs: `${base}/docs`, openapi: `${base}/openapi.json`, adminOpenapi: `${base}/admin/api/openapi.json`, app: `${base}/app/`, health: `${base}/health`, ...(settings.get('metricsEnabled') ? { metrics: `${base}/metrics` } : {}), inspector: `${base}/<any-other-path>`, token: `${base}/oauth/token`, ...(settings.get('soapEnabled') ? { soap: `${base}/soap`, soapWsdl: `${base}/soap/EmployeeService?wsdl` } : {}), ...(settings.get('wsEnabled') ? { websocket: `${base.replace(/^http/, 'ws')}/ws/rpc`, asyncapi: `${base}/ws/asyncapi.json` } : {}), ...(settings.get('sseEnabled') ? { sse: `${base}/sse/changes` } : {}), ...(settings.get('odataEnabled') ? { odata: `${base}/odata/v4`, odataMetadata: `${base}/odata/v4/$metadata` } : {}), ...(settings.get('graphqlEnabled') ? { graphql: `${base}/graphql`, graphqlSchema: `${base}/graphql/schema.graphql` } : {}), ...(settings.get('llmEnabled') ? { llm: `${base}/llm/v1` } : {}), ...(settings.get('mcpEnabled') ? { mcp: `${base}/mcp`, ...(settings.get('mcpRetailEnabled') ? { mcpRetail: `${base}/mcp/retail` } : {}) } : {}), ...(settings.get('a2aEnabled') ? { a2a: `${base}/a2a`, agentCard: `${base}/.well-known/agent-card.json` } : {}), ...(settings.get('s3ApiEnabled') ? { s3Endpoint: base, s3Bucket: `${base}/${settings.get('s3ApiBucket')}` } : {}) },
      authMode: mode,
      dateFormat: settings.get('dateFormat'),
      chaos: { errorRate: settings.get('errorRate'), errorTypes: settings.get('errorTypes'), latency: [settings.get('latencyMinMs'), settings.get('latencyMaxMs')] },
      storage: { db: repo.name, files: files.store.name },
      counts: await resources.counts(),
      files: (await files.list()).length,
      inspector: await repo.count('inspector'),
      lastSeed: await repo.kvGet('seed:last'),
      curls,
      warnings: [
        ...(!settings.get('adminPassword') ? ['ADMIN_PASSWORD is not set — the dashboard is open to anyone who can reach this URL.'] : []),
        ...exportWarnings(ctx),
      ],
    });
  });

  // ---- settings
  r.get('/settings', (req, res) => res.json({ sections: settings.sections(), settings: settings.describe() }));
  r.put('/settings', async (req, res) => {
    const out = await settings.setMany(req.body || {});
    res.json({ updated: out, settings: settings.describe() });
  });
  r.post('/settings/reset', async (req, res) => {
    const keys = await settings.reset({ key: req.body?.key, section: req.body?.section });
    res.json({ reset: keys, settings: settings.describe() });
  });

  // ---- data
  r.get('/data/counts', async (req, res) => res.json(await resources.counts()));
  r.post('/data/seed', async (req, res) => {
    const b = req.body || {};
    const num = (v) => (v === undefined || v === null || v === '' ? undefined : Number(v));
    const result = await seedAll(ctx, { employees: num(b.employees), products: num(b.products), seed: num(b.seed) });
    let samples = null;
    if (b.sampleFiles ?? settings.get('seedSampleFiles')) samples = (await generateSamples(ctx)).length;
    res.json({ ...result, sampleFiles: samples });
  });
  r.post('/data/clear', async (req, res) => { await clearAll(ctx); res.json({ cleared: true, counts: await resources.counts() }); });
  r.get('/data/preview/:resource', async (req, res) => {
    if (!NAMES.includes(req.params.resource)) throw new HttpError(404, 'Unknown resource');
    const limit = Math.min(Number(req.query.limit) || 5, 50);
    const docs = (await resources.all(req.params.resource)).slice(0, limit);
    res.json(ctx.dates.formatDoc(await resources.render(req.params.resource, docs)));
  });

  // ---- files
  r.get('/files', async (req, res) => res.json((await files.list()).map((f) => filesApi.present(req, f))));
  r.post('/files/regenerate', async (req, res) => res.json({ generated: (await generateSamples(ctx)).length }));
  r.post('/files/upload', async (req, res) => {
    const name = req.get('x-filename') ? decodeURIComponent(req.get('x-filename')) : 'upload.bin';
    // The dashboard sends application/octet-stream (so no body parser touches it) and the real type in X-Content-Type.
    const contentType = (req.get('x-content-type') || req.get('content-type') || 'application/octet-stream').split(';')[0];
    const meta = await files.saveStream({ name, contentType, source: 'uploaded', stream: req });
    files.emit('uploaded', meta, 'dashboard');
    res.status(201).json(filesApi.present(req, meta));
  });
  r.delete('/files/:id', async (req, res) => {
    const doc = await files.get(req.params.id);
    if (!doc || !(await files.remove(req.params.id))) throw new HttpError(404, 'File not found');
    files.emit('deleted', doc, 'dashboard');
    res.status(204).end();
  });
  r.get('/files/:id/download', async (req, res) => filesApi.sendFile(req, res, await files.mustGet(req.params.id), { inline: req.query.inline === 'true', via: 'dashboard' }));

  // ---- settings profiles (/p/<name>/…)
  const presentProfile = (req, p) => ({ ...p, url: `${baseUrl.root(req)}/p/${p.name}` });
  r.get('/profiles', (req, res) => {
    const defs = Object.fromEntries(settings.describe().filter((d) => ProfileService.keys().includes(d.key)).map((d) => [d.key, d]));
    res.json({ profiles: ctx.profiles.list().map((p) => presentProfile(req, p)), keys: ProfileService.keys(), settings: defs });
  });
  r.post('/profiles', async (req, res) => {
    const b = req.body || {};
    res.status(201).json(presentProfile(req, await ctx.profiles.save(b.name, b, { create: true })));
  });
  r.get('/profiles/:name', (req, res) => {
    const p = ctx.profiles.get(req.params.name);
    if (!p) throw new HttpError(404, `No profile "${req.params.name}"`, { code: 'profile-not-found' });
    res.json(presentProfile(req, p));
  });
  r.patch('/profiles/:name', async (req, res) => res.json(presentProfile(req, await ctx.profiles.save(req.params.name, req.body || {}))));
  r.delete('/profiles/:name', async (req, res) => { await ctx.profiles.remove(req.params.name); res.status(204).end(); });

  // ---- MCP tool access control (the Tool access tab): the demo profile and agents, the on/off switch, decisions
  r.get('/tool-acl', async (req, res) => res.json(await ctx.toolAcl.demo(req)));
  r.post('/tool-acl/demo', async (req, res) => res.json(await ctx.toolAcl.setupDemo(req, { enabled: req.body?.enabled !== false, reset: req.body?.reset !== false })));
  r.patch('/tool-acl', async (req, res) => {
    if (typeof req.body?.enabled !== 'boolean') throw new HttpError(400, 'Send {"enabled": true|false}', { code: 'invalid-request' });
    res.json(await ctx.toolAcl.setEnabled(req, req.body.enabled));
  });
  r.get('/tool-acl/decisions', (req, res) => res.json({ data: ctx.toolAcl.decisions({ after: Number(req.query.after) || 0, limit: Math.min(Number(req.query.limit) || 200, 500) }) }));
  r.delete('/tool-acl/decisions', (req, res) => { ctx.toolAcl.clear(); res.status(204).end(); });

  // ---- auth / oauth
  // ?profile=<name> describes the credentials inside that profile (the dashboard's profile picker uses it for the guides).
  r.get('/auth', async (req, res) => {
    const prof = req.query.profile ? ctx.profiles.get(String(req.query.profile)) : null;
    if (req.query.profile && !prof) throw new HttpError(404, `No profile "${req.query.profile}"`, { code: 'profile-not-found' });
    const describe = async () => ({
      profile: prof ? prof.name : null,
      apiBase: prof ? `${baseUrl.root(req)}/p/${prof.name}` : baseUrl(req),
      mode: settings.get('authMode'),
      requiredHeaders: settings.get('requiredHeaders'),
      apiKey: { name: settings.get('apiKeyName'), in: settings.get('apiKeyIn'), value: settings.get('apiKey') },
      basic: { user: settings.get('basicUser'), pass: settings.get('basicPass') },
      bearer: settings.get('bearerToken'),
      jwt: { alg: settings.get('jwtAlg'), issuer: oauth.issuer(req), audience: oauth.audience(), jwks: `${baseUrl(req)}/.well-known/jwks.json` },
      hmac: { keyId: settings.get('hmacKeyId'), secret: settings.get('hmacSecret'), maxSkewSeconds: settings.get('hmacMaxSkewSeconds') },
      s3: { enabled: settings.get('s3ApiEnabled'), endpoint: baseUrl(req), bucket: settings.get('s3ApiBucket'), region: settings.get('s3ApiRegion'), accessKeyId: settings.get('s3ApiAccessKeyId'), secretAccessKey: settings.get('s3ApiSecretAccessKey') },
      oauth: {
        tokenUrl: `${baseUrl(req)}/oauth/token`, authorizeUrl: `${baseUrl(req)}/oauth/authorize`, metadata: `${baseUrl(req)}/.well-known/oauth-authorization-server`, users: (await oauth.users()).map((u) => u.username), rolesClaim: settings.get('oauthRolesClaim'),
        registration: settings.get('oauthRegistration') !== 'off' ? `${baseUrl(req)}/oauth/register` : null, registrationMode: settings.get('oauthRegistration'),
      },
      clients: (await oauth.clients()).map(({ registrationTokenHash, ...c }) => c), // eslint-disable-line no-unused-vars
      users: await oauth.users(),
      mtls: { enabled: settings.get('mtlsEnabled'), url: baseUrl.mtls(req) },
    });
    res.json(prof ? await settings.runIn(ctx.profiles.store(prof), describe) : await describe());
  });
  // Users for the authorization_code login page, with the roles and attributes that go into their tokens.
  r.get('/oauth/users', async (req, res) => res.json({ items: await oauth.users(), rolesClaim: settings.get('oauthRolesClaim') }));
  r.post('/oauth/users', async (req, res) => res.status(201).json(await oauth.addUser(req.body || {})));
  r.patch('/oauth/users/:username', async (req, res) => {
    const doc = await oauth.updateUser(req.params.username, req.body || {});
    if (!doc) throw new HttpError(404, `No OAuth user ${req.params.username}`);
    res.json(doc);
  });
  r.delete('/oauth/users/:username', async (req, res) => {
    if (!(await oauth.removeUser(req.params.username))) throw new HttpError(404, 'Only dashboard-added or edited users can be deleted (env users come from OAUTH_USERS)');
    res.status(204).end();
  });
  r.post('/oauth/clients', async (req, res) => res.status(201).json(await oauth.addClient(req.body || {})));
  r.patch('/oauth/clients/:id', async (req, res) => {
    const doc = await oauth.updateClient(req.params.id, req.body || {});
    if (!doc) throw new HttpError(404, `No OAuth client ${req.params.id}`);
    const { registrationTokenHash, ...c } = doc; // eslint-disable-line no-unused-vars
    res.json(c);
  });
  // A key pair for private_key_jwt: the public key joins the client's jwks; the private key is kept (and shown here,
  // like client secrets) so the assertion helper below and a demo client can sign with it.
  r.post('/oauth/clients/:id/keypair', async (req, res) => {
    const out = await oauth.generateClientKey(req.params.id, req.body?.alg || 'RS256');
    if (!out) throw new HttpError(404, `No OAuth client ${req.params.id}`);
    if (req.body?.use !== false) await oauth.updateClient(req.params.id, { tokenEndpointAuthMethod: 'private_key_jwt' });
    res.status(201).json(out);
  });
  // A signed client_assertion (RFC 7523) for a client, ready for the token endpoint: private_key_jwt with the
  // generated key pair, or client_secret_jwt (HS256 over the secret).
  r.post('/auth/client-assertion', async (req, res) => {
    const b = req.body || {};
    const out = await oauth.makeAssertion(req, b.clientId, { method: b.method, audience: b.audience, lifetime: b.lifetime });
    if (!out) throw new HttpError(404, `No OAuth client ${b.clientId}`);
    res.json({ ...out, tokenEndpoint: `${baseUrl.root(req)}/oauth/token` });
  });
  // Client ID metadata documents (CIMD): the ones this server hosts (editable), and URL client_ids seen recently.
  r.get('/oauth/client-metadata', async (req, res) => res.json({
    enabled: settings.get('oauthCimd'), registration: settings.get('oauthRegistration'),
    documents: await oauth.cimd.hostedDocs(baseUrl.root(req)), seen: oauth.cimd.seenList(),
  }));
  r.put('/oauth/client-metadata/:name', async (req, res) => res.json(await oauth.cimd.saveDoc(baseUrl.root(req), req.params.name, req.body)));
  r.delete('/oauth/client-metadata/:name', async (req, res) => {
    if (!(await oauth.cimd.removeDoc(baseUrl.root(req), req.params.name))) throw new HttpError(404, `No stored metadata document ${req.params.name} (built-in documents cannot be deleted)`);
    res.status(204).end();
  });
  r.delete('/oauth/client-metadata-cache', (req, res) => { oauth.cimd.clearCache(); res.status(204).end(); });
  // ---- mutual TLS: the lab CA, the client certificates it issued, and the listener
  const certView = ({ keyPem, ...c }) => c; // eslint-disable-line no-unused-vars
  r.get('/mtls', async (req, res) => {
    const server = ctx.mtlsServer?.listening ? (await repo.get('mtls', 'server')) : null;
    res.json({
      enabled: settings.get('mtlsEnabled'), listening: !!ctx.mtlsServer?.listening, port: settings.get('mtlsPort'), url: baseUrl.mtls(req),
      customServerCert: !!settings.get('mtlsCertFile'), trustedCas: (String(settings.get('mtlsTrustedCas') || '').match(/BEGIN CERTIFICATE/g) || []).length,
      allowedSubjects: settings.get('mtlsAllowedSubjects'),
      ca: ctx.ca.caInfo(), server: server ? certView(server) : null,
      certs: (await ctx.ca.list()).map(certView),
    });
  });
  r.get('/mtls/ca.pem', (req, res) => res.type('application/x-pem-file').attachment('lab-ca.pem').send(ctx.ca.caPem));
  r.post('/mtls/certs', async (req, res) => res.status(201).json(await ctx.ca.create(req.body || {})));
  const issued = async (req) => { const c = await ctx.ca.get(req.params.id); if (!c) throw new HttpError(404, `No client certificate ${req.params.id}`); return c; };
  r.get('/mtls/certs/:id', async (req, res) => res.json(await issued(req)));
  r.get('/mtls/certs/:id/cert.pem', async (req, res) => { const c = await issued(req); res.type('application/x-pem-file').attachment(`${c.cn}.pem`).send(c.certPem); });
  r.get('/mtls/certs/:id/key.pem', async (req, res) => { const c = await issued(req); res.type('application/x-pem-file').attachment(`${c.cn}-key.pem`).send(c.keyPem); });
  // PKCS#12 bundle (key, certificate and the lab CA), protected by the password in the body.
  r.post('/mtls/certs/:id/p12', async (req, res) => {
    const c = await issued(req);
    const password = String(req.body?.password || '');
    if (password.length < 4) throw new HttpError(400, 'password (at least 4 characters) is required for a PKCS#12 file', { code: 'invalid-certificate-request' });
    res.type('application/x-pkcs12').attachment(`${c.cn}.p12`).send(ctx.ca.pkcs12(c, password, c.cn));
  });
  r.delete('/mtls/certs/:id', async (req, res) => {
    if (!(await ctx.ca.remove(req.params.id))) throw new HttpError(404, `No client certificate ${req.params.id}`);
    res.status(204).end();
  });
  // Bulk delete of dynamically registered clients (?unused=true: only those that never obtained a token).
  r.delete('/oauth/registered', async (req, res) => res.json({ deleted: await oauth.removeRegisteredClients({ unusedOnly: req.query.unused === 'true' }) }));
  r.delete('/oauth/clients/:id', async (req, res) => {
    if (!(await oauth.removeClient(req.params.id))) throw new HttpError(404, 'Only dashboard-added, edited or registered clients can be deleted (env clients come from OAUTH_CLIENTS)');
    res.status(204).end();
  });
  r.post('/auth/test-token', async (req, res) => {
    const clients = await oauth.clients();
    const client = clients.find((c) => c.clientId === req.body?.clientId) || clients[0];
    if (!client) throw new HttpError(400, 'No OAuth clients configured');
    const scopes = oauth.resolveScopes(client, req.body?.scope);
    // With a username: the token that user would get from the authorization_code flow (roles and attributes included).
    const username = req.body?.username;
    const user = username ? await oauth.user(username) : null;
    if (username && !user) throw new HttpError(400, `No OAuth user ${username}`);
    const tok = await oauth.issueAccessToken(req, { client, scopes, ...(user ? { subject: user.username, user } : {}) });
    res.json({ ...tok, clientId: client.clientId, ...(user ? { username: user.username } : {}), decoded: ctx.keys.decode(tok.access_token) });
  });
  r.post('/auth/hmac-sign', (req, res) => {
    const b = req.body || {};
    const date = String(Math.floor(Date.now() / 1000));
    const fake = { method: String(b.method || 'GET').toUpperCase(), originalUrl: b.path || '/v1/employees', rawBody: b.body ? Buffer.from(String(b.body)) : undefined, get: () => undefined };
    const canonical = hmacCanonical(fake, date);
    const sig = require('node:crypto').createHmac('sha256', settings.get('hmacSecret')).update(canonical).digest('base64');
    res.json({ canonical, headers: { Authorization: `HMAC ${settings.get('hmacKeyId')}:${sig}`, 'X-Timestamp': date } });
  });

  // ---- inspector
  r.get('/inspector', async (req, res) => res.json(await inspector.list(Number(req.query.limit) || 200)));
  r.get('/inspector/stream', (req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n');
    const send = (event) => (data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    const onReq = send('request');
    const onUpd = send('update');
    const onClear = send('clear');
    const onDel = send('delete');
    inspector.on('request', onReq);
    inspector.on('update', onUpd);
    inspector.on('clear', onClear);
    inspector.on('delete', onDel);
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => {
      clearInterval(ping);
      inspector.off('request', onReq);
      inspector.off('update', onUpd);
      inspector.off('clear', onClear);
      inspector.off('delete', onDel);
    });
  });
  r.get('/inspector/export', async (req, res) => {
    res.setHeader('Content-Disposition', `attachment; filename="inspector-${new Date().toISOString().slice(0, 19).replace(/:/g, '')}.json"`);
    res.json(await inspector.exportAll());
  });
  r.delete('/inspector', async (req, res) => { await inspector.clear(); res.status(204).end(); });

  // ---- outgoing webhooks
  const hooks = ctx.webhooks;
  r.get('/webhooks', (req, res) => res.json({ enabled: settings.get('webhooksEnabled'), items: hooks.list() }));
  r.post('/webhooks', async (req, res) => {
    const hook = await hooks.create(req.body, baseUrl(req));
    res.status(201).location(`${baseUrl(req)}/admin/api/webhooks/${hook.id}`).json(hook);
  });
  r.get('/webhooks/deliveries', async (req, res) => {
    const limit = req.query.limit === undefined ? 50 : Number(req.query.limit);
    if (!Number.isInteger(limit) || limit < 1) throw new HttpError(400, 'limit must be a positive integer');
    res.json({ items: await hooks.deliveries({ webhookId: req.query.webhookId ? String(req.query.webhookId) : undefined, limit }) });
  });
  r.delete('/webhooks/deliveries', async (req, res) => { await hooks.clearDeliveries(); res.status(204).end(); });
  r.get('/webhooks/deliveries/:id', async (req, res) => res.json(await hooks.delivery(req.params.id)));
  r.post('/webhooks/deliveries/:id/redeliver', async (req, res) => res.json(await hooks.redeliver(req.params.id)));
  r.get('/webhooks/:id', (req, res) => {
    hooks.get(req.params.id);
    res.json(hooks.list().find((h) => h.id === req.params.id));
  });
  r.patch('/webhooks/:id', async (req, res) => res.json(await hooks.update(req.params.id, req.body, baseUrl(req))));
  r.delete('/webhooks/:id', async (req, res) => { await hooks.remove(req.params.id); res.status(204).end(); });
  r.post('/webhooks/:id/test', async (req, res) => res.json(await hooks.test(req.params.id, { type: req.body?.type })));
  r.get('/inspector/:id', async (req, res) => {
    const e = await inspector.get(req.params.id);
    if (!e) throw new HttpError(404, 'Capture not found');
    res.json({ ...e, curl: inspector.toCurl(e) });
  });
  r.delete('/inspector/:id', async (req, res) => {
    if (!(await inspector.remove(req.params.id))) throw new HttpError(404, 'Capture not found');
    res.status(204).end();
  });
  r.get('/inspector/:id/body', async (req, res) => {
    const e = await inspector.get(req.params.id);
    if (!e || !e.body?.base64) throw new HttpError(404, 'No body');
    res.setHeader('Content-Type', e.headers['content-type'] || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="capture-${e.id}.bin"`);
    res.send(Buffer.from(e.body.base64, 'base64'));
  });
  r.get('/inspector/:id/parts/:n', async (req, res) => {
    const e = await inspector.get(req.params.id);
    const part = e?.body?.multipart?.parts?.[Number(req.params.n)];
    if (!part || part.type !== 'file' || !part.base64) throw new HttpError(404, 'Part not available');
    res.setHeader('Content-Type', part.contentType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${String(part.filename || 'part.bin').replace(/"/g, '')}"`);
    res.send(Buffer.from(part.base64, 'base64'));
  });
  r.post('/inspector/:id/replay', async (req, res) => {
    const e = await inspector.get(req.params.id);
    if (!e) throw new HttpError(404, 'Capture not found');
    res.json(await inspector.replay(e, req.body?.targetUrl, req));
  });
  r.get('/inspector/:id/curl', async (req, res) => {
    const e = await inspector.get(req.params.id);
    if (!e) throw new HttpError(404, 'Capture not found');
    res.type('text/plain').send(inspector.toCurl(e, req.query.target));
  });

  r.use('/tester', testerRouter(ctx));
  r.use('/app', appApiRouter(ctx));
  return r;
};
