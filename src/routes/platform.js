'use strict';
// /health, /ready, /metrics (Prometheus text, services/telemetry.js), /openapi.json|yaml (mock data API spec), /docs (Swagger UI for the data and admin specs),
// /samples/* (bundled specs). The admin spec itself is served by the admin router at /admin/api/openapi.json|yaml.
const express = require('express');
const path = require('node:path');
const yaml = require('js-yaml');
const { generateOpenApi } = require('../services/openapiGen');
const pkg = require('../../package.json');
const crypto = require('node:crypto');
const { commit } = require('../util/build');
const { sendProblem } = require('../util/problem');

const STARTED = Date.now();

module.exports = function platformRouter(ctx, { adminAuth } = {}) {
  const r = express.Router();
  const { settings, repo, files, resources } = ctx;

  async function check(fn) {
    const t = Date.now();
    try {
      await fn();
      return { ok: true, latencyMs: Date.now() - t };
    } catch (e) {
      return { ok: false, latencyMs: Date.now() - t, error: e.message };
    }
  }

  r.get('/health', async (req, res) => {
    const db = await check(() => repo.ping());
    const store = await check(() => files.store.ping());
    const ok = db.ok && store.ok;
    res.status(ok ? 200 : 503).json({
      status: ok ? 'ok' : 'degraded',
      version: pkg.version,
      commit,
      uptimeSeconds: Math.round((Date.now() - STARTED) / 1000),
      time: new Date().toISOString(),
      baseUrl: ctx.baseUrl(req),
      ...(ctx.baseUrl.aliases().length ? { baseUrlAliases: ctx.baseUrl.aliases().length } : {}),
      checks: { database: { driver: repo.name, ...db }, fileStore: { driver: files.store.name, ...store } },
      ...(req.profile ? { profile: req.profile.name } : {}),
      settings: {
        authMode: settings.get('authMode'),
        profiles: ctx.profiles ? ctx.profiles.list().map((p) => p.name) : [],
        mtls: { enabled: settings.get('mtlsEnabled'), port: settings.get('mtlsPort'), listening: !!ctx.mtlsServer?.listening },
        dateFormat: settings.get('dateFormat'),
        errorRate: settings.get('errorRate'),
        errorTypes: settings.get('errorTypes'),
        latencyMs: [settings.get('latencyMinMs'), settings.get('latencyMaxMs')],
        rateLimitRpm: settings.get('rateLimitRpm'),
        requiredHeaders: settings.get('requiredHeaders').map((h) => h.name),
        responseHeaders: settings.get('responseHeaders').map((h) => h.name),
        inspectorLogAll: settings.get('inspectorLogAll'),
        soap: settings.get('soapEnabled') ? { wsse: settings.get('soapWsse'), soapActionCheck: settings.get('soapActionCheck') } : false,
        websocket: settings.get('wsEnabled') ? { open: ctx.wsHub ? ctx.wsHub.size : 0, maxMessageKb: settings.get('wsMaxMessageKb') } : false,
        graphql: settings.get('graphqlEnabled') ? { introspection: settings.get('graphqlIntrospection'), maxDepth: settings.get('graphqlMaxDepth') } : false,
        odata: settings.get('odataEnabled') ? { maxPageSize: settings.get('odataMaxPageSize') } : false,
        llm: settings.get('llmEnabled') ? { baseUrl: `${ctx.baseUrl(req)}/llm/v1`, models: settings.get('llmModels').split(',').map((m) => m.trim()).filter(Boolean), completionTokens: [settings.get('llmCompletionTokensMin'), settings.get('llmCompletionTokensMax')] } : false,
        mcp: settings.get('mcpEnabled') ? { endpoint: `${ctx.baseUrl(req)}/mcp`, protocolVersions: require('../protocols/mcp/router').SUPPORTED.filter((v) => settings.get('mcpLegacy') || v === '2026-07-28'), allowWrites: settings.get('mcpAllowWrites'), toolAcl: settings.get('mcpToolAcl'), responseMode: settings.get('mcpResponseMode'), sessions: ctx.mcpSessions ? ctx.mcpSessions.size : 0, retail: settings.get('mcpRetailEnabled') ? { endpoint: `${ctx.baseUrl(req)}/mcp/retail`, auth: settings.get('mcpRetailAuth') } : false } : false,
        a2a: settings.get('a2aEnabled') ? { agentCard: `${ctx.baseUrl(req)}/.well-known/agent-card.json`, versions: settings.get('a2aLegacy') ? ['1.0', '0.3'] : ['1.0'], bindings: ['JSONRPC', 'HTTP+JSON'], allowWrites: settings.get('a2aAllowWrites'), tasks: ctx.a2a ? ctx.a2a.tasks.size : 0 } : false,
        sse: settings.get('sseEnabled') ? { heartbeatSeconds: settings.get('sseHeartbeatSeconds'), replayBuffer: settings.get('sseReplayBuffer') } : false,
        webhooks: { enabled: settings.get('webhooksEnabled'), defined: ctx.webhooks ? ctx.webhooks.list().length : 0, active: ctx.webhooks ? ctx.webhooks.list().filter((w) => w.enabled !== false).length : 0 },
        s3: settings.get('s3ApiEnabled') ? { endpoint: ctx.baseUrl(req), bucket: settings.get('s3ApiBucket'), region: settings.get('s3ApiRegion'), addressing: 'path-style' } : false,
        maxFileSizeMb: settings.get('maxFileSizeMb'),
        dashboardProtected: !!settings.get('adminPassword'),
        telemetry: ctx.telemetry ? ctx.telemetry.summary() : false,
      },
      data: db.ok ? await resources.counts() : undefined,
    });
  });

  r.get('/ready', async (req, res) => {
    const db = await check(() => repo.ping());
    res.status(ctx.ready && db.ok ? 200 : 503).json({ ready: !!(ctx.ready && db.ok) });
  });

  // Request, activity and process metrics for Prometheus-style scrapers (Fly.io, Prometheus, Grafana Alloy, collectors).
  r.get('/metrics', (req, res) => {
    if (!settings.get('metricsEnabled')) return sendProblem(req, res, 404, { detail: 'Metrics are off on this server (METRICS_ENABLED=false)', code: 'metrics-disabled' });
    const token = settings.get('metricsToken');
    if (token) {
      const given = Buffer.from(/^Bearer\s+(.+)$/i.exec(req.get('authorization') || '')?.[1]?.trim() || '');
      const want = Buffer.from(token);
      if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) {
        return sendProblem(req, res, 401, { detail: 'This server\'s /metrics needs Authorization: Bearer <METRICS_TOKEN>', code: 'metrics-token-required', headers: { 'WWW-Authenticate': 'Bearer realm="metrics"' } });
      }
    }
    // Written directly: res.type()/send() would reorder the parameters, and some scrapers match the exact media type.
    const body = Buffer.from(ctx.telemetry.prometheus(), 'utf8');
    res.status(200);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.setHeader('Content-Length', String(body.length));
    res.end(req.method === 'HEAD' ? undefined : body);
  });

  r.get('/openapi.json', async (req, res) => {
    res.json(await generateOpenApi(ctx, req));
  });

  r.get('/openapi.yaml', async (req, res) => {
    res.type('application/yaml').send(yaml.dump(await generateOpenApi(ctx, req), { noRefs: true, lineWidth: 120 }));
  });

  // Swagger UI for both documents. ?spec=admin shows the admin API (dashboard sign-in required when a password is set).
  r.get('/docs', (req, res) => {
    const isAdmin = req.query.spec === 'admin';
    const allowed = !isAdmin || !adminAuth || adminAuth.valid(req);
    const tab = (key, label, hint) => `<a class="tab${(key === 'admin') === isAdmin ? ' on' : ''}" href="/docs${key === 'admin' ? '?spec=admin' : ''}">${label}<span>${hint}</span></a>`;
    const intro = isAdmin
      ? 'Control plane for the tool: settings, data seeding, files, OAuth clients, the inspector and the contract tester, plus /health and /ready. For operators and scripts. Requires the dashboard password.'
      : 'The mock API your integrations call: /v1 resources, pagination schemes, files and the OAuth token endpoint. Import this spec into your integration platform or Postman.';
    const specUrl = isAdmin ? '/admin/api/openapi.json' : '/openapi.json';
    const ui = allowed
      ? `<div id="ui"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui-bundle.min.js"></script>
<script>window.ui = SwaggerUIBundle({ url: '${specUrl}', dom_id: '#ui', deepLinking: true, persistAuthorization: true,
  oauth2RedirectUrl: location.origin + '/docs/oauth2-redirect' });
${isAdmin ? '' : "window.ui.initOAuth({ clientId: 'demo-client', usePkceWithAuthorizationCodeGrant: true });"}</script>`
      : '<p class="gate">Sign in to the <a href="/dashboard">dashboard</a> first, then reload this page.</p>';
    res.type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>API Test Tool · ${isAdmin ? 'Admin API' : 'Mock Data API'} docs</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.17.14/swagger-ui.min.css">
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}.topbar{display:none}
.att{background:#1f2937;color:#e5e7eb;padding:12px 20px}.att .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.att b{margin-right:12px}.tab{color:#cbd5e1;text-decoration:none;padding:6px 12px;border-radius:6px;border:1px solid #374151;display:flex;flex-direction:column;font-size:14px}
.tab span{font-size:11px;color:#94a3b8}.tab.on{background:#2563eb;border-color:#2563eb;color:#fff}.tab.on span{color:#dbeafe}
.att p{margin:8px 0 0;font-size:13px;color:#cbd5e1;max-width:900px}.att a.dash{color:#93c5fd;margin-left:auto;font-size:13px}
.gate{padding:24px;font-size:15px}</style></head><body>
<div class="att"><div class="row"><b>API Test Tool</b>${tab('data', 'Mock Data API', 'for integrations · /openapi.json')}${tab('admin', 'Admin API', 'for operators · /admin/api/openapi.json')}<a class="dash" href="/dashboard">Dashboard →</a></div><p>${intro}</p></div>
${ui}</body></html>`);
  });

  r.get('/docs/oauth2-redirect', (req, res) => {
    // Minimal Swagger UI OAuth2 redirect handler (authorization code flow).
    res.type('html').send(`<!doctype html><meta charset="utf-8"><title>OAuth2 redirect</title><script>
(function () {
  var o = window.opener && window.opener.swaggerUIRedirectOauth2;
  if (!o) { document.body.textContent = 'No Swagger UI window found.'; return; }
  var raw = /code|token|error/.test(location.hash) ? location.hash.slice(1) : location.search.slice(1);
  var qp = {}; new URLSearchParams(raw).forEach(function (v, k) { qp[k] = v; });
  var flow = o.auth.schema.get('flow');
  var isValid = qp.state === o.state;
  if ((flow === 'accessCode' || flow === 'authorizationCode' || flow === 'authorization_code') && !o.auth.code) {
    if (!isValid) o.errCb({ authId: o.auth.name, source: 'auth', level: 'warning', message: 'OAuth state mismatch.' });
    if (qp.code) { delete o.state; o.auth.code = qp.code; o.callback({ auth: o.auth, redirectUrl: o.redirectUrl }); }
    else o.errCb({ authId: o.auth.name, source: 'auth', level: 'error', message: '[' + (qp.error || 'authorization failed') + '] ' + (qp.error_description || '') });
  } else {
    o.callback({ auth: o.auth, token: qp, isValid: isValid, redirectUrl: o.redirectUrl });
  }
  window.close();
})();
</script>`);
  });

  r.use('/samples', express.static(path.resolve(__dirname, '../../samples'), {
    setHeaders: (res, p) => { if (/\.ya?ml$/i.test(p)) res.setHeader('Content-Type', 'application/yaml; charset=utf-8'); },
    fallthrough: false,
  }));

  return r;
};
