'use strict';
// PUBLIC_BASE_URL_ALIASES: one server under several public names (e.g. a temporary CDN name for an event). A request
// that arrives under an alias sees it as base URL and OAuth issuer; tokens from any listed name verify everywhere.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const request = require('supertest');
const { makeApp } = require('./helpers');
const { parseAliases } = require('../src/config/baseUrl');

let t;
before(async () => { t = await makeApp({ SEED_SAMPLE_FILES: 'false' }); });
after(async () => { await t.close(); });

const ALIAS = 'https://ws-123.cdn.example.net';
const redirect = 'https://app.example.com/callback';
const decode = (jwt) => JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString());
const asMeta = (headers = {}) => request(t.app).get('/.well-known/oauth-authorization-server').set(headers).expect(200);
const token = (headers = {}) => request(t.app).post('/oauth/token').set(headers).auth('demo-client', 'demo-secret').type('form')
  .send({ grant_type: 'client_credentials' }).expect(200);
const introspect = (tok, headers = {}) => request(t.app).post('/oauth/introspect').set(headers).auth('demo-client', 'demo-secret')
  .type('form').send({ token: tok }).expect(200);

async function withAliases(value, fn) {
  await t.ctx.settings.set('publicBaseUrlAliases', value);
  try { return await fn(); } finally { await t.ctx.settings.reset({ key: 'publicBaseUrlAliases' }); }
}

test('parseAliases keeps only absolute http(s) origins', () => {
  assert.deepEqual(parseAliases(` ${ALIAS}/ , http://b.example:8080,ftp://x, https://c.example/path, nope,`), [ALIAS, 'http://b.example:8080']);
  assert.deepEqual(parseAliases(''), []);
});

test('without aliases the headers change nothing', async () => {
  const m = (await asMeta({ 'X-Public-Host': 'ws-123.cdn.example.net' })).body;
  assert.equal(m.issuer, 'http://localhost');
});

test('a request under an alias sees the alias everywhere; other requests keep the main URL', async () => {
  await withAliases(`${ALIAS}, https://second.example.org`, async () => {
    for (const headers of [{ 'X-Public-Host': 'ws-123.cdn.example.net' }, { 'X-Forwarded-Host': 'WS-123.cdn.example.net' }]) {
      const m = (await asMeta(headers)).body;
      assert.equal(m.issuer, ALIAS);
      assert.equal(m.authorization_endpoint, `${ALIAS}/oauth/authorize`);
      assert.equal(m.token_endpoint, `${ALIAS}/oauth/token`);
      const prm = (await request(t.app).get('/.well-known/oauth-protected-resource/mcp').set(headers).expect(200)).body;
      assert.equal(prm.resource, `${ALIAS}/mcp`);
      assert.deepEqual(prm.authorization_servers, [ALIAS]);
    }
    assert.equal((await asMeta()).body.issuer, 'http://localhost');
    assert.equal((await asMeta({ 'X-Public-Host': 'evil.example.com' })).body.issuer, 'http://localhost', 'an unlisted name is ignored');
    assert.equal((await asMeta({ 'X-Public-Host': 'second.example.org' })).body.issuer, 'https://second.example.org');
  });
});

test('tokens from either name verify under both; removing the alias stops its tokens', async () => {
  const cdn = { 'X-Public-Host': 'ws-123.cdn.example.net' };
  let aliasTok;
  await withAliases(ALIAS, async () => {
    aliasTok = (await token(cdn)).body.access_token;
    assert.equal(decode(aliasTok).iss, ALIAS);
    const mainTok = (await token()).body.access_token;
    assert.equal(decode(mainTok).iss, 'http://localhost');
    assert.equal((await introspect(aliasTok)).body.active, true, 'alias token on the main URL');
    assert.equal((await introspect(mainTok, cdn)).body.active, true, 'main token under the alias');
    // a resource indicator on this server under either name
    await request(t.app).post('/oauth/token').set(cdn).auth('demo-client', 'demo-secret').type('form')
      .send({ grant_type: 'client_credentials', resource: 'http://localhost/mcp' }).expect(200);
    await request(t.app).post('/oauth/token').auth('demo-client', 'demo-secret').type('form')
      .send({ grant_type: 'client_credentials', resource: `${ALIAS}/mcp` }).expect(200);
  });
  assert.equal((await introspect(aliasTok)).body.active, false, 'alias removed: its tokens no longer verify');
});

test('authorization_code + PKCE through an alias: redirect and token carry the alias', async () => {
  await withAliases(ALIAS, async () => {
    const cdn = { 'X-Public-Host': 'ws-123.cdn.example.net' };
    const verifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    const login = await request(t.app).post('/oauth/authorize').set(cdn).type('form').send({
      response_type: 'code', client_id: 'demo-client', redirect_uri: redirect, scope: 'read', state: 'st',
      code_challenge: challenge, code_challenge_method: 'S256', username: 'demo', password: 'demo', decision: 'allow',
    }).expect(302);
    const loc = new URL(login.get('Location'));
    assert.equal(loc.origin + loc.pathname, redirect);
    if (loc.searchParams.has('iss')) assert.equal(loc.searchParams.get('iss'), ALIAS);
    const tok = await request(t.app).post('/oauth/token').set(cdn).type('form').send({
      grant_type: 'authorization_code', code: loc.searchParams.get('code'), redirect_uri: redirect,
      client_id: 'demo-client', client_secret: 'demo-secret', code_verifier: verifier,
    }).expect(200);
    assert.equal(decode(tok.body.access_token).iss, ALIAS);
    assert.equal((await introspect(tok.body.access_token)).body.active, true);
  });
});
