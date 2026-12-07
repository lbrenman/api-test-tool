# API Test Tool

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/lbrenman/api-test-tool)
[![tests](https://github.com/lbrenman/api-test-tool/actions/workflows/newman.yml/badge.svg)](https://github.com/lbrenman/api-test-tool/actions/workflows/newman.yml)

One deployable app for testing an API platform or integration in both directions:

1. **Outgoing testing — a realistic mock target.** Your integration calls this tool. It serves seeded employees and products with every JSON type you need to parse, seven pagination styles side by side, error and latency injection, a shared file pool exposed over every common HTTP file protocol (and as an S3-compatible bucket), seven auth modes with a built-in OAuth 2.0 server, custom and required headers, outgoing webhooks, and a **webhook.site-style inspector** that captures anything sent to any other path. The same data is also served over SOAP, WebSocket, Server-Sent Events, GraphQL and OData.
2. **AI-facing mocks — for LLM connectors, MCP clients and agent platforms.** An OpenAI-compatible [mock LLM](#mock-llm-openai-compatible) (`/llm/v1`) that answers with vague text and random token usage, an [MCP server](#mcp-server) (`/mcp`) whose tools read and change the mock data, and an [A2A agent](#a2a-agent) (`/a2a`, A2A 1.0 and 0.3) that answers questions about the data as tasks. No real model is called, so the answers, costs and failures are under your control.
3. **Incoming testing — a contract tester.** Load the contract you implemented (OpenAPI 3.0, 3.1 or Swagger 2.0, WSDL 1.1 for SOAP, or AsyncAPI for WebSocket). The tool generates sample requests, calls your implementation through a server-side proxy, validates every response against the contract, and runs the whole contract with ID chaining and negative tests.

Contains:

* Admin web dashboard for configuring the server, re-seeding data, managing files, retrieving OpenAPI specs, inspecting incoming API calls and getting help with the system
* Operation web console to emulate a back office app for the business represented by the data, including full CRUD support of data via web forms
* OpenAPI Spec for use in your client application
* Postman collection for making calls to the server
* Employee and Product data exposed via configurable APIs to test authentication, pagination, errors, webhooks, file access
* The same data over SOAP, WebSocket, SSE, GraphQL, OData and an S3-compatible API, plus a mock LLM, an MCP server and an A2A agent built on it
* [Facade API sample](#facade-api-sample): an OpenAPI 3.0.1 experience API to build *in front of* this tool, with data-mapping instructions and **Acme Front Office**, a mobile-friendly web app that exercises it (the front-office counterpart to the Acme Back Office app)

Everything runs in one Node.js process on one port, with a vanilla-JS dashboard (no build step). It is host-agnostic: Codespaces, Docker, Fly.io, Render and Northflank are configured with environment variables.

Use cases:

* You need a reliable data source for an api demo
* You need to secure your API with OAuth2 and need an external OAuth2 server
* You are trying to learn how to implement some API feature such as pagination or header introspection
* You need an http file upload/download endpoint for a file based flow
* You need an S3 bucket to test an S3 connector, without an AWS account
* You need to experiment with advanced orchestration/aggregation functions such as data aggregation/join/deduplication and you need a data source (the [facade sample](#facade-api-sample) gives you a ready-made contract and mapping)
* You are debugging an http client call and need a web catcher to see what your platform is actually sending
* You are building or proxying LLM calls and need an OpenAI-compatible endpoint with predictable token usage, streaming and failures, without paying for a model
* You need an MCP server or an A2A agent to connect your agent platform, MCP gateway or A2A client to, with tools and tasks that work on real-looking data

![image](images/codespace.png)
![image](images/admin-web-dashboard.png)
![image](images/back-office.png)

---

## How it works

### Outgoing testing: the tool as a mock target

![Outgoing testing: your integration platform calls the tool. Every protocol runs through one shared pipeline (request ID, required headers, rate limit, auth, chaos) and serves one dataset; change events drive live feeds and webhooks, and the Inspector catches every other path.](images/outgoing-mock-target.svg)

### Incoming testing: the tool as a contract tester

![Incoming testing: load an OpenAPI, WSDL or AsyncAPI contract. An adapter builds sample requests, the shared core calls your platform's API through a server-side proxy, every response is validated against the contract, and runs are saved as JSON and HTML reports.](images/incoming-tester.svg)


## Contents

- [API Test Tool](#api-test-tool)
  - [How it works](#how-it-works)
    - [Outgoing testing: the tool as a mock target](#outgoing-testing-the-tool-as-a-mock-target)
    - [Incoming testing: the tool as a contract tester](#incoming-testing-the-tool-as-a-contract-tester)
  - [Contents](#contents)
  - [Quick start](#quick-start)
    - [GitHub Codespaces (fastest)](#github-codespaces-fastest)
    - [Local](#local)
    - [Docker](#docker)
  - [Features](#features)
  - [Configuration](#configuration)
  - [Route map](#route-map)
  - [Securing the dashboard and back office](#securing-the-dashboard-and-back-office)
  - [Authentication](#authentication)
    - [Settings profiles](#settings-profiles)
    - [Signed client assertions (private_key_jwt)](#signed-client-assertions-private_key_jwt)
    - [Client ID metadata documents (CIMD)](#client-id-metadata-documents-cimd)
    - [Mutual TLS and certificate-bound tokens](#mutual-tls-and-certificate-bound-tokens)
  - [Mock API conventions](#mock-api-conventions)
  - [Pagination](#pagination)
  - [Chaos: errors and latency](#chaos-errors-and-latency)
  - [Files](#files)
  - [SOAP services](#soap-services)
  - [WebSocket channels](#websocket-channels)
  - [Server-Sent Events](#server-sent-events)
  - [OData v4](#odata-v4)
  - [GraphQL](#graphql)
  - [Mock LLM (OpenAI-compatible)](#mock-llm-openai-compatible)
  - [MCP server](#mcp-server)
    - [Retail MCP server (/mcp/retail)](#retail-mcp-server-mcpretail)
    - [Tool access control (MCP)](#tool-access-control-mcp)
  - [A2A agent](#a2a-agent)
  - [S3-compatible API](#s3-compatible-api)
  - [Inspector](#inspector)
  - [Outgoing webhooks](#outgoing-webhooks)
  - [Observability: metrics and traces](#observability-metrics-and-traces)
  - [API tester walkthrough](#api-tester-walkthrough)
    - [SOAP services (WSDL)](#soap-services-wsdl)
    - [WebSocket APIs (AsyncAPI or a scenario)](#websocket-apis-asyncapi-or-a-scenario)
  - [Facade API sample](#facade-api-sample)
  - [Postman and Newman](#postman-and-newman)
  - [Deployment](#deployment)
    - [Fly.io](#flyio)
    - [Render](#render)
    - [Northflank](#northflank)
    - [Docker / any container host](#docker--any-container-host)
    - [Codespaces](#codespaces)
  - [Development](#development)
  - [Troubleshooting](#troubleshooting)
  - [License](#license)

---

## Quick start

### GitHub Codespaces (fastest)

Click the badge above. The devcontainer installs dependencies, starts the server, and makes port 3000 **public** so external systems (your API platform, webhooks, Postman) can reach it. The dashboard URL is printed in the terminal:

```
https://<codespace-name>-3000.app.github.dev/dashboard
```

Set an admin password before sharing the URL: put `ADMIN_PASSWORD=...` in `.env` (created from `.env.example` on first start) and restart with `pkill -f src/server.js; bash .devcontainer/start.sh`. See [Securing the dashboard and back office](#securing-the-dashboard-and-back-office). Server logs are in `/tmp/api-test-tool.log`.

### Local

```bash
git clone https://github.com/lbrenman/api-test-tool && cd api-test-tool
npm install
cp .env.example .env      # optional
npm start                 # http://localhost:3000/dashboard
```

Requires Node.js 22+.

### Docker

```bash
docker build -t api-test-tool .
docker run -p 3000:3000 -v att-data:/data -e ADMIN_PASSWORD=change-me api-test-tool
```

Fly.io, Render and Northflank are covered in [Deployment](#deployment).

---

## Features

| Area | What you get |
|---|---|
| **Data** | 250 employees and 500 products (configurable) with int, float, decimal-as-string, boolean, null, enum, UUID, date-only, timestamps, string arrays, object arrays, nested and free-form objects, and unicode text (accents, emoji, quotes, CJK). Deterministic Faker seed; departments and categories keep relational integrity. |
| **CRUD conventions** | 201 + `Location`, PUT full replace, PATCH as JSON Merge Patch, 204 on delete, `ETag` / `If-Match` (412) / `If-None-Match` (304), `Idempotency-Key` replay and 409 on reuse, `X-Request-Id` / `X-Correlation-Id`, RFC 9457 `problem+json` errors, 400/422 validation with field errors. |
| **Query** | `?fields=a,b.c`, `?field=value`, `?field[gte]=…` (eq, ne, gt, gte, lt, lte, in, nin, like, exists), `?q=` text search, `?sort=-a,b`. |
| **Pagination** | offset, page, cursor, keyset, RFC 8288 `Link`, HAL, and Google-style `pageToken`, each on its own path and all available at once. |
| **Dates** | One global format for every timestamp: ISO UTC, ISO with offset, epoch seconds, epoch ms, RFC 1123, or a custom dayjs pattern. Any of them is accepted on input. |
| **Chaos** | Error rate %, error types (any 4xx/5xx, `timeout`, `reset`, `malformed-json`, `truncated-body`, `empty-body`, `wrong-content-type`, `slow-drip`), latency range, per-route overrides, and deterministic forcing headers. |
| **Rate limiting** | A real per-client limiter with `RateLimit-*` headers and 429 + `Retry-After`. |
| **Headers** | Custom headers added to every response, and required request headers (with optional expected values) enforced on `/v1/*`. |
| **Auth** | `none`, `apikey` (header or query), `basic`, `bearer`, `jwt` (HS256/RS256, JWKS), `oauth2` (scopes), `hmac` (signed requests), `mtls` (client certificates on a second, mutual-TLS listener). |
| **Settings profiles** | Every mock API also under `/p/<profile>/…` with that profile's settings: one built-in profile per auth mode (`/p/hmac/v1/employees` is `/v1/employees` under `AUTH_MODE=hmac`) plus your own (auth, chaos, rate limit, headers, date format, protocol options). Several demos with different auth or chaos run side by side on one server without touching the global settings. |
| **Mutual TLS** | A built-in lab CA (no openssl needed) that issues client certificates as PEM or PKCS#12 (.p12) from the Auth page, with DNS, URI (e.g. `spiffe://…`), email and IP SANs. An optional mTLS listener (`MTLS_ENABLED`, port 8443) serves every protocol with a client certificate as the credential (`AUTH_MODE=mtls`, or the `/p/mtls` profile), and the OAuth server adds RFC 8705: `tls_client_auth`, `self_signed_tls_client_auth` and certificate-bound access tokens (`cnf.x5t#S256`). Your own CA can be trusted too. |
| **OAuth 2.0 server** | client_credentials, authorization_code + PKCE (login/consent page), refresh_token (rotating), introspection (RFC 7662), revocation (RFC 7009), RFC 8414 metadata, JWKS, dynamic client registration (RFC 7591, with RFC 7592 read/delete) for MCP clients and other self-registering apps: public or confidential clients, loopback and custom-scheme redirects, open or token-protected, and resource indicators (RFC 8707: a `resource` parameter is added to the token's audience). Client authentication by secret (Basic or body), signed client assertions (RFC 7523 `private_key_jwt` with the client's JWKS or `jwks_uri`, and `client_secret_jwt`), or client certificate (RFC 8705). Client ID metadata documents (CIMD): an https URL as `client_id`, as newer MCP clients use instead of registration, with editable documents hosted by the lab. |
| **Files** | One shared pool (local disk or S3-compatible) behind multipart, raw, base64-in-JSON, tus resumable, presigned URLs, range downloads (206) and chunked downloads. Sample CSV, XLSX, JSON, PNG, JPG, PDF, TXT, ZIP and a 10 MB binary are generated on seed. |
| **SOAP** | Mock SOAP 1.1 and 1.2 services (`EmployeeService`, `ProductService`) over the same data, with live WSDLs (document/literal, a SOAP 1.1 and a 1.2 binding). Get, List (paging, filters, text search, sort), Create, Update, Delete. Auth mode, chaos, rate limits and required headers apply as on `/v1`; errors are SOAP faults with field-level detail. Optional WS-Security UsernameToken (PasswordText and PasswordDigest) and SOAPAction checking. |
| **WebSocket** | Mock channels over the same data: `/ws/echo`, `/ws/rpc` (JSON-RPC 2.0: get/list employees, products, departments, categories) and `/ws/changes` (live created/updated/deleted events from any protocol), with an AsyncAPI 3.0 document. The upgrade goes through auth, rate limiting, required headers and chaos. Size limit (1009), idle timeout, keep-alive pings, and a live console in the dashboard. In-house RFC 6455 implementation, no dependency. |
| **Server-Sent Events** | `/sse/changes` (live change feed from any protocol, Last-Event-ID replay, `event: reset` on gaps), `/sse/ticks` (numbered, resumable) and `POST /sse/stream` (LLM-style token streaming, plain events or OpenAI chunk format with `[DONE]`). Heartbeats, `retry:`, stream chaos (`dropAfter`, `malformedAt`, `skipIds`), documented in `/openapi.json`, with a live viewer in the dashboard. The tester reads SSE responses for a time window. |
| **OData v4** | `/odata/v4` over the same data: service document, CSDL `$metadata`, `$filter` (comparison, logical, arithmetic, `in`, string/date/math functions, `any`/`all` lambdas, navigation paths), `$select`, `$expand` with nested options, `$orderby`, `$top`, `$skip`, `$count`, `$search`, server-driven paging with `@odata.nextLink` and `Prefer: odata.maxpagesize`, key/property/`$value`/navigation addressing, and create/update/delete with `@odata.bind`, `Prefer: return=…` and If-Match ETags. OData error format, `odata.metadata=none/minimal/full`, a query console in the dashboard. |
| **S3-compatible API** | The file pool as an S3 bucket at the base URL (path-style), whether files are stored locally or in S3: ListBuckets, HeadBucket, GetBucketLocation, ListObjects v1/v2 (prefix, delimiter, paging, `encoding-type=url`), Get/Head (Range, conditional headers, `response-*` overrides), Put (aws-chunked streaming, CRC32/SHA checksums, Content-MD5), Copy, Delete, DeleteObjects, multipart uploads and presigned URLs. Real AWS Signature V4 checks against a configurable access key, secret and region; S3 XML errors; works with the AWS SDKs, the AWS CLI, curl `--aws-sigv4` and Postman's AWS Signature auth. |
| **GraphQL** | `/graphql` over the same data: queries with offset pages and Relay connections (filters, sort, search), nested department/category/manager resolvers, CRUD mutations with merge-patch updates, and a live `changes` subscription over WebSocket (graphql-transport-ws). Field errors come back as HTTP 200 with partial data and `extensions.code`; auth, rate-limit and chaos errors keep their HTTP status. GraphQL-over-HTTP media types, introspection on/off, depth limit, injected field errors (`X-Force-GraphQL-Error`), SDL at `/graphql/schema.graphql`, GraphiQL in the browser and a query console in the dashboard. |
| **Mock LLM** | An OpenAI-compatible API at `/llm/v1` for testing LLM connectors, proxies and cost tracking without a real model: `chat/completions` answers with vague, plausible prose (or JSON for `response_format`, or tool calls generated from each tool's JSON Schema) and reports `usage` with prompt tokens estimated from the request and a random number of completion tokens; `max_tokens` cuts with `finish_reason: "length"`, `reasoning_effort` adds reasoning tokens, `seed` makes it repeatable. Streaming (`chat.completion.chunk`, usage chunk, `[DONE]`) with stream chaos (`X-Force-Stream-Drop`, `X-Force-Stream-Error`), `embeddings` (deterministic unit vectors), `models`, OpenAI-shaped errors and `x-ratelimit-*` headers. Auth mode, chaos, rate limits and required headers apply as on `/v1`. |
| **MCP server** | A mock MCP server at `/mcp` (Streamable HTTP) for MCP clients, agent platforms and MCP gateways. 22 tools that search, read and change the same employees, products, departments, categories and files (structured output, annotations, tool errors as `isError`), resources (`att://…`, templates, subscriptions), prompts and completions. Dual-era: protocol **2026-07-28** (stateless; `_meta` version and capabilities, `MCP-Protocol-Version` / `Mcp-Method` / `Mcp-Name` / `Mcp-Param-*` header checks with -32020, `server/discover`, `subscriptions/listen`, `resultType`, `ttlMs`/`cacheScope`) and **2025-11-25 / 2025-06-18 / 2025-03-26** clients (initialize, `Mcp-Session-Id`, GET stream, DELETE). JSON or SSE responses with progress notifications, MCP chaos (`X-Force-MCP-Error`), RFC 9728 protected resource metadata so OAuth-capable clients find the built-in OAuth server, and a console in the dashboard. |
| **Retail MCP server** | A second MCP server at `/mcp/retail` (`mcp-retail-server` 0.1.0) for gateway and proxy demos: six customer-service tools (track and cancel orders, product availability over the same products, return and shipping policies, a support ticket), policy resources, order and product templates and prompts. Open by default (`MCP_RETAIL_AUTH`), so a gateway in front visibly adds the security; orders are canned so many people can share them. See [Retail MCP server](#retail-mcp-server-mcpretail). |
| **MCP tool access control** | Which agent may call which MCP tool, as a reference for what a gateway in front of an MCP server enforces. Off by default (`MCP_TOOL_ACL`); on, every MCP request needs a base scope (`mcp:access`) and each `tools/call` the scope `tool:<name>` in the caller's JWT: a missing tool scope is a tool error (visible but denied), a missing base scope is 403 for everything (suspended). A one-click demo (`/p/tool-acl`, three agents as OAuth clients), a grant matrix, a try-it with real tokens and a live decision log on the dashboard's **Tool access** page. |
| **A2A agent** | A mock [Agent2Agent](https://a2a-protocol.org) agent that answers plain-language questions about the same employees, products, departments and categories ("Who works in Engineering at level L5?", "products under $50 in stock", "how many employees?") and can change the data, with rule-based matching (no LLM, so answers repeat). A2A **1.0** over JSON-RPC and HTTP+JSON, and **0.3** for older clients; Agent Card at `/.well-known/agent-card.json` with skills and security schemes that follow the auth mode. Tasks go SUBMITTED → WORKING → COMPLETED with streamed `answer` (text) and `data` (JSON) artifacts; FAILED, REJECTED and INPUT_REQUIRED (delete confirmations) happen naturally. SendMessage (blocking or return-immediately), streaming, GetTask, ListTasks, CancelTask, SubscribeToTask, push notifications, the extended Agent Card, A2A error codes and chaos (`X-Force-A2A-Error`). |
| **Outgoing webhooks** | Any number of webhooks that POST `{event, resource, resourceId, href, …}` to your URL when an employee, product, department or category is created, updated or deleted, or a file is uploaded, downloaded or deleted, through any protocol. Per webhook: resources, events, optional record data, HMAC signing secret and extra headers. Stored in the database (they survive restarts); every delivery is logged with the response, with Test and Resend buttons. |
| **Inspector** | Catch-all capture with the actual path, live stream (SSE), detected auth (Basic user, decoded JWT, API keys), pretty bodies and multipart parts, copy as curl, replay, auto-forward, configurable responses and path rules. |
| **Observability** | The tool reports on itself to an external dashboard. `/metrics` serves Prometheus text (request duration histogram by protocol, route, method, status and settings profile; in-flight requests; chaos injections; data changes; file events; webhook deliveries; OAuth tokens issued; open WebSockets, MCP sessions and A2A tasks; CPU, memory, heap and event-loop delay) for Fly.io, Prometheus or Grafana to scrape. With `OTEL_EXPORTER_OTLP_ENDPOINT` set, the same metrics and one trace span per API request (joining the caller's trace through W3C `traceparent`, tagged with `X-Request-Id` so it lines up with the Inspector) are pushed, with an access log per API request linked to its trace, over OTLP/HTTP (protobuf or JSON) to Grafana Cloud, Honeycomb, New Relic, Datadog, SigNoz, Jaeger or an OpenTelemetry Collector. In-house exporter, no SDK dependency. |
| **Generated OpenAPI** | Two OAS 3.1 specs, regenerated from the live settings. **Mock Data API** (`/openapi.json`, `/openapi.yaml`) is for integrations: `/v1` resources, every pagination path, the file endpoints, the SSE streams, the mock LLM and the OAuth token endpoint, reflecting the server URL, date format, auth scheme, required headers and chaos headers. **Admin API** (`/admin/api/openapi.json`, `.yaml`, password protected) is for operators and scripts: settings, seeding, files, OAuth clients, inspector, tester, `/health`, `/ready` and `/metrics`. Swagger UI at `/docs` shows both (`/docs?spec=admin` for the admin spec). |
| **API tester** | Upload, paste or URL load for OAS 3.0, 3.1 and Swagger 2.0 (REST), WSDL 1.1 (SOAP 1.1/1.2, with XSD validation and WS-Security) and AsyncAPI 2.x/3.0 (WebSocket, with message validation, correlation and scripted scenarios). Spec lint, per-operation "try it" with generated samples that honour `pattern`/`format`/`enum`/limits, auth profiles (none, API key, Basic, Bearer, OAuth2 client credentials), response validation, run-all contract mode with ID chaining and negative tests, run history, and JSON and HTML reports. "Mock from spec" serves a spec's examples from this tool. |
| **Back office app** | `/app` is a business-style app over the mock data, for demos and non-technical viewers: KPIs (headcount, payroll, stock value, stock health), charts, searchable and sortable lists, record pages with related records, and forms to create, edit and delete employees, products, departments and categories. It reads and writes the same data as `/v1` but through its own backend (`/admin/api/app/*`), so the `/v1` auth mode, chaos, rate limits and required headers never break it. Uses the dashboard password. |
| **Facade API sample** | [`facade/`](facade/): a ready-made contract for an orchestration layer your platform builds in front of this tool. Six operations (people directory search, person 360° profile, idempotent new-hire onboarding, team list, department team snapshot, storefront catalog search), each combining one or more `/v1` calls into one business object; an OpenAPI 3.0.1 spec with examples, `DATA_MAPPING.md` (backend calls, field mappings, aggregation rules, error mapping), and **Acme Front Office** (Experience console), a single-file, mobile-friendly web app with demo mode, a settings tab for credentials (API key, Bearer, Basic, OAuth2 client credentials), a Trace tab showing every request and response with headers and payloads, and built-in help. |
| **Dashboard** | Overview, Settings (with source badges and resets), Data, Inspector, Files, Auth, Chaos, Headers, Protocols (SOAP services, WebSocket channels, SSE streams, GraphQL, OData, the mock LLM, the MCP server, the A2A agent and the S3 API, one tab each: endpoints, settings, a SOAP try-it panel, a live WebSocket console, a live SSE viewer, a chat console, MCP and A2A consoles and query consoles), OpenAPI, API Tester, and About & Help (what each page does, quick starts, reserved paths, handy headers). Every page has a "? Help" link, and every main component has a **"?" guide** (hover, focus or tap) with numbered steps for using it in your integration or tests and copy-ready curl commands. The curls use the resolved base URL, the auth mode that is active right now (from `AUTH_MODE` or a dashboard override — the guides never change it), and any required request headers; in `jwt`/`oauth2` mode they fetch a token first, and in `hmac` mode they sign the request with `openssl`. The tester's **Try it → Request** tab adds "Copy as curl" for the exact call it sent. Responsive, with light and dark themes. |

---

## Configuration

Environment variables set the **defaults**. Changes made in the dashboard are saved in the database as **overrides** and take effect immediately, without a restart. **Reset to env defaults** removes overrides for one setting, one section, or everything. Every setting shows a source badge: `default`, `env` or `override`.

Settings marked **restart** can only be set through the environment.

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `3000` | restart |
| `PUBLIC_BASE_URL` | auto | Auto-detect order: this value, then Codespaces (`CODESPACE_NAME` + `GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN`), then Fly (`FLY_APP_NAME`.fly.dev), then Render (`RENDER_EXTERNAL_URL`), then `X-Forwarded-*` headers. Used in `Location`, links, OpenAPI `servers` and presigned URLs. |
| `PUBLIC_BASE_URL_ALIASES` | blank | More public URLs for the same server, comma separated, e.g. a temporary CDN name for an event. A request whose `X-Public-Host` (for an edge that rewrites `Host`, such as CloudFront), `X-Forwarded-Host` or `Host` names a listed host sees that URL as its base URL and OAuth issuer, so metadata, redirects and links match the name the client used. Tokens issued under any listed name (or the main URL) are accepted under all of them; remove an alias to stop its tokens working. Unlisted names are ignored. |
| `ADMIN_PASSWORD` | — | restart. Protects `/dashboard` and `/admin/api/*` with a session cookie, plus HTTP Basic (any username) for scripts. **Set it on any public deployment.** A warning is logged when it is empty. |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, `error` |
| `CORS_ORIGINS` | `*` | Comma list of origins, or `*` |
| `DB_DRIVER` | `sqlite` | restart. `sqlite` or `postgres` |
| `SQLITE_PATH` | `./data/app.db` | restart |
| `DATABASE_URL` | — | restart. Postgres or Neon (SSL is enabled automatically for Neon and `sslmode=require`) |
| `FILE_STORE` | `local` | restart. `local` or `s3` |
| `FILE_DIR` | `./data/files` | restart |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE` | — | restart. Any S3-compatible service (AWS, R2, Tigris, MinIO) |
| `S3_PREFIX` | `files/` | restart. Object key prefix, so several instances can share a bucket |
| `MAX_FILE_SIZE_MB` | `100` | Enforced on every upload path (413 `problem+json`) |
| `SEED_ON_START` | `if-empty` | `always`, `if-empty`, `never` |
| `SEED_EMPLOYEES` / `SEED_PRODUCTS` | `250` / `500` | |
| `SEED_RANDOM_SEED` | `42` | The same seed always produces the same data |
| `SEED_SAMPLE_FILES` | `true` | Generate sample files on seed |
| `DATE_FORMAT` | `iso` | `iso`, `iso-offset`, `epoch-s`, `epoch-ms`, `rfc1123`, `custom` |
| `DATE_FORMAT_PATTERN` | `YYYY-MM-DD HH:mm:ss` | dayjs tokens, used by `custom` |
| `DATE_TZ_OFFSET` | `+00:00` | Used by `iso-offset` and `custom` |
| `AUTH_MODE` | `none` | `none`, `apikey`, `basic`, `bearer`, `jwt`, `oauth2`, `hmac`, `mtls` (client certificate on the mTLS listener) |
| `API_KEY`, `API_KEY_NAME`, `API_KEY_IN` | `demo-key`, `X-API-Key`, `header` | `API_KEY_IN` is `header` or `query` |
| `BASIC_USER` / `BASIC_PASS` | `demo` / `demo` | |
| `BEARER_TOKEN` | `demo-token` | |
| `JWT_ALG` | `RS256` | `RS256` or `HS256` |
| `JWT_SECRET` | generated | HS256 secret; generated once and stored if empty |
| `JWT_PRIVATE_KEY` | generated | RS256 PEM (`\n` escapes accepted); generated once and stored if empty. The public key is served at `/.well-known/jwks.json`. |
| `JWT_ISSUER` / `JWT_AUDIENCE` | base URL / `api-test-tool` | |
| `HMAC_KEY_ID` / `HMAC_SECRET` | `demo` / `demo-hmac` | |
| `HMAC_MAX_SKEW_SECONDS` | `300` | |
| `MTLS_ALLOWED_SUBJECTS` | — | `AUTH_MODE=mtls`: accepted certificates, as common names or SAN values (DNS, URI such as `spiffe://lab/agent`, email), comma separated. Blank = any certificate a trusted CA issued |
| `MTLS_ENABLED` | `false` | Run the mutual-TLS listener (restart). Needed for `AUTH_MODE=mtls`, OAuth client certificate authentication and certificate-bound tokens (RFC 8705) |
| `MTLS_PORT` | `8443` | Port of the mTLS listener (restart) |
| `MTLS_PUBLIC_URL` | — | Public URL of the mTLS listener for links and the OAuth metadata (blank = `https://<public host>:<MTLS_PORT>`) |
| `MTLS_CERT_FILE` / `MTLS_KEY_FILE` | — | PEM certificate (chain) and key the listener presents (restart). Blank = one the lab CA issues for the public host name and localhost |
| `MTLS_TRUSTED_CAS` | — | More CA certificates (PEM) whose client certificates are trusted besides the lab CA, e.g. your platform's own CA (restart) |
| `OAUTH_CLIENTS` | `demo-client:demo-secret:read write` | `id:secret:scopes;…`. More clients can be added in the dashboard. |
| `OAUTH_USERS` | `demo:demo` | Users for the authorization_code login page: `user:password[:roles[:attributes]];…`, e.g. `alice:alice:admin,buyer:region=EMEA,tier=gold`. More on the Auth page. |
| `OAUTH_ROLES_CLAIM` | `realm_access.roles` | Where a user's roles go in the token: dotted claim paths, comma separated (`realm_access.roles` = Keycloak style; `realm_access.roles,roles` writes both) |
| `OAUTH_EXTERNAL_RESOURCES` | — | Resource indicators (RFC 8707) on other hosts that tokens may be issued for: absolute URLs, comma separated, each covering the paths below it (e.g. an MCP gateway in front of an MCP server that signs in here). Blank = only resources on this server |
| `OAUTH_LOGIN_LABELS` | — | Labels for the login page by redirect URI: `<redirect URI>=<label>\|<username>` entries separated by `;`, each URI also covering paths below it. The match sets the page title and heading and prefills the username. Blank = no labels |
| `OAUTH_TOKEN_TTL` / `OAUTH_REFRESH_TTL` | `3600` / `86400` | seconds |
| `OAUTH_REGISTRATION` | `open` | Dynamic client registration at `/oauth/register`: `open`, `token` (needs `OAUTH_REGISTRATION_TOKEN`) or `off` |
| `OAUTH_REGISTRATION_TOKEN` | | Initial access token clients send as `Authorization: Bearer …` when `OAUTH_REGISTRATION=token` |
| `OAUTH_REGISTRATION_SCOPES` | `read write` | Scopes a registered client may ask for |
| `OAUTH_REGISTRATION_MAX` | `500` | Registered clients kept; at the limit the oldest never-used registration makes room, and registration is refused only when all have been used |
| `OAUTH_REGISTRATION_GRANTS` | `authorization_code refresh_token client_credentials` | Grants an **open** registration may ask for. With `client_credentials` (the default) machine clients can register themselves, and anyone who finds `/oauth/register` can mint tokens without a user signing in; set `authorization_code refresh_token` to lock that down. `token` mode allows every grant |
| `OAUTH_REGISTRATION_RATE` | `20` | Open registrations per client IP per hour (0 = no limit); 429 + `Retry-After` beyond it |
| `OAUTH_REGISTRATION_TTL_DAYS` | `30` | Registered clients that obtain no token for this many days are deleted (0 = keep forever) |
| `OAUTH_CIMD` | `true` | Accept client ID metadata documents (CIMD): an https URL as `client_id`, whose JSON metadata the server fetches instead of a registration (MCP clients). The lab hosts editable documents at `/oauth/client-metadata/<name>.json`. With `OAUTH_REGISTRATION=off` a client has to use CIMD |
| `OAUTH_FETCH_PRIVATE` | `false` | Let the OAuth server fetch client documents (a client's `jwks_uri`, CIMD client metadata) from private, loopback and link-local addresses and over plain http. Keep it off on a public server |
| `ERROR_RATE` | `0` | 0–100 % |
| `ERROR_TYPES` | `500,503` | See [Chaos](#chaos-errors-and-latency) |
| `LATENCY_MIN_MS` / `LATENCY_MAX_MS` | `0` / `0` | |
| `CHAOS_TIMEOUT_SECONDS` | `0` | How long `timeout` hangs before dropping the socket (0 = until the client gives up, max 600) |
| `CHAOS_SLOW_DRIP_MS` | `250` | Delay between `slow-drip` chunks |
| `CHAOS_ROUTE_OVERRIDES` | — | JSON, e.g. `[{"path":"/v1/products","errorRate":50,"errorTypes":"503,timeout"}]` |
| `RATE_LIMIT_RPM` | `0` (off) | Per client IP + credential |
| `RESPONSE_HEADERS` | — | `Name:Value;Name2:Value2`, added to every response |
| `REQUIRED_HEADERS` | — | `Name,Name2=expected`. 400 on `/v1/*` (a fault on `/soap`) when missing or wrong |
| `SOAP_ENABLED` | `true` | Serve the mock SOAP services under `/soap` |
| `SOAP_WSSE` | `off` | WS-Security UsernameToken: `off`, `optional` (checked when present) or `required`. Uses `BASIC_USER` / `BASIC_PASS`; independent of `AUTH_MODE` |
| `SOAP_ACTION_CHECK` | `lenient` | `lenient` (a wrong SOAPAction is a fault, a missing one is fine), `strict` (must be present and right) or `off` |
| `WS_ENABLED` | `true` | Serve the mock WebSocket channels under `/ws` |
| `WS_MAX_MESSAGE_KB` | `1024` | Larger messages close the connection with 1009 |
| `WS_IDLE_TIMEOUT_SECONDS` | `0` | Close connections that send nothing for this long (1001); 0 = never |
| `WS_PING_INTERVAL_SECONDS` | `30` | Server keep-alive pings; a connection that misses a pong is dropped; 0 = off |
| `ODATA_ENABLED` | `true` | Serve the OData v4 service at `/odata/v4` |
| `ODATA_MAX_PAGE_SIZE` | `100` | Server-driven page size; longer results get `@odata.nextLink` (1–1000) |
| `S3_API_ENABLED` | `true` | Serve the file pool as an S3-compatible API at the base URL (path-style `/<bucket>/<key>`) |
| `S3_API_BUCKET` | `files` | Bucket name S3 clients use (3–63 lowercase letters, digits, dots, hyphens; not a reserved path) |
| `S3_API_REGION` | `us-east-1` | Region S3 clients must sign with |
| `S3_API_ACCESS_KEY_ID` / `S3_API_SECRET_ACCESS_KEY` | `demo-access-key` / `demo-secret-key` | Credentials S3 clients sign with (AWS Signature V4). Not the `S3_*` storage settings. |
| `GRAPHQL_ENABLED` | `true` | Serve the GraphQL mock at `/graphql` |
| `GRAPHQL_INTROSPECTION` | `true` | Allow `__schema` / `__type` queries (the SDL file stays available) |
| `GRAPHQL_MAX_DEPTH` | `10` | Reject operations nested deeper than this (introspection fields not counted); 0 = no limit |
| `SSE_ENABLED` | `true` | Serve the SSE streams under `/sse` |
| `SSE_HEARTBEAT_SECONDS` | `15` | Comment heartbeat interval; 0 = off |
| `SSE_RETRY_MS` | `3000` | `retry:` sent at the start of every stream |
| `SSE_REPLAY_BUFFER` | `500` | Change events kept for Last-Event-ID resume |
| `SSE_TICK_INTERVAL_MS` | `1000` | Default `/sse/ticks` interval |
| `LLM_ENABLED` | `true` | Serve the OpenAI-compatible mock LLM at `/llm/v1` |
| `LLM_MODELS` | `mock-chat-large,mock-chat-small,mock-reasoning,mock-embed-small` | Model ids returned by `/llm/v1/models` |
| `LLM_REQUIRE_KNOWN_MODEL` | `false` | Reject other model names with 404 `model_not_found` (off = any name is accepted and echoed) |
| `LLM_COMPLETION_TOKENS_MIN` / `LLM_COMPLETION_TOKENS_MAX` | `20` / `300` | Range of completion tokens in a random answer |
| `LLM_STREAM_DELAY_MS` | `25` | Delay between streamed chunks |
| `LLM_TOOL_CALL_RATE` | `50` | Percent of `tool_choice: "auto"` requests with tools answered with a tool call |
| `MCP_ENABLED` | `true` | Serve the mock MCP server at `/mcp` |
| `MCP_ALLOW_WRITES` | `true` | Offer the create/update/delete tools (off = read-only; open streams get `tools/list_changed`) |
| `MCP_RESPONSE_MODE` | `auto` | `auto` (JSON; SSE when a `tools/call` carries a progressToken), `json` or `sse` |
| `MCP_VALIDATE_HEADERS` | `true` | 2026-07-28 requests must carry `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name`, `Mcp-Param-*` matching the body (400, -32020) and an `Accept` with both media types |
| `MCP_LEGACY` | `true` | Also serve clients that `initialize` (2025-11-25, 2025-06-18, 2025-03-26); off = 2026-07-28 only |
| `MCP_SESSION_TTL_MINUTES` | `30` | Idle legacy sessions are dropped after this long |
| `MCP_KEEPALIVE_SECONDS` | `15` | Keep-alive comment interval on open notification streams; 0 = off |
| `MCP_TOOLS` | (blank) | Tools the server offers, comma separated; blank = all. Others are left out of `tools/list` and are unknown to `tools/call` |
| `MCP_RETAIL_ENABLED` | `true` | Serve the retail MCP server (`mcp-retail-server`) at `/mcp/retail`. See [Retail MCP server](#retail-mcp-server-mcpretail) |
| `MCP_RETAIL_AUTH` | `none` | Authentication on `/mcp/retail`: `none` = open whatever `AUTH_MODE` is (a gateway in front adds the security); `lab` = follows `AUTH_MODE` like every other API |
| `MCP_TOOL_ACL` | `false` | Tool access control: every MCP request needs `MCP_TOOL_ACL_BASE_SCOPE` and each `tools/call` the scope `tool:<name>` (or `tool:*`) in the caller's JWT. See [Tool access control](#tool-access-control-mcp) |
| `MCP_TOOL_ACL_BASE_SCOPE` | `mcp:access` | With tool access control on: the scope every MCP request needs (403 `insufficient_scope` without it); blank = none |
| `A2A_ENABLED` | `true` | Serve the mock A2A agent at `/a2a` and its Agent Card at `/.well-known/agent-card.json` |
| `A2A_ALLOW_WRITES` | `true` | Let the agent change data; off = change requests end `TASK_STATE_REJECTED` |
| `A2A_LEGACY` | `true` | Also speak A2A 0.3 (no `A2A-Version` header, or `/a2a/v0.3`); off = 1.0 only |
| `A2A_WORK_MS` | `1200` | How long a task takes from WORKING to COMPLETED |
| `A2A_TASK_RETENTION` | `500` | Tasks kept in memory for GetTask / ListTasks (lost on restart) |
| `WEBHOOKS_ENABLED` | `true` | Send the outgoing webhooks (off pauses them all; definitions are kept) |
| `WEBHOOK_TIMEOUT_MS` | `10000` | How long a delivery waits for the receiver (100–60000) |
| `WEBHOOK_DELIVERY_RETENTION` | `200` | Deliveries kept in the log, all webhooks together (10–10000) |
| `METRICS_ENABLED` | `true` | Serve request, activity and process metrics in Prometheus text format at `/metrics` (off = 404). See [Observability](#observability-metrics-and-traces) |
| `METRICS_TOKEN` | — | When set, `/metrics` needs `Authorization: Bearer <token>` (Fly.io's built-in scraper can't send one) |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | — | OTLP/HTTP base URL of an OpenTelemetry backend or collector; traces go to `<endpoint>/v1/traces`, metrics to `<endpoint>/v1/metrics`. Blank = no export |
| `OTEL_EXPORTER_OTLP_HEADERS` | — | Headers for every export, `key=value,key2=value2` with percent-encoded values (e.g. `Authorization=Basic%20…`, `x-honeycomb-team=…`) |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/protobuf` | `http/protobuf` or `http/json`. gRPC isn't built in; put an OpenTelemetry Collector in between if a backend needs it |
| `OTEL_SERVICE_NAME` | — | `service.name` on everything exported (blank = `service.name` from `OTEL_RESOURCE_ATTRIBUTES`, else `api-test-tool`) |
| `OTEL_RESOURCE_ATTRIBUTES` | — | Extra resource attributes, e.g. `deployment.environment.name=lab,team=integration` |
| `OTEL_TRACES_EXPORTER` / `OTEL_METRICS_EXPORTER` / `OTEL_LOGS_EXPORTER` | `otlp` / `otlp` / `otlp` | `none` turns that signal's export off (`/metrics` keeps working). Logs = access logs plus the tool's own log lines at `LOG_LEVEL`; set `OTEL_LOGS_EXPORTER=none` for a traces-only backend such as Jaeger |
| `TELEMETRY_ACCESS_LOGS` | `all` | Access-log records for API requests, each linked to its trace span: `all`, `errors` (4xx, 5xx and dropped connections only, to keep log ingest down) or `none` |
| `OTEL_TRACES_SAMPLER_ARG` | `1` | Share of requests traced (0–1); a request with a `traceparent` header follows the caller's sampled flag |
| `OTEL_METRIC_EXPORT_INTERVAL` | `60000` | Milliseconds between metric exports (1000–3600000) |
| `OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE` | `cumulative` | How exported counters and histograms count: `cumulative` (totals; Grafana Cloud and other Prometheus-style backends), `delta` (change since the last export; New Relic and Datadog prefer it), or `lowmemory` (delta except CPU time). `/metrics` is always cumulative |
| `INSPECTOR_RETENTION` | `500` | Captures kept |
| `INSPECTOR_LOG_ALL` | `true` | Also record `/v1/*`, `/soap/*`, `/ws/*` (upgrades), `/sse/*`, `/graphql`, `/odata/*`, `/llm/*`, `/mcp`, `/a2a/*`, S3 API and `/oauth/*` calls (with their real responses). Toggle with **Record API calls** on the Inspector page. |
| `INSPECTOR_RESPONSE_STATUS`, `INSPECTOR_RESPONSE_CONTENT_TYPE`, `INSPECTOR_RESPONSE_BODY`, `INSPECTOR_RESPONSE_HEADERS`, `INSPECTOR_RESPONSE_DELAY_MS` | `200`, `application/json`, receipt, —, `0` | Default catch-all response |
| `INSPECTOR_RULES` | — | JSON path rules (first match wins) |
| `INSPECTOR_FORWARD_ENABLED` / `INSPECTOR_FORWARD_URL` | `false` / — | Auto-forward captures |

`.env.example` documents every variable. `src/server.js` loads `.env` when present, and real environment variables win.

---

## Route map

These prefixes are reserved: `/v1`, `/soap`, `/ws`, `/sse`, `/graphql`, `/odata`, `/llm`, `/mcp`, `/a2a`, the S3 bucket name (`/files` by default), `/p` (settings profiles), `/oauth`, `/.well-known`, `/admin`, `/dashboard`, `/app`, `/docs`, `/openapi.json`, `/openapi.yaml`, `/samples`, `/health`, `/ready`, `/metrics`, and `GET /` (which redirects to the dashboard; a request signed with AWS Signature V4 to `/` is the S3 API's ListBuckets). **Every other path, and every method, is captured by the inspector.** Calls to `/v1`, `/soap`, `/ws` (the upgrade), `/sse`, `/graphql`, `/odata`, `/llm`, `/mcp`, `/a2a`, the S3 API and `/oauth` are recorded there too (unless `INSPECTOR_LOG_ALL=false`); the dashboard, admin API, docs and health probes never are.

| Path | Purpose |
|---|---|
| `GET /health` | Liveness, version, the running commit (`commit`), uptime, DB and file-store checks, settings summary (no secrets), data counts |
| `GET /ready` | Readiness |
| `GET /metrics` | Request, activity and process metrics in Prometheus text format (`METRICS_ENABLED`; Bearer `METRICS_TOKEN` when set). See [Observability](#observability-metrics-and-traces) |
| `GET /openapi.json`, `GET /openapi.yaml` | Live OpenAPI 3.1 for the **mock data API** (`/v1`, `/oauth/token`). Import this into integrations. |
| `GET /admin/api/openapi.json`, `GET /admin/api/openapi.yaml` | Live OpenAPI 3.1 for the **admin API** (`/admin/api/*`, `/health`, `/ready`). Password protected. |
| `GET /docs` | Swagger UI with a tab per spec: mock data API (OAuth2 + PKCE pre-configured for `demo-client`) and admin API (`?spec=admin`, needs dashboard sign-in) |
| `/v1/employees`, `/v1/products`, `/v1/departments`, `/v1/categories` | Full CRUD (`/{id}` for items); lists use offset pagination |
| `GET /v1/departments/{id}/employees`, `GET /v1/categories/{id}/products` | Nested collections |
| `GET /v1/p/{scheme}/{resource}` | Pagination variants: `offset`, `page`, `cursor`, `keyset`, `link`, `hal`, `token` |
| `/v1/files/…` | File protocols (see [Files](#files)) |
| `GET /soap` | SOAP service list (JSON) |
| `GET /soap/{Service}?wsdl` (or `/soap/{Service}.wsdl`) | WSDL for `EmployeeService` or `ProductService`; always open |
| `POST /soap/{Service}` | SOAP 1.1 / 1.2 requests (see [SOAP services](#soap-services)) |
| `GET /ws`, `GET /ws/asyncapi.json` | WebSocket channel list and AsyncAPI 3.0 document (open) |
| `GET /ws/{echo\|rpc\|changes}` (upgrade) | Mock WebSocket channels (see [WebSocket channels](#websocket-channels)) |
| `GET /sse`, `GET /sse/changes`, `GET /sse/ticks`, `POST /sse/stream` | Server-Sent Events streams (see [Server-Sent Events](#server-sent-events)) |
| `GET /odata/v4`, `GET /odata/v4/$metadata` | OData service document and CSDL (open) |
| `/odata/v4/{Employees\|Products\|Departments\|Categories}…` | OData v4 queries and writes (see [OData v4](#odata-v4)) |
| `GET /graphql/schema.graphql` | GraphQL SDL (open) |
| `POST /graphql`, `GET /graphql?query=`, `GET /graphql` (upgrade) | GraphQL queries, mutations and subscriptions; GraphiQL in a browser (see [GraphQL](#graphql)) |
| `GET /llm` | Mock LLM summary: base URL, models, token range (open) |
| `/llm/v1/chat/completions`, `/llm/v1/embeddings`, `/llm/v1/models` | OpenAI-compatible mock LLM (see [Mock LLM](#mock-llm-openai-compatible)) |
| `POST /mcp` (and `GET`/`DELETE /mcp` with a legacy session) | Mock MCP server (see [MCP server](#mcp-server)) |
| `POST /mcp/retail` (and `GET`/`DELETE` with a legacy session) | Retail customer-service MCP server, open by default (see [Retail MCP server](#retail-mcp-server-mcpretail)) |
| `GET /.well-known/oauth-protected-resource/mcp` | Protected resource metadata (RFC 9728) for `/mcp` |
| `POST /p/tool-acl/mcp` | The tool access control demo's MCP endpoint (see [Tool access control](#tool-access-control-mcp)); `/admin/api/tool-acl` sets it up |
| `GET /.well-known/agent-card.json` (also `/a2a/.well-known/agent-card.json`; 0.3 card at `/a2a/v0.3/.well-known/agent-card.json`) | A2A Agent Card (open) |
| `POST /a2a`, `/a2a/rest/…`, `POST /a2a/v0.3` | Mock A2A agent: JSON-RPC 1.0 and 0.3, HTTP+JSON 1.0 (see [A2A agent](#a2a-agent)) |
| `/{bucket}`, `/{bucket}/{key}` (bucket `files` by default), signed `GET /` | S3-compatible API over the file pool (see [S3-compatible API](#s3-compatible-api)) |
| `/oauth/token`, `/oauth/authorize`, `/oauth/introspect`, `/oauth/revoke` | OAuth 2.0 server |
| `GET /oauth/client-metadata/{name}.json` | Client ID metadata documents the lab hosts (CIMD; `demo` is built in) |
| `/p/{profile}/…` | Any mock API path above with a settings profile's settings (see [Settings profiles](#settings-profiles)) |
| `https://<host>:8443/…` (with `MTLS_ENABLED`) | The mTLS listener: the same routes, with a client certificate (see [Mutual TLS](#mutual-tls-and-certificate-bound-tokens)) |
| `POST /oauth/register`, `GET`/`DELETE /oauth/register/{clientId}` | Dynamic client registration (RFC 7591) and its management (RFC 7592) |
| `/.well-known/oauth-authorization-server`, `/.well-known/openid-configuration`, `/.well-known/jwks.json` | Discovery and JWKS |
| `/samples/*` | Bundled specs (handy for the tester's URL loader) |
| `/dashboard`, `/admin/api/*` | Dashboard and its API (password protected; described by `/admin/api/openapi.json`) |
| `/admin/api/tester/*` | API tester backend |
| `/app/` | Back office app (business view of the mock data; dashboard password) |
| `/admin/api/app/*` | Back office app backend: KPIs, lookups, record search and CRUD |
| anything else | Inspector catch-all |

---

## Securing the dashboard and back office

Out of the box `ADMIN_PASSWORD` is blank, so the dashboard and the back office app are open to anyone who can reach the URL (the server logs a warning at startup). Set one password to lock both.

**What `ADMIN_PASSWORD` protects**

| Path | With a password set |
|---|---|
| `/dashboard` | Redirects to `/dashboard/login` until you sign in |
| `/app` (back office) | The page shell loads, but it shows its own sign-in screen; all of its data comes from `/admin/api/app/*`, which is protected |
| `/admin/api/*` | 401 problem+json without a session cookie or Basic credentials |
| `/docs?spec=admin` | Asks you to sign in to the dashboard first |

**What it does not touch:** the mock APIs your platform calls (`/v1`, SOAP, WebSocket, SSE, GraphQL, OData, `/llm`, `/mcp`, `/a2a`) follow `AUTH_MODE` instead (see [Authentication](#authentication)), the S3 API uses its own keys, and `/health`, `/ready`, `/openapi.json`, `/docs`, OAuth and well-known endpoints stay open. The Inspector catch-all also keeps accepting calls, since that is its job; viewing what it captured goes through `/admin/api` and needs the password.

Signing in sets a signed, HttpOnly `att_admin` session cookie valid for 7 days. Scripts can use HTTP Basic instead, with any username:

```bash
curl -s -u "admin:$ADMIN_PASSWORD" "$B/admin/api/settings"
```

**Setting it**

`ADMIN_PASSWORD` is read from the environment at startup and needs a restart to change. It is env-only: the dashboard cannot show or override it, so a dashboard setting can never lock you out.

- Codespaces and local: put it in `.env` (the start script creates `.env` from `.env.example` on first start), then restart.
  ```bash
  # .env
  ADMIN_PASSWORD=something-long-and-random
  ```
  ```bash
  pkill -f src/server.js; bash .devcontainer/start.sh     # Codespaces
  npm start                                                # local
  ```
- Fly.io: `.env` is not part of the image, so use a secret. Setting it restarts the machine.
  ```bash
  fly secrets set ADMIN_PASSWORD='something-long-and-random'
  ```
- Docker: `-e ADMIN_PASSWORD=...` or `--env-file .env`.
- Render and Northflank: add `ADMIN_PASSWORD` as a secret environment variable (Render's `render.yaml` generates one for you).

Generate a strong value with `openssl rand -base64 24`.

**Check it worked:** the startup warning `ADMIN_PASSWORD is not set` is gone, `/dashboard` redirects to the login page, and `curl -i "$B/admin/api/settings"` returns 401.

To change the password, set the new value and restart. Existing session cookies stop working, because the cookie signature is derived from the password.

---

## Authentication

Auth is global and applies to `/v1/*`, SOAP, WebSocket upgrades, SSE, GraphQL and OData (the S3 API signs with its own keys). Health, docs, the mock data API spec (`/openapi.json`), OAuth and well-known endpoints are always open; the admin API and its spec use the dashboard password instead. Change the mode with `AUTH_MODE` or on the dashboard's **Auth** page. The change takes effect immediately, and `/openapi.json` updates its `securitySchemes` to match. To use several modes at once, call through a [settings profile](#settings-profiles) such as `/p/hmac/v1/…`.

Below, `B` is your base URL, for example `B=http://localhost:3000`.

**none**

```bash
curl -s "$B/v1/employees?limit=2"
```

**apikey** (`API_KEY_IN=header` or `query`)

```bash
curl -s "$B/v1/employees?limit=2" -H 'X-API-Key: demo-key'
curl -s "$B/v1/employees?limit=2&api_key=demo-key"     # with API_KEY_IN=query, API_KEY_NAME=api_key
```

**basic**

```bash
curl -s -u demo:demo "$B/v1/employees?limit=2"
```

**bearer** (static token)

```bash
curl -s "$B/v1/employees?limit=2" -H 'Authorization: Bearer demo-token'
```

**jwt** and **oauth2**: get a token from the built-in server. Under `jwt`, any valid token from the server is accepted (iss/aud/exp are checked). Under `oauth2`, scopes are also enforced: `read` for GET, and `write` for POST, PUT, PATCH and DELETE (403 `insufficient_scope` otherwise). The MCP server and the A2A agent decide by operation instead, since every call is a POST: reading tools and questions need `read`, tools and requests that change data need `write`.

```bash
TOKEN=$(curl -s -u demo-client:demo-secret -d grant_type=client_credentials -d 'scope=read write' \
  "$B/oauth/token" | sed -E 's/.*"access_token":"([^"]+)".*/\1/')
curl -s "$B/v1/employees?limit=2" -H "Authorization: Bearer $TOKEN"
```

Other OAuth calls:

```bash
# client auth in the body instead of Basic
curl -s -d grant_type=client_credentials -d client_id=demo-client -d client_secret=demo-secret "$B/oauth/token"
# introspection (RFC 7662) and revocation (RFC 7009)
curl -s -u demo-client:demo-secret -d "token=$TOKEN" "$B/oauth/introspect"
curl -s -u demo-client:demo-secret -d "token=$TOKEN" "$B/oauth/revoke"
```

**authorization_code + PKCE**: open `$B/oauth/authorize?response_type=code&client_id=demo-client&redirect_uri=https://oauth.pstmn.io/v1/callback&scope=read&state=xyz&code_challenge=<S256>&code_challenge_method=S256`, sign in as `demo` / `demo`, then exchange the code at `/oauth/token` with `grant_type=authorization_code`, `code`, `redirect_uri` and `code_verifier`. The response includes a `refresh_token`, which rotates on every use. Swagger UI at `/docs` runs this whole flow for you.

**Users, roles and attributes.** Anyone in `OAUTH_USERS` or on the Auth page's **OAuth users** card can sign in on the login page. Each user has roles and attributes, and the tokens they get carry them:

- `sub` and `preferred_username` are the username.
- Roles go to each path in `OAUTH_ROLES_CLAIM`. The default `realm_access.roles` is what Keycloak issues; `realm_access.roles,roles` writes both shapes, and paths such as `groups` or `resource_access.my-app.roles` work too. A user without roles gets no roles claim.
- Each attribute is a top-level claim with its JSON value (string, number, boolean, array or object). Standard and server claims (`iss`, `sub`, `aud`, `exp`, `nbf`, `iat`, `jti`, `scope`, `client_id`, `azp`, `token_use`, `preferred_username`) and the roles claim's top level are refused as attribute names.
- Introspection returns the same claims. A refreshed token gets the user's current roles and attributes; when a user is deleted, their codes and refresh tokens stop working (`invalid_grant`).

**Resource indicators (RFC 8707).** A `resource` parameter on the authorize and token requests is added to the token's audience, next to `JWT_AUDIENCE`. By default it must be a URL on this server (otherwise `invalid_target`). An MCP client that signs in here for an MCP server behind a gateway on another host sends that gateway's URL as `resource`; list it in `OAUTH_EXTERNAL_RESOURCES` (e.g. `https://gateway.example.com:4443/my-mcp`) so the sign-in works. The token then carries both audiences, so a gateway that checks `JWT_AUDIENCE` keeps working.

**Login page labels.** The login page always shows where the sign-in returns to (the `redirect_uri` without its query). When several clients sign in at once and look alike, for example one MCP client per demo persona, each on its own callback port, `OAUTH_LOGIN_LABELS` names them: `http://localhost:3341=Alice (admin)|alice; http://localhost:3342=Bob (developer)|bob` shows "Sign in as Bob (developer)" with `bob` filled in for a sign-in that returns to `http://localhost:3342/oauth/callback`. A label only names the page; the user still signs in with their own password.

```bash
# a user with roles and attributes (admin API; the Auth page does the same)
curl -s -X POST "$B/admin/api/oauth/users" -u "admin:$ADMIN_PASSWORD" -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"alice","roles":["admin","buyer"],"attributes":{"region":"EMEA","tier":"gold"}}'
# the token alice would get, decoded, without signing in
curl -s -X POST "$B/admin/api/auth/test-token" -u "admin:$ADMIN_PASSWORD" -H 'Content-Type: application/json' \
  -d '{"clientId":"demo-client","username":"alice"}'
```

alice's access token then contains:

```json
{
  "region": "EMEA",
  "tier": "gold",
  "preferred_username": "alice",
  "realm_access": { "roles": ["admin", "buyer"] },
  "client_id": "demo-client",
  "scope": "read",
  "sub": "alice",
  "iss": "https://your-app.example", "aud": "api-test-tool", "iat": 1760300000, "exp": 1760303600, "jti": "…"
}
```

`PATCH /admin/api/oauth/users/{username}` changes the password (`""` generates one), `roles` or `attributes` (replaced as a whole); fields left out are kept. Editing a user from `OAUTH_USERS` stores an edited copy that wins over the env entry, and `DELETE` on it reverts to the env values. In `OAUTH_USERS`, a user is `user:password:role1,role2:key=value,key2=value2`; a value that is valid JSON (`42`, `true`, `[1,2]`, `{"a":1}`) is kept as JSON.

**hmac**

```
Authorization: HMAC <keyId>:<base64(HMAC-SHA256(secret, canonical))>
X-Timestamp: <epoch seconds or an HTTP-date>      (a Date header also works)

canonical = METHOD + "\n" + PATH_WITH_QUERY + "\n" + X-Timestamp + "\n" + hex(SHA-256(body))
```

- `PATH_WITH_QUERY` is exactly what goes on the request line, for example `/v1/employees?limit=2`.
- For a request without a body, hash the empty string (`e3b0c442…b855`).
- For the streamed upload endpoints (`/v1/files/*` other than `base64` and `presign`), use the literal `UNSIGNED-PAYLOAD` instead of the hash.
- The timestamp must be within `HMAC_MAX_SKEW_SECONDS`.
- On a mismatch, the 401 `problem+json` includes the server's canonical string so you can diff it.

Node example:

```js
const crypto = require('node:crypto');
const B = 'http://localhost:3000';
const body = JSON.stringify({ name: 'Signed', code: 'SGN' });
const path = '/v1/departments';
const ts = String(Math.floor(Date.now() / 1000));
const hash = crypto.createHash('sha256').update(body).digest('hex');
const sig = crypto.createHmac('sha256', 'demo-hmac').update(['POST', path, ts, hash].join('\n')).digest('base64');
const res = await fetch(B + path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `HMAC demo:${sig}`, 'X-Timestamp': ts },
  body,
});
console.log(res.status, await res.json());
```

Postman pre-request script:

```js
const sdk = require('postman-collection');
const url = new sdk.Url(pm.variables.replaceIn(pm.request.url.toString()));
const ts = String(Math.floor(Date.now() / 1000));
const raw = pm.request.body && pm.request.body.raw ? pm.variables.replaceIn(pm.request.body.raw) : '';
const hash = CryptoJS.SHA256(CryptoJS.enc.Utf8.parse(raw)).toString(CryptoJS.enc.Hex);
const canonical = [pm.request.method, url.getPathWithQuery(), ts, hash].join('\n');
const sig = CryptoJS.HmacSHA256(canonical, pm.environment.get('hmacSecret')).toString(CryptoJS.enc.Base64);
pm.request.headers.upsert({ key: 'Authorization', value: `HMAC ${pm.environment.get('hmacKeyId')}:${sig}` });
pm.request.headers.upsert({ key: 'X-Timestamp', value: ts });
```

**mtls**: the credential is a client certificate the server trusts (the lab CA's, or one under `MTLS_TRUSTED_CAS`), presented on the mTLS listener. It needs `MTLS_ENABLED=true`; on the plain listener every call is 401 `client-certificate-required` with the mTLS URL in the message. `MTLS_ALLOWED_SUBJECTS` narrows it to certain common names or SAN values. See [Mutual TLS](#mutual-tls-and-certificate-bound-tokens).

```bash
curl -s "https://localhost:8443/v1/employees?limit=2" --cert client.pem --key client-key.pem --cacert lab-ca.pem
```

**Dynamic client registration** (RFC 7591): clients can register themselves at `POST /oauth/register`, advertised as `registration_endpoint` in the discovery documents. This is how MCP clients connect to an authorization server they have never seen.

```bash
# a public client with PKCE, as an MCP client registers
curl -s "$B/oauth/register" -H 'Content-Type: application/json' -d '{
  "client_name": "My MCP client", "redirect_uris": ["http://127.0.0.1:33418/callback"],
  "grant_types": ["authorization_code", "refresh_token"], "response_types": ["code"],
  "token_endpoint_auth_method": "none"}'
# -> 201 {"client_id":"dcr-…","token_endpoint_auth_method":"none","scope":"read write",
#         "registration_access_token":"…","registration_client_uri":"$B/oauth/register/dcr-…", …}

# a confidential machine client gets a secret and can use client_credentials (open mode, default grants)
curl -s "$B/oauth/register" -H 'Content-Type: application/json' \
  -d '{"client_name":"Integration","grant_types":["client_credentials"],"scope":"read"}'
# -> 201 {"client_id":"dcr-…","client_secret":"…","grant_types":["client_credentials"], …}
curl -s -u "$ID:$SECRET" -d grant_type=client_credentials "$B/oauth/token"
```

- **Metadata:** `redirect_uris` (required for authorization_code; loopback `http://127.0.0.1|localhost|[::1]` redirects match on any port as RFC 8252 asks; custom schemes like `myapp://cb` are allowed), `grant_types` (`authorization_code`, `refresh_token`, `client_credentials`; default `authorization_code`), `token_endpoint_auth_method` (`client_secret_basic` default, `client_secret_post`, or `none`), `scope` (within `OAUTH_REGISTRATION_SCOPES`; default all of them), plus `client_name`, `client_uri`, `logo_uri`, `contacts`, `software_id`, `software_version`.
- **Rules:** a public client (`none`) gets no secret, must use PKCE and cannot use client_credentials. A registered client may use only the grants it registered for (`unauthorized_client` otherwise) and gets refresh tokens only with the `refresh_token` grant. Secrets never expire (`client_secret_expires_at: 0`).
- **Management (RFC 7592):** `GET` or `DELETE` the `registration_client_uri` with `Authorization: Bearer <registration_access_token>`. Updates (PUT) are not supported; register again instead.
- **Open registration is limited.** Anyone who finds `/oauth/register` can use it, so without an initial access token:
  - only the grants in `OAUTH_REGISTRATION_GRANTS` are accepted; others are refused with `invalid_client_metadata`. The default, `authorization_code refresh_token client_credentials`, lets MCP clients (authorization code + PKCE) and machine clients (client credentials) both register themselves at the same time;
  - redirect URIs must be https, loopback `http://127.0.0.1|localhost|[::1]`, or a custom scheme (`cursor://…`); plain http to other hosts is `invalid_redirect_uri`. At most 10 redirect URIs of up to 2000 characters;
  - each client IP may register `OAUTH_REGISTRATION_RATE` clients per hour (429 `rate_limited` with `Retry-After`). On Fly.io the IP comes from `Fly-Client-IP`; elsewhere from the left-most `X-Forwarded-For` entry, which a client can set, so the limit is best effort there and the two rules below still bound what is stored;
  - clients that obtain no token for `OAUTH_REGISTRATION_TTL_DAYS` are deleted (hourly and at startup; clients registered before this rule existed start their 30 days at the first startup with it);
  - at `OAUTH_REGISTRATION_MAX` the oldest never-used registration is evicted to make room, so junk registrations cannot lock out real clients. Clients that have obtained a token are never evicted.

  `token` mode lifts the grant and redirect restrictions and the per-IP limit (the caller holds the initial access token).
- **Registering a client_credentials client.** Three ways, depending on who else registers:

  | Goal | Settings | Trade-off |
  |---|---|---|
  | MCP clients **and** machine clients self-register (default) | `OAUTH_REGISTRATION=open`, `OAUTH_REGISTRATION_GRANTS=authorization_code refresh_token client_credentials` | Anyone who finds `/oauth/register` can get a secret and mint tokens with `OAUTH_REGISTRATION_SCOPES` (default `read write`) without a user signing in. The per-IP limit, expiry and cap still apply. Fine for demo data; narrow `OAUTH_REGISTRATION_SCOPES` (e.g. `read`) if writes matter |
  | Only MCP clients self-register; no open token minting | `OAUTH_REGISTRATION_GRANTS=authorization_code refresh_token`; add machine clients on the Auth page or in `OAUTH_CLIENTS` | Every self-registered client needs a user to sign in. Machine clients are not created through RFC 7591 |
  | Test the RFC 7591 call with an initial access token | `OAUTH_REGISTRATION=token`, `OAUTH_REGISTRATION_TOKEN=<secret>`; send `Authorization: Bearer <secret>` on `POST /oauth/register` | MCP clients cannot send an initial access token, so they cannot self-register while this is on |

  On Fly.io set these with `fly secrets set …`, or on the Auth page (a dashboard override wins over Fly secrets until reset).
- **Errors:** RFC 7591 JSON, `invalid_client_metadata` or `invalid_redirect_uri` (400); `invalid_token` (401, `WWW-Authenticate: Bearer`) when an initial access token is needed and missing; `rate_limited` (429); `access_denied` (403) at the `OAUTH_REGISTRATION_MAX` limit when every registered client has been used.
- **Control:** `OAUTH_REGISTRATION=open` (default; anyone may register, as MCP clients expect), `token` (requires `Authorization: Bearer $OAUTH_REGISTRATION_TOKEN`), or `off` (no endpoint, not advertised). Registered clients are stored in the database (they survive restarts and redeploys) and appear on the Auth page with source `registered` and when they last obtained a token. Delete them one by one, or with **Delete unused** / **Delete all registered** (`DELETE /admin/api/oauth/registered[?unused=true]`).

The dashboard's **Auth** page has a "Get a test token" button (for a client, or as a chosen user), an OAuth client manager, an OAuth user manager (roles and attributes), the registration settings, and an HMAC signer that produces a ready-to-run curl.

**Editing clients.** Every client in the Auth page's table has an **Edit** button: add or remove redirect URIs (typical while developing a callback; loopback `http://127.0.0.1|localhost` URIs match on any port), change scopes or grant types, set or regenerate the secret, rename it. Fields you don't touch are kept. Editing a client from `OAUTH_CLIENTS` stores an edited copy in the database that takes precedence over the env entry; **Revert** removes the copy. The same through the admin API:

```bash
curl -s -X PATCH "$B/admin/api/oauth/clients/demo-client" -u "admin:$ADMIN_PASSWORD" \
  -H 'Content-Type: application/json' -d '{"redirectUris":["https://oauth.pstmn.io/v1/callback","http://localhost:8080/callback"]}'
# {"secret": ""} generates a new secret; "scopes", "grantTypes" and "clientName" work the same way
```

### Settings profiles

A settings profile applies its settings to one request when the path starts with `/p/<profile>`. So one server can serve an SE's HMAC demo, another's OAuth demo and a chaos test at the same time, without anyone changing the global settings.

- **Built-in:** one profile per auth mode, named after it: `/p/none`, `/p/apikey`, `/p/basic`, `/p/bearer`, `/p/jwt`, `/p/oauth2`, `/p/hmac`, `/p/mtls`. Each sets only `authMode`; everything else stays global.
- **Your own:** on the dashboard's **Profiles** page, or `POST /admin/api/profiles` with `{"name":"acme","description":"…","settings":{"authMode":"apikey","apiKey":"acme-key","errorRate":10}}`. A profile may set per-request behaviour only: auth credentials, chaos, rate limit, response and required headers, date format, and protocol options (SOAP, GraphQL, OData, LLM, MCP, A2A). `GET /admin/api/profiles` lists the keys. Storage, the OAuth server, webhooks, the inspector and anything that needs a restart stay global.
- **Every protocol:** `/p/<profile>/v1`, `/soap`, `/ws`, `/sse`, `/graphql`, `/odata`, `/llm/v1`, `/mcp`, `/a2a`, the S3 API, `/openapi.json` (which shows the profile's server URL and security scheme) and the well-known documents. Links in responses (`Location`, `Link`, `@odata.nextLink`, presigned URLs) keep the prefix.
- **Shared:** data, files, OAuth clients, users and tokens, webhooks and sessions. A profile changes how requests are handled, not what they see. The rate limit is still one budget.
- The dashboard, back office and admin API are global only; `/p/<profile>/admin/…` is a 404. An unknown profile is a 404 that lists the profiles.
- HMAC and SigV4 sign the path as sent, prefix included.

```bash
curl -s "$B/p/apikey/v1/employees?limit=2" -H 'X-API-Key: demo-key'     # whatever the global AUTH_MODE is
curl -s "$B/p/none/graphql" -H 'Content-Type: application/json' -d '{"query":"{ employees(limit: 1) { items { id } } }"}'
```

### Signed client assertions (private_key_jwt)

Instead of a secret, a client can authenticate at `/oauth/token` with a signed JWT (RFC 7523), as enterprise IdPs and the FAPI profile require:

- `private_key_jwt`: signed with the client's private key (RS256/384/512, PS256/384/512, ES256/384/512, EdDSA), checked against the client's `jwks` or `jwks_uri`.
- `client_secret_jwt`: HS256/384/512 over the client secret.

The token request sends `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer` and `client_assertion=<JWT>` (no `client_id` needed). The JWT needs `iss` = `sub` = the client id, `aud` = the issuer or the token endpoint URL (with or without a profile prefix, or the mTLS alias), `exp` at most one hour away, and a `jti` that has not been used before (replays are `invalid_client`). A client whose method is pinned (`tokenEndpointAuthMethod`) accepts only that method.

On the Auth page, **Edit** a client and choose `private_key_jwt`, then **Generate key pair** (the public key goes in the client's JWKS; the private key is shown once more for download), or paste your own JWKS or a `jwks_uri`. The **Signed client assertions** card makes an assertion for any client and exchanges it for a token. Dynamic registration accepts `jwks`, `jwks_uri` and `token_endpoint_auth_method: private_key_jwt` too.

```bash
# a key pair for demo-client (pins it to private_key_jwt; {"use": false} keeps its current method)
curl -s -X POST "$B/admin/api/oauth/clients/demo-client/keypair" -u "admin:$ADMIN_PASSWORD" -H 'Content-Type: application/json' -d '{"alg":"RS256"}'
# an assertion signed with it, and the token request
A=$(curl -s -X POST "$B/admin/api/auth/client-assertion" -u "admin:$ADMIN_PASSWORD" -H 'Content-Type: application/json' \
  -d '{"clientId":"demo-client"}' | sed -E 's/.*"assertion":"([^"]+)".*/\1/')
curl -s "$B/oauth/token" -d grant_type=client_credentials \
  -d client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer -d "client_assertion=$A"
```

The `?` guide on the Auth page has the same with openssl only. A `jwks_uri` (and a CIMD document, below) is fetched with an SSRF guard: https only, no redirects, no private, loopback or link-local addresses, 5 s and 64 KB limits. `OAUTH_FETCH_PRIVATE=true` lifts the address and https rules for a client on your own network.

### Client ID metadata documents (CIMD)

Newer MCP clients don't register. Their `client_id` is an https URL that serves their metadata as JSON (the MCP 2025-11-25 authorization spec, IETF draft *OAuth Client ID Metadata Document*). The server fetches it when the client first shows up.

- Discovery advertises `client_id_metadata_document_supported: true` while `OAUTH_CIMD` is on (default).
- The document's `client_id` must equal its URL. `token_endpoint_auth_method` may be `none` (PKCE) or `private_key_jwt` (with `jwks` or `jwks_uri`), never a secret. Scopes must be within `OAUTH_REGISTRATION_SCOPES`. Grants are `authorization_code` (the default) and `refresh_token`, plus `client_credentials` for a `private_key_jwt` client.
- Fetched documents are cached for their `Cache-Control` max-age (at most 1 hour; 5 minutes without one; not at all with `no-store` or `no-cache`). Documents the lab hosts are always current. The Auth page lists the URL client_ids seen recently and can clear the cache.
- The sign-in page shows the document's host under the client name, so a user can see who is asking.
- `OAUTH_REGISTRATION=off` with `OAUTH_CIMD=true` makes CIMD the only way in, which is how a CIMD-only authorization server behaves.

The lab hosts its own documents at `$B/oauth/client-metadata/<name>.json`, resolved locally without an HTTP call, so a demo needs nothing hosted elsewhere. `demo` is built in (a public PKCE client with Postman's, the MCP Inspector's and a loopback redirect URI); create and edit more on the Auth page's **Client ID metadata documents** card or with `PUT /admin/api/oauth/client-metadata/<name>`.

```bash
# start an authorization code flow with a URL as client_id (sign in as demo / demo)
open "$B/oauth/authorize?response_type=code&client_id=$B/oauth/client-metadata/demo.json&redirect_uri=https://oauth.pstmn.io/v1/callback&scope=read&code_challenge=<S256>&code_challenge_method=S256"
```

### Mutual TLS and certificate-bound tokens

TLS normally ends in front of the app (Caddy, the Fly edge), which cannot pass a client certificate on. So mTLS runs on a **second listener** where the app does TLS itself: `MTLS_ENABLED=true` opens `https://<host>:8443` (`MTLS_PORT`) with every route of the plain listener. It asks for a client certificate but does not require one at the TLS level, so a missing or untrusted certificate gets a readable 401 rather than a handshake failure.

- **Lab CA.** Generated on first start (EC P-256, 10 years) and kept in the database. The Auth page's **Mutual TLS** card issues client certificates (CN, O, OU, DNS / URI / email / IP SANs, EC or RSA keys, 1-825 days) and downloads them as `cert.pem` + `key.pem` or a password-protected `.p12` that includes the CA (for Postman, Java keystores, browsers and `curl --cert-type P12`). It also downloads the CA certificate, which clients need to trust the listener.
- **Server certificate.** Issued by the lab CA for the public host name, `localhost`, `127.0.0.1` and `::1`, unless `MTLS_CERT_FILE` / `MTLS_KEY_FILE` point to your own.
- **Your own CA.** Paste CA certificates into `MTLS_TRUSTED_CAS` to trust certificates your platform already has.
- **`AUTH_MODE=mtls`** (or the `/p/mtls` profile): any trusted certificate is the credential for every protocol; `MTLS_ALLOWED_SUBJECTS` limits it to common names or SAN values (for example `spiffe://lab/agent`). Errors: 401 `client-certificate-required` / `client-certificate-untrusted`, 403 `client-certificate-not-allowed`.
- **RFC 8705 at the OAuth server:**
  - `tls_client_auth`: the client is authenticated by a CA-issued certificate whose subject DN or a SAN (`subject_dn`, `san_dns`, `san_uri`, `san_ip`, `san_email`) matches the client's setting. On the Auth page, **OAuth client** next to an issued certificate creates such a client in one click.
  - `self_signed_tls_client_auth`: the certificate must be one in the client's JWKS (`x5c`); paste the certificate PEM as the client's JWKS.
  - **Certificate-bound tokens:** whenever a client certificate is presented at the token endpoint, the access token gets `cnf: {"x5t#S256": …}`. Under `jwt` and `oauth2`, a bound token is accepted only with the same certificate (401 `certificate-mismatch` otherwise, and on the plain listener). Introspection returns `cnf`.
  - Discovery adds `tls_client_certificate_bound_access_tokens: true` and `mtls_endpoint_aliases` (the token, introspection and revocation endpoints on the mTLS listener). The issuer stays the plain base URL on both listeners.
- Links in responses on the mTLS listener use `MTLS_PUBLIC_URL`, else the `Host` the client used, so paging stays on mTLS.
- A public deployment must open the mTLS port; nothing in front of it may terminate TLS.

```bash
M=https://localhost:8443
curl -s -u "admin:$ADMIN_PASSWORD" "$B/admin/api/mtls/ca.pem" -o lab-ca.pem
# issue a client certificate and save its PEMs (the Auth page does the same)
ID=$(curl -s -X POST "$B/admin/api/mtls/certs" -u "admin:$ADMIN_PASSWORD" -H 'Content-Type: application/json' \
  -d '{"cn":"integration-a","san":{"uri":["spiffe://lab/integration-a"]}}' | sed -E 's/.*"id":"([^"]+)".*/\1/')
curl -s -u "admin:$ADMIN_PASSWORD" "$B/admin/api/mtls/certs/$ID/cert.pem" -o client.pem
curl -s -u "admin:$ADMIN_PASSWORD" "$B/admin/api/mtls/certs/$ID/key.pem" -o client-key.pem
# a certificate-bound token, then a call with it (same certificate)
TOKEN=$(curl -s "$M/oauth/token" --cert client.pem --key client-key.pem --cacert lab-ca.pem -u demo-client:demo-secret \
  -d grant_type=client_credentials | sed -E 's/.*"access_token":"([^"]+)".*/\1/')
curl -s "$M/p/jwt/v1/employees?limit=1" --cert client.pem --key client-key.pem --cacert lab-ca.pem -H "Authorization: Bearer $TOKEN"
```

---

## Mock API conventions

```bash
# create -> 201, Location, ETag
curl -si -X POST "$B/v1/employees" -H 'Content-Type: application/json' \
  -d '{"firstName":"Ada","lastName":"Lovelace","email":"ada@example.com","departmentId":1}'

# conditional GET -> 304
curl -si "$B/v1/employees/1" -H 'If-None-Match: "<etag>"'

# JSON Merge Patch with optimistic concurrency (412 if the ETag is stale)
curl -si -X PATCH "$B/v1/employees/1" -H 'Content-Type: application/merge-patch+json' \
  -H 'If-Match: "<etag>"' -d '{"title":"Engineer","performanceRating":null}'

# idempotent POST: replays return the stored response with Idempotent-Replayed: true; another body -> 409
curl -si -X POST "$B/v1/departments" -H 'Idempotency-Key: 7d1c…' -H 'Content-Type: application/json' -d '{"name":"R&D","code":"RND"}'

# query features
curl -s "$B/v1/employees?fields=id,firstName,department.name&sort=-salary&level=L5,L6&limit=5"
curl -s "$B/v1/products?price[gte]=10&price[lt]=50&inStock=true&q=café"
```

Errors are RFC 9457 `application/problem+json`:

```json
{
  "type": "https://<base>/problems/validation-failed",
  "title": "Unprocessable Content",
  "status": 422,
  "detail": "employee failed validation",
  "instance": "/v1/employees",
  "requestId": "5f754b61-…",
  "timestamp": "2026-01-15T14:30:00.000Z",
  "code": "validation-failed",
  "errors": [{ "field": "email", "message": "must match format \"email\"" }]
}
```

---

## Pagination

Every scheme has its own path, so all of them can be tested side by side. Each one supports the same filters, sort and `fields`.

| Path | Request | Response |
|---|---|---|
| `/v1/p/offset/employees` (also `/v1/employees`) | `?offset=0&limit=25` | `{data, meta:{offset, limit, total}}` |
| `/v1/p/page/employees` | `?page=1&size=25` | `{data, meta:{page, size, totalPages, totalItems}}` |
| `/v1/p/cursor/employees` | `?cursor=&limit=25` | `{data, nextCursor, prevCursor}` (opaque, `null` at the ends) |
| `/v1/p/keyset/employees` | `?after_id=0&limit=25` or `?before_id=100` | `{data, hasMore, firstId, lastId}` (always ordered by id) |
| `/v1/p/link/employees` | `?page=1&per_page=25` | Bare array, plus RFC 8288 `Link` (`first`, `prev`, `next`, `last`) and `X-Total-Count` |
| `/v1/p/hal/employees` | `?page=1&size=25` | `application/hal+json` with `_embedded`, `_links` (`self`, `first`, `prev`, `next`, `last`) and `page` |
| `/v1/p/token/employees` | `?pageToken=&pageSize=25` | `{items, nextPageToken}` (`null` on the last page) |

`limit`, `size`, `per_page` and `pageSize` accept 1–200 (default 25). The same paths exist for `products`, `departments` and `categories`.

---

## Chaos: errors and latency

Chaos applies to `/v1/*`. It can be random (`ERROR_RATE`, `ERROR_TYPES`, `LATENCY_MIN_MS`/`LATENCY_MAX_MS`, plus per-route overrides) or forced per request with headers. **Forcing headers always win over the random settings.**

| Header | Effect |
|---|---|
| `X-Force-Error: 503` | `problem+json` with that status (any 4xx/5xx; 429 and 503 add `Retry-After: 5`) |
| `X-Force-Error: timeout` | Hang (`CHAOS_TIMEOUT_SECONDS`, or until the client gives up) |
| `X-Force-Error: reset` | Destroy the socket |
| `X-Force-Error: malformed-json` | Real response, broken JSON |
| `X-Force-Error: truncated-body` | Correct `Content-Length`, half the body, then the socket drops |
| `X-Force-Error: empty-body` | 200 with an empty body |
| `X-Force-Error: wrong-content-type` | Real body sent as `text/html` |
| `X-Force-Error: slow-drip` | Body streamed in 20 chunks, `CHAOS_SLOW_DRIP_MS` apart |
| `X-Force-Status: 202` | Override the status of the real response (≥ 400 returns a problem) |
| `X-Force-Latency: 2000` | Add latency in ms (max 120000) |

Injected responses carry `X-Chaos-Injected: <type>` (except `reset`). The body-corruption types act on JSON responses, not on streamed file downloads.

```bash
curl -si "$B/v1/employees/1" -H 'X-Force-Error: 503'
curl -s  "$B/v1/employees/1" -H 'X-Force-Error: malformed-json'
curl -s -o /dev/null -w '%{time_total}\n' "$B/v1/employees/1" -H 'X-Force-Latency: 1500'
```

---

## Files

All protocols read from and write to **one pool**, local disk or S3. A file uploaded with tus can be downloaded by range, presigned, or fetched as base64. The same pool is also an S3 bucket for S3 clients (see [S3-compatible API](#s3-compatible-api)).

| Path | Protocol |
|---|---|
| `GET /v1/files`, `GET /v1/files/{id}`, `DELETE /v1/files/{id}` | List, metadata, delete |
| `POST /v1/files/multipart` | `multipart/form-data`: several files plus extra fields |
| `PUT /v1/files/raw/{name}`, `POST /v1/files/raw` | Raw body; the name comes from the path, `Content-Disposition`, `X-Filename` or `?name=` |
| `POST /v1/files/base64`, `GET /v1/files/{id}/base64` | Base64 in JSON (`data` may also be a `data:` URL) |
| `/v1/files/tus` | tus 1.0.0: creation, creation-with-upload, termination. `X-File-Id` appears once the upload completes. |
| `POST /v1/files/presign` | Presigned `PUT` (upload) or `GET` (download). Real S3 URLs with `FILE_STORE=s3`; HMAC-signed expiring URLs of the same shape with local storage. |
| `GET /v1/files/{id}/download` | Streaming, `Range` → 206 / 416, `ETag`, `Last-Modified`, `Accept-Ranges`, `Content-Disposition` (`?inline=true`) |
| `GET /v1/files/{id}/chunked` | `Transfer-Encoding: chunked` (no `Content-Length`) |

Uploads return 201 with a `Location` header and the file's `id`, `size` and `sha256` (multipart returns `{files, fields}`). Errors are problem+json: 413 `file-too-large` over `MAX_FILE_SIZE_MB`, 400 `no-files` for a multipart body without a file part, 415 for a non-multipart body sent to `/multipart`, 400 `empty-body` for an empty raw upload. On the dashboard's Files page, the Upload card's **?** guides have ready-to-run curls for every upload protocol (including these error cases) in the active auth mode.

Generated samples have stable ids: `sample-employees-csv`, `sample-products-csv`, `sample-data-xlsx`, `sample-data-json`, `sample-image-png`, `sample-image-jpg`, `sample-report-pdf`, `sample-readme-txt`, `sample-bundle-zip` (the others zipped), and `sample-large-bin` (10 MB, deterministic, for range tests).

```bash
# multipart: one file, or several files plus text fields (returned under "fields")
curl -s -F file=@report.pdf -F description=Q3 "$B/v1/files/multipart"
curl -s -F 'file=@hello.txt;type=text/plain' -F 'file=@blob.bin;type=application/octet-stream' -F batchId=B-1001 "$B/v1/files/multipart"
# raw body: name from the path, or (POST) from Content-Disposition, X-Filename or ?name=
curl -s -X PUT --data-binary @photo.jpg -H 'Content-Type: image/jpeg' "$B/v1/files/raw/photo.jpg"
curl -s -X POST --data-binary @blob.bin -H 'Content-Type: application/octet-stream' -H 'Content-Disposition: attachment; filename="blob.bin"' "$B/v1/files/raw"
curl -s "$B/v1/files/base64" -H 'Content-Type: application/json' -d '{"name":"hi.txt","data":"aGVsbG8="}'
curl -s -r 0-1023 -o part.bin -w '%{http_code}\n' "$B/v1/files/sample-large-bin/download"

# presigned round trip
P=$(curl -s "$B/v1/files/presign" -H 'Content-Type: application/json' -d '{"method":"PUT","name":"up.txt","contentType":"text/plain"}')
curl -s -X PUT -H 'Content-Type: text/plain' --data 'hello' "$(echo "$P" | sed -E 's/.*"url":"([^"]+)".*/\1/')"

# tus
LOC=$(curl -si -X POST "$B/v1/files/tus" -H 'Tus-Resumable: 1.0.0' -H 'Upload-Length: 11' | awk -F': ' 'tolower($1)=="location"{print $2}' | tr -d '\r')
curl -si -X PATCH "$LOC" -H 'Tus-Resumable: 1.0.0' -H 'Upload-Offset: 0' -H 'Content-Type: application/offset+octet-stream' --data-binary 'hello world'
```

---

## SOAP services

The same employees, products, departments and categories are also served as SOAP, for integrations that call SOAP services.

| Service | Operations |
|---|---|
| `EmployeeService` | `GetEmployee`, `ListEmployees`, `CreateEmployee`, `UpdateEmployee`, `DeleteEmployee`, `GetDepartment`, `ListDepartments` |
| `ProductService` | `GetProduct`, `ListProducts`, `CreateProduct`, `UpdateProduct`, `DeleteProduct`, `GetCategory`, `ListCategories` |

- **WSDL:** `GET /soap/EmployeeService?wsdl` (WSDL 1.1, document/literal wrapped, one SOAP 1.1 and one SOAP 1.2 binding on the same address). The address follows `PUBLIC_BASE_URL`. The WSDL is always open, like `/openapi.json`.
- **Versions:** send `text/xml` + a `SOAPAction` header for SOAP 1.1, or `application/soap+xml; action="…"` for SOAP 1.2. The reply uses the same version. The action for each operation is `urn:api-test-tool:soap:{Service}/{Operation}`.
- **Data:** `ListEmployees`/`ListProducts` take `page` (from 1), `pageSize` (1–200, default 20), `q` (text search), `sort` (`-hireDate,lastName`) and equality filters (`departmentId`, `isActive`, `level` / `categoryId`, `inStock`, `currency`; a comma list in `level` or `currency` means "any of"). `Create*` uses the same validation as `POST /v1/…`; `Update*` changes only the elements you send. Money is `xsd:decimal` (`salary`, `price`), timestamps are `xsd:dateTime` in UTC (`DATE_FORMAT` applies to `/v1` only), and `xsi:nil="true"` sets a nullable field to null.
- **Shared behaviour:** `AUTH_MODE` (HMAC signs the raw XML body), chaos (rates, per-route overrides and `X-Force-*` headers), `RATE_LIMIT_RPM` (one budget shared with `/v1`) and `REQUIRED_HEADERS` all apply to SOAP requests.
- **Faults:** every error is a SOAP fault (`soap:Client`/`soap:Server` in 1.1, `soap:Sender`/`soap:Receiver` with a subcode such as `f:NotFound` in 1.2) carrying an `f:faultDetail` with `status`, `code`, `title`, `detail`, `requestId`, `timestamp` and field `errors`. Errors raised while processing the envelope follow the SOAP bindings: HTTP 500 for SOAP 1.1, 400 (Sender) or 500 (Receiver) for SOAP 1.2. Errors raised before the envelope is read keep their real HTTP status, so clients still see `401` + `WWW-Authenticate`, `429` + `Retry-After`, or an injected `503`. Also covered: `VersionMismatch` (envelope and Content-Type disagree), `MustUnderstand` (unknown header block marked `mustUnderstand`), wrong operation namespace, unknown operation, malformed XML (DOCTYPE is rejected).
- **WS-Security:** `SOAP_WSSE=optional|required` checks a `wsse:UsernameToken` against `BASIC_USER` / `BASIC_PASS`, with `PasswordText` or `PasswordDigest` (Base64(SHA-1(nonce + created + password)), `wsu:Created` within `HMAC_MAX_SKEW_SECONDS`). Failures are `wsse:InvalidSecurity` / `wsse:FailedAuthentication` faults. It is independent of `AUTH_MODE`.
- **SOAPAction:** `SOAP_ACTION_CHECK=lenient` (default) faults on a wrong action and accepts a missing one; `strict` requires it; `off` ignores it.

```bash
# SOAP 1.1
curl -s "$B/soap/EmployeeService" -H 'Content-Type: text/xml; charset=utf-8' \
  -H 'SOAPAction: "urn:api-test-tool:soap:EmployeeService/GetEmployee"' \
  --data-binary '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tns="urn:api-test-tool:soap:EmployeeService"><soapenv:Body><tns:GetEmployee><tns:id>1</tns:id></tns:GetEmployee></soapenv:Body></soapenv:Envelope>'

# SOAP 1.2, page 2 of five products
curl -s "$B/soap/ProductService" \
  -H 'Content-Type: application/soap+xml; charset=utf-8; action="urn:api-test-tool:soap:ProductService/ListProducts"' \
  --data-binary '<soapenv:Envelope xmlns:soapenv="http://www.w3.org/2003/05/soap-envelope" xmlns:tns="urn:api-test-tool:soap:ProductService"><soapenv:Body><tns:ListProducts><tns:page>2</tns:page><tns:pageSize>5</tns:pageSize></tns:ListProducts></soapenv:Body></soapenv:Envelope>'
```

The dashboard's **Protocols** page lists the services and WSDLs, holds the SOAP settings, and has a try-it panel that sends a pre-filled envelope with the active credentials.

---

## WebSocket channels

Mock WebSocket endpoints over the same data, for integrations that consume WebSocket APIs.

| Channel | Behaviour |
|---|---|
| `/ws/echo` | Sends every message back unchanged (text or binary). |
| `/ws/rpc` | JSON-RPC 2.0: `{"jsonrpc":"2.0","id":1,"method":"getEmployee","params":{"id":1}}` → `{"jsonrpc":"2.0","id":1,"result":{…}}`. Methods: `ping`, `time`, `echo`, `getEmployee`, `getProduct`, `getDepartment`, `getCategory`, `listEmployees`, `listProducts`, `listDepartments`, `listCategories` (`limit` 1–100, `offset`). Errors use JSON-RPC codes (-32700 parse error, -32601 unknown method, -32602 bad params, -32004 not found); batches work. |
| `/ws/changes` | Sends `{"type":"subscribed",…}`, then an event for every create, update or delete of an employee, product, department or category, whichever protocol made it (`/v1`, `/soap`, the back office). `?resource=employees,products` filters. |

- **Contract:** `GET /ws/asyncapi.json` is an AsyncAPI 3.0 document for these channels, generated for the current base URL and auth mode.
- **Upgrade request:** goes through the same middleware as `/v1`: `AUTH_MODE` (browsers cannot set headers, so for `bearer`, `jwt` and `oauth2` a `?access_token=` query parameter is accepted on upgrades), `RATE_LIMIT_RPM`, `REQUIRED_HEADERS` and chaos. A rejected upgrade returns the usual problem+json status (401, 429, 503…), and `X-Force-Error: 503` on the upgrade tests reconnect logic. The first offered subprotocol is accepted.
- **Connection behaviour:** messages over `WS_MAX_MESSAGE_KB` close with 1009; invalid UTF-8 closes with 1007; protocol errors with 1002; `WS_IDLE_TIMEOUT_SECONDS` closes idle connections with 1001; the server pings every `WS_PING_INTERVAL_SECONDS` and drops a connection that misses a pong. On shutdown open connections get 1001.

```bash
# Node 22+ has a WebSocket client built in
node -e 'const ws=new WebSocket("ws://localhost:3000/ws/rpc");ws.onopen=()=>ws.send(JSON.stringify({jsonrpc:"2.0",id:1,method:"getEmployee",params:{id:1}}));ws.onmessage=(e)=>{console.log(e.data);ws.close()}'
```

The dashboard's **Protocols** page lists the channels, holds the WebSocket settings, and has a live console (connect, send, watch the log). Each guide gives the Node command for the active auth mode.

---

## Server-Sent Events

`text/event-stream` endpoints for integrations that consume streams. They are in `/openapi.json` (tag *Streaming*).

| Stream | Behaviour |
|---|---|
| `GET /sse/changes` | `event: subscribed`, then one event per create, update or delete of an employee, product, department or category made through any protocol. `event` is `created`/`updated`/`deleted`, `id` increases, `data` is `{"type","resource","id","at","data"}`. Reconnecting with `Last-Event-ID` (or `?lastEventId=`) replays missed events from a buffer of `SSE_REPLAY_BUFFER`; an id older than the buffer gets `event: reset` first. `?resource=employees,products` filters. |
| `GET /sse/ticks` | `{"n":1,"time":…}`, `{"n":2,…}` every `interval` ms (default `SSE_TICK_INTERVAL_MS`); with `count=N` it ends with `event: end`. `Last-Event-ID` resumes the numbering. `event=name` renames the events. |
| `POST /sse/stream` | A request answered with a stream, like LLM APIs: body `{"prompt": "…", "words": 40, "delayMs": 40, "format": "events" \| "openai"}`. `events` sends `event: message` `{"index","delta"}` and a final `event: done`; `openai` sends `chat.completion.chunk` objects and `data: [DONE]`. |

- Every stream starts with `retry: SSE_RETRY_MS` and sends a comment heartbeat every `SSE_HEARTBEAT_SECONDS`.
- The request goes through `AUTH_MODE` (EventSource cannot set headers, so `?access_token=` works for `bearer`, `jwt` and `oauth2`), `RATE_LIMIT_RPM`, `REQUIRED_HEADERS` and chaos. Errors before the stream starts (401, 400 for an unknown resource, an injected 503) are problem+json.
- Stream chaos, per request: `dropAfter=N` cuts the connection after N events, `malformedAt=N` sends event N as a broken frame, `skipIds=true` makes ids jump. The response carries `X-Chaos-Injected`.

```bash
curl -N "$B/sse/changes?resource=employees"          # then change an employee anywhere
curl -N "$B/sse/ticks?interval=200&count=5" -H 'Last-Event-ID: 2'
curl -N "$B/sse/stream" -H 'Content-Type: application/json' -d '{"prompt":"Who works in R&D?","format":"openai"}'
```

The dashboard's **Protocols** page lists the streams, holds the SSE settings, and has a live viewer that uses the browser's EventSource (including its automatic reconnects). In the API tester, a `text/event-stream` response from an OpenAPI operation is read for 2 seconds (`target.streamReadMs`) and then closed, so streaming endpoints do not hang a contract run.

---

## OData v4

`/odata/v4` is an OData v4 (JSON) service over the mock data, for platforms with an OData connector. The service document (`/odata/v4`) and `$metadata` (CSDL XML) are always open; everything else uses `AUTH_MODE`, rate limits, required headers and chaos like `/v1`. Property names are the same as `/v1` (`id` is the key); timestamps are always ISO 8601 (`Edm.DateTimeOffset`), whatever `DATE_FORMAT` says, and the free-form `metadata` object is not part of the model.

| Request | Behaviour |
|---|---|
| `GET /Employees` (and `Products`, `Departments`, `Categories`) | `$filter`, `$select` (incl. `address/city`), `$expand` (`department`, `manager`, `directReports`, `employees`, `category`, `products`, `*`; nested `$select;$filter;$orderby;$top;$skip;$count;$expand`), `$orderby`, `$top`, `$skip`, `$count=true`, `$search`. Pages of `ODATA_MAX_PAGE_SIZE` with `@odata.nextLink` (`$skiptoken`); `Prefer: odata.maxpagesize=N` asks for less (`Preference-Applied`). |
| `GET /Employees/$count`, `/Departments(1)/employees/$count` | Plain-text count, honouring `$filter` and `$search` |
| `GET /Employees(1)` (or `Employees(id=1)`) | One entity with `ETag`; `$select` / `$expand` |
| `GET /Employees(1)/firstName`, `…/firstName/$value`, `…/address` | Property, raw value, complex value (204 when null) |
| `GET /Employees(1)/department`, `/Departments(1)/employees` | Navigation; collections take query options |
| `POST /Employees` | 201 + `Location` (or 204 with `Prefer: return=minimal`). `"department@odata.bind": "Departments(3)"` sets the relationship; deep insert is 501 |
| `PATCH /Employees(1)`, `PUT /Employees(1)` | Merge / replace; 204, or 200 with `Prefer: return=representation`. `If-Match` (from `ETag` / `@odata.etag`) → 412 when stale |
| `DELETE /Employees(1)` | 204 (409 for a department or category still in use) |

- `$filter` supports `eq ne gt ge lt le`, `and or not`, `in`, `add sub mul div divby mod`, `contains startswith endswith length indexof substring tolower toupper trim concat matchesPattern`, `year month day hour minute second date now round floor ceiling`, `any`/`all` lambdas (`skills/any(s: s eq 'Go')`) and to-one navigation paths (`department/name eq 'Sales'`). Unknown properties are a 400, as on real services.
- `Accept: application/json;odata.metadata=none|minimal|full` (or `$format`) controls annotations: `full` adds `@odata.type`, `@odata.id`, `@odata.editLink` and navigation links. Non-JSON formats are 406. `$batch`, `$apply` and `$compute` are 501.
- Errors are `{"error": {"code", "message", "target", "details": [{code, message, target}], "innererror": {status, requestId, …}}}` with the real HTTP status, and every response carries `OData-Version: 4.0`.

```bash
curl -s "$B/odata/v4/Employees?\$filter=level%20eq%20'L3'&\$select=firstName,lastName,salary&\$orderby=salary%20desc&\$count=true&\$top=5"
curl -s "$B/odata/v4/Departments(1)?\$expand=employees(\$select=firstName;\$top=3)"
curl -s -X POST "$B/odata/v4/Employees" -H 'Content-Type: application/json' \
  -d '{"firstName":"Ada","lastName":"Lovelace","email":"ada@example.com","department@odata.bind":"Departments(1)"}'
```

OData v2 (`d.results`, `__count`, `__next`) is not implemented yet. The dashboard's **Protocols** page has the OData settings and a query console (samples, metadata level, page size, *Next page*).

---

## GraphQL

`/graphql` serves the mock data as a GraphQL API. The schema is at `/graphql/schema.graphql` (always open, like the WSDLs and `/openapi.json`); open `/graphql` in a browser for GraphiQL.

| Operation | Fields |
|---|---|
| Queries | `employee(id)`, `product(id)`, `department(id)`, `category(id)`; `employees`, `products`, `departments`, `categories` with `limit`/`offset` (max 100) returning `{items, total, limit, offset}`; `…Connection` variants with `first/after/last/before` returning `{edges {cursor node}, nodes, pageInfo, totalCount}`; `counts`. Lists take `filter: [{field, op, value}]` (the REST operators: `eq ne gt gte lt lte in nin like exists`, dotted fields such as `address.city` or `department.name`), `sort: "-salary,lastName"` and `search`. Related records resolve on demand: `Employee.department`, `.manager`, `.directReports`, `Product.category`, `Department.employees`, `Category.products`. |
| Mutations | `createX(input)`, `updateX(id, input)` (merge patch: omitted fields are kept, `null` clears), `deleteX(id)` for Employee, Product, Department and Category. Same validation, references and conflicts as `/v1`. |
| Subscriptions | `changes(resources: [employees, …])`: one event per create, update or delete made through any protocol. WebSocket on `/graphql`, subprotocol `graphql-transport-ws` (connection_init → subscribe → next … complete; ping/pong; the graphql-ws close codes 4400/4401/4406/4408/4409/4429). Queries and mutations work over the socket too. |

- **Transport:** `POST` with `application/json` (`{"query", "variables", "operationName"}`) or `application/graphql`; `GET ?query=` for queries only (a mutation over GET is `405`, `Allow: POST`). Responses are `application/json`, or `application/graphql-response+json` when the client asks for it.
- **Errors:** field errors (validation, not found, conflicts) are HTTP 200 with partial `data` and `errors[]` with `path` and `extensions` (`code` such as `BAD_USER_INPUT`, `NOT_FOUND`, `CONFLICT`; `status`; `problemCode`; field-level `errors`). Parse and validation failures have no `data` (HTTP 200 with `application/json`, 400 with `application/graphql-response+json`; codes `GRAPHQL_PARSE_FAILED`, `GRAPHQL_VALIDATION_FAILED`, `QUERY_TOO_DEEP`). Auth, rate limits, required headers and chaos run before the query and keep their HTTP status (401 + `UNAUTHENTICATED`, 429 + `RATE_LIMITED`, an injected 503 + `SERVICE_UNAVAILABLE`).
- **Chaos for partial data:** `X-Force-GraphQL-Error: department` makes every `department` field fail (`Type.field` and `:status` work too, comma-separated); nullable fields become `null` next to the error, as a real server would.
- **Auth:** `AUTH_MODE` applies to `POST`/`GET /graphql` and to the WebSocket upgrade (with `?access_token=` for `bearer`, `jwt` and `oauth2`, since browsers cannot set headers on WebSockets). GraphiQL (loaded from a CDN) has a Headers tab for credentials.

```bash
curl -s "$B/graphql" -H 'Content-Type: application/json' \
  -d '{"query":"{ employees(limit: 3, sort: \"lastName\") { total items { id fullName department { name } } } }"}'
curl -s "$B/graphql" -H 'Content-Type: application/json' -H 'X-Force-GraphQL-Error: department' \
  -d '{"query":"{ employees(limit: 2) { items { id department { name } } } }"}'
```

The dashboard's **Protocols** page shows the endpoint, holds the GraphQL settings, and has a query console with samples (including validation and partial-data errors).

---

## Mock LLM (OpenAI-compatible)

`/llm/v1` is an OpenAI-compatible API for testing an LLM connector, an AI gateway or proxy in front of one, or token-based cost tracking, without calling a real model. Give any OpenAI SDK or connector the base URL `$B/llm/v1`; the "API key" is the active auth mode's credential (in `bearer` mode, the bearer token; OpenAI SDKs send it as `Authorization: Bearer`). The endpoints are in `/openapi.json` (tag *LLM*).

| Endpoint | Behaviour |
|---|---|
| `POST /llm/v1/chat/completions` | Answers with vague, plausible prose in whole sentences. `usage.prompt_tokens` is estimated from the request (about 4 characters per token, plus per-message overhead, images and tool definitions, with a little jitter); `completion_tokens` is random between `LLM_COMPLETION_TOKENS_MIN` and `LLM_COMPLETION_TOKENS_MAX`, and the text length follows it. `max_tokens` / `max_completion_tokens` cut the answer with `finish_reason: "length"`; `stop` sequences are honoured; `n` (up to 8) gives several choices; `reasoning_effort` adds `reasoning_tokens`; long prompts sometimes report `cached_tokens`; `logprobs` returns per-word log probabilities. The same `seed` gives the same answer and counts. |
| ↳ tools | With `tools`, the answer is a tool call (`finish_reason: "tool_calls"`, `arguments` generated from the tool's JSON Schema: enums, formats, patterns, min/max, required). `tool_choice: "required"` or a named function always calls; `"auto"` calls `LLM_TOOL_CALL_RATE` % of the time; `"none"` never does; a request whose last message is a tool result always gets text, so agent loops finish. |
| ↳ JSON | `response_format: {"type": "json_object"}` returns a JSON object; `json_schema` returns an object that fits the given schema. |
| ↳ streaming | `stream: true` sends `data: {chat.completion.chunk}` events (role, content deltas word by word or tool-call argument fragments, then the finish reason) and `data: [DONE]`; `stream_options: {"include_usage": true}` adds a final chunk with `usage` and `usage: null` on the others. `LLM_STREAM_DELAY_MS` sets the pace. |
| `POST /llm/v1/embeddings` | Deterministic unit vectors (the same text always gives the same vector): `input` as a string, strings or token arrays, `dimensions` (default 1536), `encoding_format` `float` or `base64`. |
| `GET /llm/v1/models`, `GET /llm/v1/models/{id}` | `LLM_MODELS`. Any model name is accepted on requests (and echoed back) unless `LLM_REQUIRE_KNOWN_MODEL=true`, which makes others 404 `model_not_found`. |

- **Errors** are OpenAI-shaped: `{"error": {"message", "type", "param", "code"}}`, e.g. 400 `invalid_request_error` with `param` naming the field, 401 `invalid_api_key`, 404 `model_not_found`, 429 `rate_limit_exceeded` with `Retry-After`. With `RATE_LIMIT_RPM` set, responses also carry `x-ratelimit-limit-requests`, `x-ratelimit-remaining-requests` and `x-ratelimit-reset-requests`.
- **Chaos:** `X-Force-Error`, `X-Force-Latency`, `ERROR_RATE` and the other chaos settings apply as on `/v1` (before the answer starts). For streams, `X-Force-Stream-Drop: N` cuts the connection after N chunks and `X-Force-Stream-Error: N` sends an error object as the next chunk and ends without `[DONE]`.
- Nothing is sent to a real model; the answers do not depend on the question beyond quoting a few of its words.

```bash
curl -s "$B/llm/v1/chat/completions" -H 'Content-Type: application/json' \
  -d '{"model":"mock-chat-large","messages":[{"role":"user","content":"Summarize our Q3 plan."}],"max_tokens":60}'
curl -N "$B/llm/v1/chat/completions" -H 'Content-Type: application/json' \
  -d '{"model":"mock-chat-large","stream":true,"stream_options":{"include_usage":true},"messages":[{"role":"user","content":"Hi"}]}'
```

```python
from openai import OpenAI
client = OpenAI(base_url="https://<your-host>/llm/v1", api_key="demo-token")  # AUTH_MODE=bearer
r = client.chat.completions.create(model="mock-chat-large", messages=[{"role": "user", "content": "Hello"}])
print(r.choices[0].message.content, r.usage)
```

The dashboard's **Protocols** page shows the base URL and models, holds the LLM settings, and has a chat console (plain or streamed, JSON output, a forced tool call, max_tokens and seed) that shows the answer and the token usage.

---

## MCP server

`/mcp` is a mock [Model Context Protocol](https://modelcontextprotocol.io) server over the Streamable HTTP transport. Give an MCP client, agent platform or MCP gateway the URL `$B/mcp`. Its tools, resources and prompts read and change the same data as every other protocol, so a record created through an MCP tool shows up on `/v1`, GraphQL, OData, the change feeds and the webhooks.

**Two protocol eras on one endpoint** (the 2026-07-28 revision calls this a dual-era server):

| | 2026-07-28 (stateless) | 2025-11-25, 2025-06-18, 2025-03-26 (sessions) |
|---|---|---|
| Start | Nothing; optionally `server/discover` | `initialize` → `Mcp-Session-Id` header, then `notifications/initialized` |
| Every request | `params._meta` with `io.modelcontextprotocol/protocolVersion` and `clientCapabilities`; headers `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name` (tools/call, prompts/get, resources/read) and `Mcp-Param-*` for `x-mcp-header` arguments, checked against the body (400, `-32020` HeaderMismatch); `Accept` with `application/json` and `text/event-stream` | `Mcp-Session-Id` (404 when unknown or expired); `MCP-Protocol-Version` from 2025-06-18 |
| Results | `resultType: "complete"`, `_meta.serverInfo`, `ttlMs` + `cacheScope` on the cacheable lists and reads | as in that revision |
| Server notifications | `subscriptions/listen` (SSE stream: acknowledgement, then `tools/list_changed`, `resources/list_changed`, `resources/updated` tagged with the subscription id) | `GET /mcp` stream for the session, `resources/subscribe` / `unsubscribe` |
| Other | unknown method → 404 + `-32601`; an unsupported version → 400 + `-32022` with `supported`; `GET`/`DELETE` → 405 | `ping`, `logging/setLevel`, `DELETE /mcp` ends the session |

| Capability | What it offers |
|---|---|
| Tools | `search_employees` (its `department` argument is `x-mcp-header: Department`), `get_employee`, `create_employee`, `update_employee` (merge patch), `delete_employee`, the same for products, `list_departments`, `get_department`, `create_department`, `list_categories`, `get_category`, `create_category`, `get_stats`, `list_files`, `read_file`, `echo`, `long_running_task` (progress notifications; closing the stream cancels it), `simulate_error`. Each has an input schema, annotations (`readOnlyHint`, `destructiveHint`, …) and, for the lists, an `outputSchema` with `structuredContent`. Not found, validation, conflicts and bad arguments are tool errors (`isError: true`); an unknown tool is JSON-RPC `-32602`. `MCP_ALLOW_WRITES=false` hides the write tools. |
| Resources | `att://stats`, `att://departments/{id}`, `att://categories/{id}`, `att://files/{id}` (listed, paginated with `nextCursor`), plus templates for employees and products. Files come back as text or base64 `blob`. Not found: `-32602` (2026-07-28) or `-32002` (older versions). |
| Prompts | `summarize_department`, `draft_welcome_email`, `compare_products`, each with the records embedded as resources; `completion/complete` suggests ids. |
| Responses | JSON, or an SSE stream (`MCP_RESPONSE_MODE`): by default a `tools/call` with `_meta.progressToken` streams `notifications/progress` before the result. A per-request log level (`io.modelcontextprotocol/logLevel`, or `logging/setLevel` in a session) adds `notifications/message`. |

- **Auth:** `AUTH_MODE` applies to `/mcp`. In the `oauth2` mode, reading needs scope `read` and the write tools need `write`. A 401 with a Bearer challenge carries `resource_metadata` pointing at `/.well-known/oauth-protected-resource/mcp`, which names this tool's OAuth server; with dynamic client registration (open by default) and PKCE an OAuth-capable MCP client can sign in on its own. A `resource` parameter (RFC 8707) on the authorize and token requests is added to the token's audience.
- **Errors** before the request reaches MCP (auth, rate limit, required headers, `X-Force-Error`) are JSON-RPC error objects with their real HTTP status (401, 429, 503, …).
- **Chaos:** `X-Force-MCP-Error: tool` turns a tool call into a tool error, `rpc` or `rpc:<code>` returns a JSON-RPC error, `drop` closes the connection.
- **Not built:** the deprecated HTTP+SSE transport (2024-11-05), JSON-RPC batches, server-to-client requests (sampling, elicitation, roots, or their 2026-07-28 replacement, multi round-trip input requests), the tasks extension, and client ID metadata documents (dynamic client registration is offered instead).

```bash
H='-H Content-Type:application/json -H Accept:application/json,text/event-stream -H MCP-Protocol-Version:2026-07-28'
META='"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{}}'
curl -s "$B/mcp" $H -H 'Mcp-Method: tools/list' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{$META}}"
curl -s "$B/mcp" $H -H 'Mcp-Method: tools/call' -H 'Mcp-Name: get_employee' \
  -d "{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/call\",\"params\":{\"name\":\"get_employee\",\"arguments\":{\"id\":1},$META}}"
```

The dashboard's **Protocols** page holds the MCP settings and a console that sends any request as a 2026-07-28 client or as a session-based 2025 client (it initializes for you), showing streamed notifications and the result.

### Retail MCP server (/mcp/retail)

A second, small MCP server on the same transport: a retail customer-service server named `mcp-retail-server` (version `0.1.0`), for demos where a gateway exposes a remote MCP server as a secure proxy. It is **open by default** (`MCP_RETAIL_AUTH=none`: no credentials, whatever `AUTH_MODE` is), so the security the gateway adds is the visible difference. Rate limiting, `REQUIRED_HEADERS` and chaos still apply. `MCP_RETAIL_AUTH=lab` puts it behind `AUTH_MODE` like everything else; `MCP_RETAIL_ENABLED=false` (or `MCP_ENABLED=false`) turns it off. Both protocol eras work as on `/mcp`, with their own sessions.

| Capability | What it offers |
|---|---|
| Tools | `cancel_my_order`, `check_product_availability` (by `productId`, `sku` or a name `query`, with a `quantity`), `contact_support` (returns a ticket number), `return_policy` (optionally for one `productId`: clearance items are final sale), `shipping_policy` (`domestic` / `international`), `track_order` (status, carrier, tracking number, events). |
| Resources | `retail://policies/returns`, `retail://policies/shipping` (Markdown), `retail://support/contact`, `retail://orders/samples`; templates `retail://orders/{orderId}` and `retail://products/{productId}/availability`. |
| Prompts | `order_status_update`, `help_with_return`, `product_recommendation`, with the order, policy or product embedded; `completion/complete` suggests order numbers and product ids. |

Products are the lab's own, so availability matches `/v1/products` (a `PATCH` to `stockQty` shows up at once). **Orders are canned:** any `ORD-` plus five digits is an order computed from its number (status, items from the product list, carrier), the same for everyone and every call; dates move with the calendar. `ORD-10001` to `ORD-10006` cover the statuses: processing, pending payment, shipped, out for delivery, delivered, cancelled. `cancel_my_order` and `contact_support` answer as if they acted but store nothing, so a room full of people can cancel the same order without tripping over each other.

```bash
curl -s "$B/mcp/retail" $H -H 'Mcp-Method: tools/call' -H 'Mcp-Name: track_order' \
  -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"track_order\",\"arguments\":{\"orderId\":\"ORD-10003\"},$META}}"
```

### Tool access control (MCP)

Which agent may call which tool. A gateway in front of an MCP server usually makes this decision; the MCP server can make it too, as a reference to demo or to compare a gateway against. It is **off by default** (`MCP_TOOL_ACL=false`), so a gateway under test does the enforcing, and it can be switched on globally or in a settings profile:

| Check | Without it |
|---|---|
| The caller's JWT (auth mode `jwt` or `oauth2`) | 401, with a detail saying the access control needs a JWT |
| The base scope `mcp:access` (`MCP_TOOL_ACL_BASE_SCOPE`; blank = none) on **every** MCP request | 403 `insufficient_scope` (`WWW-Authenticate: Bearer … scope="mcp:access"`): a suspended agent gets nothing through, not even `tools/list` |
| `tool:<name>`, or `tool:*`, on each `tools/call` | A tool error (HTTP 200, `isError: true`, "Access denied: … lacks the scope \"tool:get_employee\"", `structuredContent: {error: "access_denied", tool, requiredScope}`): the tools stay visible, the call is denied, nothing runs |

No grant, no call: a tool is denied unless a scope allows it. `MCP_TOOLS` (comma separated, blank = all) narrows the tools the server offers. Every decision (who, which tool, allowed or not, the scope needed, why, the request id) goes to an in-memory log (the last 500). The protected resource metadata lists `mcp:access` and the `tool:*` scopes when the access control is on.

**The demo** (dashboard → **Tool access** → *Set up the demo*, or `POST /admin/api/tool-acl/demo`) creates the profile `/p/tool-acl` (auth mode `jwt`, the tools `search_employees`, `get_employee`, `search_products` and `update_product`, access control on) and three agents, OAuth clients whose scopes are their grants:

| Agent | Scopes | search_employees | get_employee (salary) | search_products | update_product (write) |
|---|---|---|---|---|---|
| `alice-agent` (admin) | `mcp:access` + all four `tool:` scopes | ✓ | ✓ | ✓ | ✓ |
| `bob-agent` (developer) | `mcp:access tool:search_employees tool:search_products` | ✓ | denied | ✓ | denied |
| `carol-agent` (suspended) | `tool:search_employees` (no `mcp:access`) | 403 | 403 | 403 | 403 |

Agents get tokens with `client_credentials` from `/oauth/token` and call `/p/tool-acl/mcp`. The page has the switch (on: this tool enforces; off: pass-through, for a gateway in front, with this tool as the token issuer and the backend), a grant matrix (click to grant or revoke; the next token carries the change), a try-it that shows the token's claims and the result, *Run all* (every agent × every tool), the decision log and *Copy policy JSON* (tool → required scopes → allowed agents, to configure a gateway with). Nothing outside the profile changes; the global `/mcp` keeps all 22 tools.

```bash
SECRET='<bob-agent secret: GET /admin/api/tool-acl>'
TOKEN=$(curl -s -u "bob-agent:$SECRET" -d grant_type=client_credentials "$B/oauth/token" | sed -E 's/.*"access_token":"([^"]+)".*/\1/')
curl -s "$B/p/tool-acl/mcp" -H "Authorization: Bearer $TOKEN" $H -H 'Mcp-Method: tools/call' -H 'Mcp-Name: get_employee' \
  -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/call\",\"params\":{\"name\":\"get_employee\",\"arguments\":{\"id\":1},$META}}"
# → result.isError: true, "Access denied: bob-agent may not call get_employee; the token lacks the scope \"tool:get_employee\"."
```

Admin API: `GET /admin/api/tool-acl` (the demo, agents with secrets, policy), `PATCH /admin/api/tool-acl` `{"enabled": false}`, `POST /admin/api/tool-acl/demo` (create or reset; secrets are kept), `GET|DELETE /admin/api/tool-acl/decisions?after=<seq>`. Postman: the *Tool access control (MCP)* folder, or the standalone `postman/Tool-Access-Control.postman_collection.json`.

---

## A2A agent

`/a2a` is a mock [Agent2Agent (A2A)](https://a2a-protocol.org) agent for testing agent platforms, orchestrators and A2A gateways. It answers plain-language questions about the mock company (the same employees, products, departments and categories as every other API) and can change that data. Matching is rule-based, with no LLM, so the same question always gets the same kind of answer.

**Discovery and versions.** The Agent Card is at `$B/.well-known/agent-card.json` (always open; also `/a2a/.well-known/agent-card.json`). Its `supportedInterfaces` list:

| Interface | URL | Notes |
|---|---|---|
| JSON-RPC, A2A 1.0 | `$B/a2a` | Header `A2A-Version: 1.0`; methods `SendMessage`, `SendStreamingMessage`, `GetTask`, `ListTasks`, `CancelTask`, `SubscribeToTask`, `Create/Get/List/DeleteTaskPushNotificationConfig`, `GetExtendedAgentCard` |
| HTTP+JSON, A2A 1.0 | `$B/a2a/rest` | `POST /message:send`, `POST /message:stream`, `GET /tasks`, `GET /tasks/{id}`, `POST /tasks/{id}:cancel`, `GET /tasks/{id}:subscribe`, `…/pushNotificationConfigs`, `GET /extendedAgentCard`; errors as `google.rpc.Status` |
| JSON-RPC, A2A 0.3 | `$B/a2a/v0.3` | `message/send`, `message/stream`, `tasks/get`, `tasks/cancel`, `tasks/resubscribe`, `tasks/pushNotificationConfig/*`, `agent/getAuthenticatedExtendedCard`; 0.3 card at `/a2a/v0.3/.well-known/agent-card.json`. `/a2a` without an `A2A-Version` header is 0.3 too, as the spec requires. |

**What it understands** (skills on the card):

| Ask | Answer |
|---|---|
| "Hello", "help" | A direct `Message` (no task) listing what it can do |
| "Who works in Engineering at level L5?", "highest paid managers", "inactive employees", "show employee 12" | Employee search or one employee |
| "Products under $50 that are in stock", "cheapest products in Electronics", "product 7" | Product search or one product |
| "How many employees do we have?", "stock value", "list departments", "list categories" | Statistics and lists |
| "Set employee 12 title to Staff Engineer", "create department Research code RND", "delete product 9" | Changes (`A2A_ALLOW_WRITES`); deletes stop at `TASK_STATE_INPUT_REQUIRED` until you answer "yes" on the same `taskId` |
| A data part `{"tool": "search_employees", "arguments": {…}}` | Runs any of the 22 operations the MCP server offers, with exact arguments (the extended card's extra skill) |
| Anything else ("the weather in Boston") | `TASK_STATE_REJECTED` with an explanation |

- **Tasks** go `SUBMITTED → WORKING → COMPLETED` over `A2A_WORK_MS`, with an `answer` artifact (text, streamed in chunks with `append` / `lastChunk`) and a `data` artifact (the JSON result). A missing record ends `TASK_STATE_FAILED`. Tasks have `history` (status timestamps are on `status.timestamp`; the 1.0 Task has no created/modified fields, and `ListTasks` lists the most recently updated first) and are kept in memory (`A2A_TASK_RETENTION`; lost on restart). With auth on, callers only see their own tasks.
- **Delivery:** `SendMessage` waits for the result unless `configuration.returnImmediately` (1.0) or `blocking: false` (0.3); then poll `GetTask`, open `SubscribeToTask`, or register a push notification config (in the request or with the push methods). Push notifications POST each `StreamResponse` event to your URL with the configured `Authorization` and `X-A2A-Notification-Token`; point one at `$B/hooks/a2a` to watch them on the Inspector.
- **Auth:** `AUTH_MODE` applies, and the card's `securitySchemes` describe it. In the `oauth2` mode, questions need scope `read` and changes `write`. `GetExtendedAgentCard` needs credentials (with `AUTH_MODE=none` it returns -32007).
- **Errors** use the A2A codes (`-32001` TaskNotFound, `-32002` TaskNotCancelable, `-32004` UnsupportedOperation, `-32005` ContentTypeNotSupported, `-32007`, `-32009` VersionNotSupported, `-32602` with `google.rpc.BadRequest` field violations) with a `google.rpc.ErrorInfo` in `data`. Auth, rate-limit and chaos errors keep their HTTP status.
- **Chaos:** `X-Force-A2A-Error: fail | reject | input-required | auth-required` ends the task in that state; `rpc` / `rpc:<code>` returns a JSON-RPC error; `drop` cuts a stream after its second event.

```bash
curl -s "$B/.well-known/agent-card.json"
curl -s "$B/a2a" -H 'A2A-Version: 1.0' -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"SendMessage","params":{"message":{"messageId":"m1","role":"ROLE_USER","parts":[{"text":"Who works in Engineering at level L5?"}]}}}'
curl -N "$B/a2a/rest/message:stream" -H 'A2A-Version: 1.0' -H 'Content-Type: application/a2a+json' -d '{"message":{"messageId":"m2","role":"ROLE_USER","parts":[{"text":"Products under $50 that are in stock"}]}}'
```

The dashboard's **Protocols → A2A** tab shows the card's interfaces, holds the settings, and has a console that talks to the agent over any interface (streamed or not), continues input-required tasks, and gets, cancels and lists tasks.

---

## S3-compatible API

The file pool is also served as an **S3 bucket**, so a platform's S3 connector (or any AWS SDK, the AWS CLI, rclone, …) can list, read, write and delete the tool's files. It works the same whether the files are stored on local disk or in an S3 bucket behind the tool (`FILE_STORE`). The `S3_API_*` settings below are the credentials *clients* use; they are unrelated to the `S3_*` variables that choose where the tool itself stores files.

What a client needs:

| Setting | Value |
|---|---|
| Endpoint / service URL | the tool's base URL, e.g. `https://my-api-test-tool.fly.dev` |
| Access key ID / secret access key | `S3_API_ACCESS_KEY_ID` / `S3_API_SECRET_ACCESS_KEY` (default `demo-access-key` / `demo-secret-key`) |
| Region | `S3_API_REGION` (default `us-east-1`) |
| Addressing | **path-style** ("force path style"): requests go to `<base>/<bucket>/<key>` |
| Bucket | `S3_API_BUCKET` (default `files`) |

- **Objects:** every file in the pool is an object keyed by its file name (`employees.csv`, …). Uploads through the S3 API can use any key, including folder-style keys (`in/2026/orders.csv`); the file gets the last path segment as its name and the full key is stored with it (`s3.key` in `/v1/files`). Putting an existing key replaces that object. If two pool files share a name, the newest one is the object.
- **Operations:** ListBuckets, HeadBucket, GetBucketLocation, GetBucketVersioning/GetBucketAcl (fixed answers), ListObjectsV2 and ListObjects (prefix, delimiter → CommonPrefixes, max-keys, continuation tokens / markers, start-after, `encoding-type=url`), GetObject and HeadObject (Range → 206/416, If-Match / If-None-Match / If-Modified-Since / If-Unmodified-Since, `response-content-type` etc.), PutObject (user metadata `x-amz-meta-*`, Content-Type, Cache-Control and friends are kept), CopyObject (COPY or REPLACE metadata, `x-amz-copy-source-if-*`), DeleteObject (204, also for missing keys), DeleteObjects (with Quiet), multipart uploads (Create, UploadPart, ListParts, Complete, Abort, ListMultipartUploads; parts of at least 5 MiB except the last, ETags `"<md5>-<parts>"`). Anything else (tagging, ACL writes, versioning, lifecycle, UploadPartCopy, …) answers `501 NotImplemented`.
- **Authentication:** real AWS Signature Version 4, in the `Authorization` header or as a presigned URL (`X-Amz-*` query parameters, up to 7 days). The credential scope must use the configured region (`AuthorizationHeaderMalformed` with the expected region otherwise) and the clock must be within 15 minutes. Payloads may be a hex SHA-256 (checked), `UNSIGNED-PAYLOAD`, or aws-chunked streaming (`STREAMING-AWS4-HMAC-SHA256-PAYLOAD` with every chunk signature checked, `STREAMING-UNSIGNED-PAYLOAD-TRAILER` and the signed trailer variant, as newer SDKs send). `Content-MD5` and `x-amz-checksum-crc32|sha1|sha256` (header or trailer) are verified. SigV2 and anonymous requests are refused. `AUTH_MODE` does not apply to the S3 API.
- **Shared behaviour:** the rate limit, required headers, chaos (`X-Force-Error`, error rate, latency) and the inspector apply as on every protocol; errors use the S3 XML format (`<Error><Code>NoSuchKey</Code><Message>…</Message><RequestId>…</RequestId></Error>`). Uploads, downloads and deletes fire the file webhooks with `"via": "s3"`.
- **ETags:** objects written through the S3 API have MD5 ETags like AWS; files that arrived through other protocols have their SHA-256 as the ETag.
- **Not supported:** virtual-hosted-style addressing unless your DNS sends `<bucket>.<host>` to the tool, more than one bucket, object versions, and server-side encryption headers (ignored).

```bash
# curl 7.75+ signs requests itself
S3="--aws-sigv4 aws:amz:us-east-1:s3 --user demo-access-key:demo-secret-key"
curl -s $S3 "$B/files?list-type=2&prefix=in%2F&delimiter=%2F"
curl -s $S3 -T orders.csv "$B/files/in/2026/orders.csv"
curl -s $S3 -o employees.csv "$B/files/employees.csv"
curl -s $S3 -X DELETE "$B/files/in/2026/orders.csv"

# AWS CLI (uses path-style with --endpoint-url)
export AWS_ACCESS_KEY_ID=demo-access-key AWS_SECRET_ACCESS_KEY=demo-secret-key AWS_REGION=us-east-1
aws --endpoint-url "$B" s3 ls s3://files/
aws --endpoint-url "$B" s3 cp report.pdf s3://files/reports/report.pdf
```

```js
// AWS SDK for JavaScript v3
const { S3Client, ListObjectsV2Command } = require('@aws-sdk/client-s3');
const s3 = new S3Client({ endpoint: process.env.B, region: 'us-east-1', forcePathStyle: true,
  credentials: { accessKeyId: 'demo-access-key', secretAccessKey: 'demo-secret-key' } });
console.log((await s3.send(new ListObjectsV2Command({ Bucket: 'files' }))).Contents.map((o) => o.Key));
```

Change the keys from the demo values before sharing the URL (Protocols page or `S3_API_*`). The dashboard's **Protocols** page shows the connection details, holds the settings and has a console that signs requests in the browser. The test suite exercises the API with the AWS SDK for JavaScript v3 and curl; other clients (AWS CLI, boto3, rclone, your platform's connector) have not been verified yet.

---

## Inspector

Send anything to any non-reserved path and it shows up live on the dashboard's **Inspector** page with:

- the actual path, method and query;
- all headers, the client IP, and the body (pretty JSON, form fields, XML or text, multipart parts with file downloads, or hex for binary);
- detected auth: Basic username, decoded JWT header and claims, API-key headers and query parameters;
- the response that was sent and the duration.

```bash
curl -s -X POST "$B/hooks/order-created?env=dev" -H 'Content-Type: application/json' -d '{"orderId":42}'
# {"status":"captured","id":"…","method":"POST","path":"/hooks/order-created",…}
```

- **Default response:** status, content type, body, headers and delay (`INSPECTOR_RESPONSE_*`).
- **Path rules** (first match wins) support `*`, `**`, `{param}` and templates. For example:

  ```json
  [{ "method": "POST", "path": "/hooks/{name}", "status": 202,
     "body": { "ok": true, "hook": "{{params.name}}", "id": "{{uuid}}" },
     "headers": [{ "name": "X-Hook", "value": "{{params.name}}" }], "delayMs": 0 }]
  ```

  Available templates: `{{uuid}}`, `{{now}}`, `{{nowEpoch}}`, `{{id}}`, `{{path}}`, `{{method}}`, `{{params.x}}`, `{{query.x}}`, `{{body.x}}`, `{{baseUrl}}`.
- **Detail pane:** copy as curl, replay (to this server or any URL), and auto-forward every capture to a target URL (the original path is appended).
- **Housekeeping:** export JSON, delete a single capture (× on its row, or `DELETE /admin/api/inspector/{id}`), or clear all. The last `INSPECTOR_RETENTION` captures are kept.
- **API traffic:** `/v1/*`, `/soap/*`, `/ws/*` upgrades (recorded as 101 when accepted), `/sse/*` streams (recorded when they end), `/graphql`, `/odata/*`, S3 API calls and `/oauth/*` calls are recorded with their real responses, including requests rejected early (bad JSON, missing headers, auth, rate limit) and connections dropped by chaos (shown as *dropped*). Filter by source (webhooks / mock API / SOAP / WebSocket / SSE / GraphQL / OData / S3 API / OAuth) or switch it off with **Record API calls** (`INSPECTOR_LOG_ALL`). Streamed file uploads show their size only.

---

## Outgoing webhooks

The **Webhooks** page sends a POST to your integration whenever mock data changes or something happens to a file in the pool, so you can test flows that start from an event. Add as many webhooks as you like; each one has:

| Field | Meaning |
|---|---|
| URL | The http(s) endpoint that receives the POST. "Use this tool's inspector" points it at this server so the delivery shows up on the Inspector page. |
| Resources | Data: all (`*`), or any of `employees`, `products`, `departments`, `categories`. Files: `files` (the shared file pool). One webhook can watch both. |
| Events | `created`, `updated` (data), `uploaded`, `downloaded` (files), `deleted` (both). Default: created and updated for data, uploaded for files. Events that cannot happen for the chosen resources are rejected. |
| Include the record | Adds the record as `data` (never on deletes) |
| Signing secret | Adds `X-Webhook-Signature: sha256=<hex HMAC-SHA256(secret, "<X-Webhook-Timestamp>.<raw body>")>` |
| Extra headers | Credentials your receiver expects, e.g. `X-API-Key` (`X-Webhook-*`, `Content-Type` and `Host` are reserved) |
| Enabled | Pause one webhook without deleting it |

Changes through every protocol fire them: `/v1`, SOAP, GraphQL, OData and the back office. Seeding does not.

File events fire once the operation has completed, whatever the file protocol: uploads by multipart, raw, base64, tus (on the last chunk), presigned PUT (for S3, when the tool next sees the object) and the Files page; downloads (200 or 206) by download, range, chunked, base64, presigned GET and the Files page (`HEAD` and `304` do not count; with `FILE_STORE=s3` a presigned GET is served by the bucket, so the tool cannot see it); deletes through `/v1/files/{id}` and the Files page. Failed or rolled-back uploads and regenerated sample files do not fire. A file event adds:

```json
{"event": "files.downloaded", "resource": "files", "resourceId": "f_Xq3…", "href": "https://your-app.fly.dev/v1/files/f_Xq3…",
 "via": "download", "file": {"id": "f_Xq3…", "name": "report.pdf", "contentType": "application/pdf", "size": 48213, "sha256": "…"},
 "status": 206, "range": "bytes 0-1023/48213", "bytes": 1024}
```

`via` is one of `multipart`, `raw`, `base64`, `tus`, `presigned`, `download`, `chunked`, `api` (a `/v1` delete) or `dashboard`; `status`, `range` and `bytes` are only on downloads. Webhooks are stored in the database, so they survive restarts and re-seeding.

```http
POST https://your-integration.example.com/hooks/employees
Content-Type: application/json
X-Webhook-Id: wh_3f9c…
X-Webhook-Event: employees.created
X-Webhook-Delivery: dlv_8a21…
X-Webhook-Timestamp: 1767225600
X-Webhook-Signature: sha256=…

{"id": "dlv_8a21…", "event": "employees.created", "type": "created", "resource": "employees", "resourceId": 42,
 "href": "https://your-app.fly.dev/v1/employees/42", "occurredAt": "2026-01-01T00:00:00.000Z", "webhookId": "wh_3f9c…"}
```

- `href` is the record on `/v1`; fetch it for the full record (with your `/v1` credentials), or turn on *Include the record*.
- There is one attempt per event, with no automatic retries. A delivery is OK when the receiver answers 2xx within `WEBHOOK_TIMEOUT_MS`. Every delivery is logged (request headers and body, response status, headers and body, time taken); custom header values are logged as `(set)`. **Test** sends a delivery for the first record of the webhook's resource (marked `"test": true`); **Resend** repeats a logged delivery with a new delivery id and a fresh signature.
- `WEBHOOKS_ENABLED=false` pauses every webhook. The log keeps the last `WEBHOOK_DELIVERY_RETENTION` deliveries.
- Admin API: `GET|POST /admin/api/webhooks`, `GET|PATCH|DELETE /admin/api/webhooks/{id}`, `POST /admin/api/webhooks/{id}/test`, `GET|DELETE /admin/api/webhooks/deliveries`, `GET /admin/api/webhooks/deliveries/{id}`, `POST /admin/api/webhooks/deliveries/{id}/redeliver` (documented in the admin spec). Secrets are write-only: the API returns `hasSecret` and, for secrets of 12+ characters, the last 4 characters.

```bash
# Webhook for new employees (add -u "admin:$ADMIN_PASSWORD" when a dashboard password is set)
curl -s -X POST "$B/admin/api/webhooks" -H 'Content-Type: application/json' \
  -d '{"name":"New employees","url":"https://example.com/hooks/employees","resources":["employees"],"events":["created"],"secret":"change-me"}'
# Check a signature on the receiving side
printf '%s.%s' "$TIMESTAMP" "$RAW_BODY" | openssl dgst -sha256 -hmac 'change-me' | sed 's/^.* /sha256=/'
```

---

## Observability: metrics and traces

The tool can report its own activity to an external dashboard, so you can watch and measure the calls your integrations make (rates, latencies, errors, chaos) next to your other systems. Two ways, usable together:

- **Pull:** `GET /metrics` serves Prometheus text. Fly.io, Prometheus, Grafana Alloy/Agent and most collectors can scrape it. On by default (`METRICS_ENABLED`); set `METRICS_TOKEN` to require a Bearer token.
- **Push:** set `OTEL_EXPORTER_OTLP_ENDPOINT` and the tool sends the same metrics, one trace span per API request, and logs (an access log per API request linked to its span, plus its own warnings and errors) over OTLP/HTTP to any OpenTelemetry backend. It uses the standard `OTEL_*` variables, so the setup is the same as for any OpenTelemetry-instrumented app. Every setting can also be changed live on **Settings → telemetry**.

The exporter is built in (`src/services/telemetry.js`, `src/util/otlpProto.js`), not the OpenTelemetry SDK, in line with the other wire formats here: `http/protobuf` (the default, accepted everywhere) and `http/json`. gRPC isn't built in; if a backend only takes gRPC, send to an [OpenTelemetry Collector](https://opentelemetry.io/docs/collector/) and let it forward.

### What is measured

Metric names follow the OpenTelemetry semantic conventions. `/metrics` spells them the way an OTLP-to-Prometheus bridge does (dots become underscores, plus unit and `_total` suffixes), so a dashboard built on scraped metrics also works on pushed ones.

| Metric (Prometheus name) | Type | Labels |
|---|---|---|
| `http_server_request_duration_seconds` | histogram | `att_protocol` (`v1`, `soap`, `ws`, `sse`, `graphql`, `odata`, `llm`, `mcp`, `a2a`, `s3`, `oauth`, `inspector`, plus `platform`, `admin`, `ui` for the tool's own pages), `http_route` (ids become `{id}`, inspector paths `/*`), `http_request_method`, `http_response_status_code`, `att_profile`, `error_type` (5xx, or `aborted` when the connection closed first) |
| `http_server_active_requests` | gauge | — (includes open streams) |
| `att_chaos_injections_total` | counter | `att_protocol`, `att_chaos_type` (`503`, `timeout`, `reset`, `slow-drip`, `status-418`, …) |
| `att_data_changes_total` | counter | `att_resource`, `att_change_type` (created, updated, deleted; any protocol) |
| `att_file_events_total` | counter | `att_file_event` (uploaded, downloaded, deleted), `att_file_via` (multipart, tus, s3, …) |
| `att_webhook_deliveries_total`, `att_webhook_delivery_duration_seconds` | counter, histogram | `att_webhook_outcome` (success, http-error, no-response) |
| `att_oauth_tokens_total` | counter | `oauth_grant_type` |
| `att_websocket_connections`, `att_mcp_sessions`, `att_a2a_tasks` | gauge | — |
| `process_cpu_time_seconds_total`, `process_memory_usage_bytes`, `v8js_memory_heap_used_bytes`, `nodejs_eventloop_delay_p99_seconds`, `process_uptime_seconds` | | `cpu_mode` on CPU time |
| `target_info` | | resource attributes (`service_name`, `service_version`, `vcs_ref_head_revision`, …) |

**Traces:** one server span per request to an API under test (every protocol, OAuth and the inspector catch-all; not the dashboard, admin API, `/health` or `/metrics`). The span is named `<METHOD> <route>` and carries the status, path, client address, user agent, settings profile, injected chaos type, and `att.request_id` / `att.correlation_id`, so a slow or failed span leads straight to its capture on the Inspector page (with `INSPECTOR_LOG_ALL`). A request with a W3C `traceparent` header joins the caller's trace: call the tool from an instrumented integration and its spans appear under your flow's trace. 5xx responses and dropped connections mark the span as an error.

**Logs:** one access-log record per request to an API under test (`TELEMETRY_ACCESS_LOGS=all`, or `errors` for 4xx, 5xx and dropped connections only), with a one-line body such as `GET /v1/employees/7 200 12 ms`, the span's attributes plus `att.duration_ms`, severity INFO / WARN (4xx) / ERROR (5xx, dropped), and the span's trace and span ids, so backends show the log next to its trace (New Relic "logs in context", Grafana's trace-to-logs). The tool's own log lines at `LOG_LEVEL` and above (failed webhook deliveries, unexpected server errors, startup) go out too, with `att.log.kind=tool` (access logs have `att.log.kind=access`). The exporter's own failure warnings are printed only, never exported.

Every request is measured, including those rejected before they reach a handler (unknown profile, bad body, auth, rate limit, chaos). Route labels are templates and each metric is capped at 2000 label sets (beyond that, new ones are counted under `otel_metric_overflow="true"`), so scanners hitting random paths can't blow up a metrics backend.

Exports larger than 900 KB are split into several requests (New Relic, for one, rejects payloads of 1 MB or more). With `OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE=delta`, counters and histograms are exported as the change since the last successful export; if an export fails, its increments go out with the next one.

`/health` (`settings.telemetry`) shows what is on, the export endpoint's origin (never the headers), and the last export of each signal with its error; the Overview page warns while an export is failing.

### Grafana Cloud

1. In the Grafana Cloud portal, open your stack and the **OpenTelemetry (OTLP)** tile → **Configure**. Note the **OTLP endpoint** (`https://otlp-gateway-<zone>.grafana.net/otlp`) and the **instance ID**, and generate an API token.
2. Build the header value: `echo -n '<instance id>:<token>' | base64` (one line; `base64 -w0` on Linux).
3. Set (Fly secrets, `.env`, or Settings → telemetry):

   ```bash
   OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp-gateway-<zone>.grafana.net/otlp
   OTEL_EXPORTER_OTLP_HEADERS=Authorization=Basic%20<base64 from step 2>
   OTEL_SERVICE_NAME=api-test-tool-lab
   OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=lab
   ```

   The space after `Basic` must be written `%20`. On Fly: `fly secrets set OTEL_EXPORTER_OTLP_ENDPOINT=… OTEL_EXPORTER_OTLP_HEADERS='Authorization=Basic%20…'`.
4. Make a few calls, then in Grafana: **Explore → Tempo** for traces (service `api-test-tool-lab`), and **Explore → Prometheus** (your stack's Mimir data source) for metrics. Useful queries:

   ```promql
   # requests per second, by protocol
   sum by (att_protocol) (rate(http_server_request_duration_seconds_count[5m]))
   # 95th percentile latency, by route
   histogram_quantile(0.95, sum by (le, http_route) (rate(http_server_request_duration_seconds_bucket{att_protocol!~"platform|admin|ui"}[5m])))
   # share of 5xx responses
   sum(rate(http_server_request_duration_seconds_count{http_response_status_code=~"5.."}[5m])) / sum(rate(http_server_request_duration_seconds_count[5m]))
   # chaos injected in the last hour, by type
   sum by (att_chaos_type) (increase(att_chaos_injections_total[1h]))
   ```

Pushed metrics get a `job` label from `service.name`, so give each deployment its own `OTEL_SERVICE_NAME` (e.g. `api-test-tool-lab`, `api-test-tool-fly`) to tell them apart.

### Other backends

| Backend | `OTEL_EXPORTER_OTLP_ENDPOINT` | `OTEL_EXPORTER_OTLP_HEADERS` |
|---|---|---|
| Honeycomb | `https://api.honeycomb.io` (EU: `https://api.eu1.honeycomb.io`) | `x-honeycomb-team=<API key>` |
| New Relic | `https://otlp.nr-data.net` (EU: `https://otlp.eu01.nr-data.net`). Keep the default `http/protobuf`, and set `OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE=delta` (New Relic prefers delta; cumulative works but raises ingest) | `api-key=<license key>` |
| Datadog | Send to a Datadog Agent or an OpenTelemetry Collector with OTLP enabled, e.g. `http://<agent host>:4318`, with `OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE=delta` | — |
| SigNoz Cloud | `https://ingest.<region>.signoz.cloud:443` | `signoz-ingestion-key=<key>` |
| Jaeger, SigNoz or a Collector you run | `http://<host>:4318` | — |

Check the vendor's current OTLP docs for the exact endpoint and header; these change from time to time.

### Fly.io metrics, no account needed

The repo's `fly.toml` has a `[metrics]` block, so Fly scrapes `/metrics` and the numbers appear in Fly's managed Grafana (**Metrics** on the app's Fly dashboard, or `https://fly-metrics.net`), next to Fly's own machine metrics. Leave `METRICS_TOKEN` blank on Fly: its scraper can't send a token.

### Local Prometheus and Jaeger

```bash
# Jaeger (traces) with an OTLP receiver on 4318; UI at http://localhost:16686
docker run --rm -d --name jaeger -p 16686:16686 -p 4318:4318 jaegertracing/jaeger:latest
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318 OTEL_METRICS_EXPORTER=none OTEL_LOGS_EXPORTER=none npm start
```

Jaeger takes traces only, hence `OTEL_METRICS_EXPORTER=none` and `OTEL_LOGS_EXPORTER=none`; scrape the metrics with Prometheus instead:

```yaml
# prometheus.yml
scrape_configs:
  - job_name: api-test-tool
    scrape_interval: 15s
    static_configs: [{ targets: ['host.docker.internal:3000'] }]
    # authorization: { credentials: '<METRICS_TOKEN>' }   # when METRICS_TOKEN is set
```

### See exactly what is exported

Point the export at this tool's own Inspector: set `OTEL_EXPORTER_OTLP_PROTOCOL=http/json` and `OTEL_EXPORTER_OTLP_ENDPOINT=$B/otel-debug`, make a call, and the next export shows up as `POST /otel-debug/v1/traces` with a readable OTLP JSON body (metrics follow every `OTEL_METRIC_EXPORT_INTERVAL`). The tool doesn't trace its own exports, so this doesn't loop.

---

## API tester walkthrough

This walkthrough uses the bundled Supplier Order Collaboration spec (`samples/Supplier_Order_Collaboration_OpenAPI_3_1.yaml`).

1. **Load it.** Open **API Tester** and click **Load** next to the sample. You can also upload a file, paste YAML/JSON, or use **Load via URL** (which goes through `/samples/...`). Swagger 2.0 files are converted to OAS 3.0 automatically; try the bundled `Inventory_Swagger_2_0.yaml`.
2. **Read the Spec lint tab.** For this sample it reports:
   - **error `allof-additional-properties`:** `Shipment` is `allOf: [CreateShipmentRequest, {shipmentId, status, …}]`, and `CreateShipmentRequest` has `additionalProperties: false`. Under JSON Schema rules every valid Shipment fails validation, because `shipmentId`, `status` and the rest are "additional" to the first member. The fix is to remove `additionalProperties: false` from `CreateShipmentRequest` and put `unevaluatedProperties: false` on `Shipment` (OAS 3.1).
   - warnings for the placeholder servers and token URL (`example.invalid`);
   - warnings for examples that fail their own schemas (the shipment examples, which follow from the issue above);
   - info that `Idempotency-Key` is required on both POSTs (the tester sends a fresh UUID every time).
3. **Set the target** on the **Target** tab:
   - a base URL override (your implementation's endpoint, for example);
   - an auth profile from the spec's `securitySchemes`: API key (`X-API-Key`), or OAuth2 client credentials with an overridable token URL, client id/secret, scopes and Basic or body client auth. **Test token request** shows the full token exchange. Tokens are cached until they expire.
   - default headers, a timeout, and the **Lenient allOf** toggle.
4. **Try it.** Pick an operation. The form is pre-filled from named examples, then schema examples, then generated values that honour `pattern` (`^PO-[0-9]{10}$`, `^SHP-[0-9]{8}-[0-9]{5}$`, …), `format`, `enum`, limits and nullability. Switch between named examples, edit path, query, header and body values, or pick files from the pool for multipart and binary bodies. Requests go through the server-side proxy, so CORS never applies. You see the full request, the response, the token exchange, and every check:
   - the status code is documented;
   - the `Content-Type` matches;
   - declared headers such as `Location` (on 201) and `ETag` are present;
   - the body matches the schema. Errors show the JSON pointer, a plain-English message, and a hint when the allOf trap is the cause.
5. **Run all.** Operations run in this order: collection POSTs (creates), then collection GETs (lists, which also harvest ids), then item operations, then DELETEs. IDs from `Location` headers and response bodies (`id`, `*Id`) are fed into later path parameters, and you can override any variable. Optional negative tests check that a request without auth gets 401, a missing required field gets 400 or 422, and an unknown id gets 404. Runs are saved in **History** and can be exported as JSON or as a standalone HTML report.
6. **No implementation yet?** Click **Install mock & use as target**. The spec's 2xx examples are served from this tool under `/mock/<spec-name>/…` through inspector rules, including generated `Location` and `ETag` headers. Run all with Lenient allOf off and the shipment responses fail with `additionalProperties` errors; turn it on and they pass. That is the allOf issue in action.

**Load "This tool (live /openapi.json)"** to point the tester at the mock API itself. Set the auth profile to the OAuth2 client credentials scheme with `demo-client` / `demo-secret` and a full contract run passes, including the negative tests.

### SOAP services (WSDL)

The same tester takes a **WSDL 1.1** for SOAP services you expose. Upload or paste the WSDL, or load it by URL (`https://host/OrderService?wsdl`) so imported schemas (`xsd:import`/`xsd:include`, `wsdl:import`) resolve. The kind is detected from the content.

1. **Spec lint** reports what breaks clients and tests: unresolved imports, element/type references that are not defined, `use="encoded"` (SOAP encoding is not supported), placeholder or missing `soap:address`, missing SOAP bindings, overloaded operations, document style with several or `type=` parts, rpc style without a body namespace, `soap:header` parts, and fault messages without one `element=` part.
2. **Target:** the endpoint URL every operation is posted to (defaults to the WSDL address), the SOAP version (Auto = SOAP 1.1 when the WSDL has it), and an auth profile: HTTP Basic, Bearer, API key header, OAuth2 client credentials, or **WS-Security UsernameToken** (PasswordText or PasswordDigest with a fresh nonce and timestamp per request) added to the envelope.
3. **Try it:** pick an operation (and SOAP version); the envelope is generated from the XSD (document/literal or rpc/literal, qualified or unqualified locals, enumerations, patterns, lengths and numeric limits honoured). SOAP 1.1 sends `SOAPAction`; SOAP 1.2 puts `action` in the Content-Type. Each response is checked for: Content-Type for the SOAP version, well-formed XML, envelope version, the expected body element, the body against the XSD (with paths such as `/GetOrderResponse/order/line[2]/qty`), and for faults: a valid fault structure, the HTTP status the binding requires, and declared fault details against their schema.
4. **Run all:** operations run in name order — Create/Add → List/Search → Get → Update and others → Delete — with minimal requests (required elements only). Id-like values (`id`, `*Id`, `*Number`, `*Code`) from responses fill later requests, by field and by `noun.field` (e.g. `employee.id` for `GetEmployee`); add your own in Variables. Negative tests: no credentials (401 or a fault), a missing required element (client fault), an unknown id (fault), malformed XML (client fault).

**Load "This tool (live SOAP WSDL: EmployeeService)"** to run the whole flow against this server's own `/soap` mock: a full run with negative tests passes on SOAP 1.1 and 1.2. "Mock from spec" is OpenAPI-only.

### WebSocket APIs (AsyncAPI or a scenario)

For WebSocket APIs you expose, load an **AsyncAPI 2.x or 3.0** document (upload, paste or URL), or press **New WebSocket scenario** with just a `ws://`/`wss://` URL when there is no contract.

- **Directions:** the document describes your server. In AsyncAPI 3.0, `receive` operations are messages clients send and `send` operations (and replies) are messages the server sends; in 2.x, `publish` is client → server and `subscribe` is server → client. Channels without operations accept their messages in both directions.
- **Spec lint:** no `ws`/`wss` server, placeholder hosts, channels without messages, messages without a payload schema, operations pointing at missing channels, channel parameters.
- **Target:** the server URL (channel addresses are appended), subprotocols to offer, default headers, and an auth profile: Bearer header, API key or token in the query string, API key header, HTTP Basic, or OAuth2 client credentials.
- **Try it:** pick a channel and a message (examples first, then generated from the payload schema); the tester connects, sends, listens for `waitMs`, and closes. Checks: the 101 upgrade, the selected subprotocol, every received message against the channel's server → client schemas, that a reply arrived, the correlated reply (AsyncAPI `correlationId`, or an `id`/`requestId`/`correlationId` field), and a clean close handshake. The Response tab shows the 101 headers and a timed transcript.
- **Run all:** runs a scenario. The automatic one sends each client → server message on its channel and expects a (correlated) reply, and listens on server-only channels. Edit and save your own on the Run all tab, for example:

  ```json
  [
    { "connect": { "channel": "rpc" } },
    { "send": { "jsonrpc": "2.0", "id": 1, "method": "getEmployee", "params": { "id": 1 } } },
    { "expect": { "match": { "/result/id": 1 }, "capture": { "dept": "/result/departmentId" } } },
    { "send": { "jsonrpc": "2.0", "id": 2, "method": "getDepartment", "params": { "id": "{{dept}}" } } },
    { "expect": { "timeoutMs": 3000 } },
    { "ping": {} },
    { "close": 1000 }
  ]
  ```

  Steps: `connect` (`channel`, `address`, `protocols`), `send` (a message, or `{"message": "Name"}` for the contract's sample), `expect` (`timeoutMs`, `match` by JSON pointer, `contains`, `capture`, `correlate`), `listen` (ms), `wait` (ms), `ping`, `close` (code), `expectClose` (code).
- **Negative tests:** no credentials (the upgrade should be rejected with 401; accepting and closing with 1008 is a warning), a malformed message (an error reply or close 1003/1007/1008), an oversized message (close 1009; size on the Target tab), and invalid UTF-8 in a text frame (close 1007).

**Load "This tool (live AsyncAPI: WebSocket channels)"** to run it all against this server's own `/ws` channels.

---

## Facade API sample

Integration platforms often put a **facade** (experience API) in front of systems of record: one call
for the consumer, several calls behind it. [`facade/`](facade/) gives you everything to build one on
top of this tool.

| File | What it is |
|---|---|
| [`facade/Workforce_Catalog_Experience_API_OpenAPI_3_0_1.yaml`](facade/Workforce_Catalog_Experience_API_OpenAPI_3_0_1.yaml) | The facade contract (OpenAPI 3.0.1), with examples for every response. Import it into your API framework. |
| [`facade/DATA_MAPPING.md`](facade/DATA_MAPPING.md) | Per operation: which `/v1` calls to make and in what order, field-by-field mappings, aggregation rules, backend→facade error mapping, and the chaos settings that test each error path. |
| [`facade/facade-app.html`](facade/facade-app.html) | **Acme Front Office** (Experience console): one HTML file (no build, no dependencies) that exercises every operation from a phone or desktop. A settings tab takes the facade URL and credentials (API key, Bearer, Basic, OAuth2 client credentials), a Trace tab records every request and response for debugging, and demo mode answers from the spec's examples so you can show it before the facade exists. |
| [`facade/README.md`](facade/README.md) | How to build, run and contract-test the facade. |

| Facade operation | What it combines |
|---|---|
| `GET /people` | Directory search: name, email or employee number, department and status; a name search runs three field searches in parallel and de-duplicates them |
| `GET /people/{employeeNumber}` | Employee lookup by business key, then manager and active direct reports in parallel; salary, home address and metadata removed; tenure and certification status derived |
| `POST /people/hires` | Department and manager resolved by business key, duplicate-email check, idempotent create, new profile returned |
| `GET /teams` | Every department with its active headcount, counted from the employee records |
| `GET /teams/{departmentCode}/snapshot` | Every member of a department paged in and aggregated: headcount, level mix, tenure, top skills, certifications, ratings, and payroll only with the `compensation.read` scope |
| `GET /catalog/items` | Storefront search: category, availability, price-in-currency and tag filters, business sort orders, opaque page tokens |

Then use the tool around it: **Record API calls** on the Inspector page shows each facade request as its
backend calls (one `X-Correlation-Id`), the Chaos page exercises the facade's error mapping, and loading
the facade spec in the **API tester** and pressing **Run all** contract-tests your implementation.

---

## Postman and Newman

- `postman/API-Test-Tool.postman_collection.json` has 247 requests with test scripts, covering:
  - health, metrics, OpenAPI and discovery;
  - OAuth: token, introspect, revoke, error cases, and dynamic client registration (register, token for the new client, RFC 7592 read and delete, invalid metadata);
  - signed client assertions (RFC 7523): a `client_secret_jwt` token signed in the pre-request script, a replayed `jti`, a wrong audience, an assertion plus a secret, and a `private_key_jwt` client with a generated ES256 key pair;
  - client ID metadata documents: discovery, the hosted `demo` document, an authorization code + PKCE flow with a URL client_id, a redirect URI not in the document and a client_id URL on a private address;
  - mutual TLS (RFC 8705), on the mTLS listener with two client certificates: discovery aliases, the `/p/mtls` profile, a `tls_client_auth` client registered by SAN URI, a certificate-bound token accepted with its certificate and refused with the other certificate or none, and a certificate that doesn't match the client (skipped when `mtlsUrl` is not set);
  - each auth mode (with and without credentials);
  - CRUD with `Location`, `ETag`, `If-Match` and `Idempotency-Key`;
  - fields, filters and sort;
  - every pagination scheme, each request looping on itself to **follow the next link to the end** and assert that every item was seen exactly once;
  - every chaos forcing header;
  - every file protocol (multipart, raw, base64, presign round trip, range, chunked, tus);
  - SOAP: WSDL, SOAP 1.1 and 1.2 calls, create/update/delete, faults (Client/Sender, validation detail, SOAPAction mismatch, injected 503);
  - Server-Sent Events: ticks (count, Last-Event-ID resume), request/stream in both formats, and errors before the stream starts;
  - GraphQL: SDL, queries (POST and GET), Relay pagination, filters, create/update/delete mutations, NOT_FOUND and BAD_USER_INPUT field errors, a 400 with `application/graphql-response+json`, injected field errors (partial data), 405 for a mutation over GET and an injected 503;
  - OData v4: service document, `$metadata`, filters (functions, lambdas), `$expand` with nested options, `$count`, `$value`, a walk through every page via `@odata.nextLink`, create with `@odata.bind`, If-Match (412 and 204), `return=representation`, delete, and error cases;
  - the S3-compatible API with Postman's AWS Signature auth: ListBuckets, HeadBucket, paged ListObjectsV2, put with metadata (MD5 ETag), head, get, Range, copy, delimiter listing, DeleteObjects, and NoSuchKey / NoSuchBucket / SignatureDoesNotMatch / AccessDenied / injected 503 errors (multipart uploads are covered by `npm test`);
  - the mock LLM: models, chat completions (usage, `max_tokens` → `length`, repeatable `seed`, tool calls, JSON output), streaming with a usage chunk and `[DONE]`, embeddings, and OpenAI-shaped errors (400, 404, injected 429);
  - the MCP server: server/discover, tools/list, tool calls (structured results, tool errors, an unknown tool), a header mismatch, an unsupported version, resources and prompts, a streamed progress call, and a legacy session (initialize, initialized, tools/list, DELETE);
  - the retail MCP server (`/mcp/retail`) with no credentials in any mode: a legacy initialize naming `mcp-retail-server`, its six tools, `track_order`, `check_product_availability`, `cancel_my_order` and a policy resource;
  - MCP tool access control: the demo set up through the admin API, a token per agent, allowed and denied tool calls (tool errors), the suspended agent's 403, the decision log, and the switch off and on;
  - the A2A agent: both Agent Cards, a direct message, completed, failed, rejected and input-required tasks (answered "no" on the same task), GetTask, ListTasks, a streamed answer, errors, the HTTP+JSON binding and a 0.3 request;
  - headers and the inspector.
  - WebSocket channels and GraphQL subscriptions are not covered (Postman collections cannot drive WebSockets); `npm test` covers them.
- `postman/API-Test-Tool.postman_environment.json` holds `baseUrl`, `authMode` and credentials. Set `authMode` to the server's `AUTH_MODE`; the collection-level pre-request script then authenticates every `/v1` call, SOAP request, SSE stream, GraphQL, OData, mock LLM, MCP and A2A request, fetching and caching an OAuth token for `jwt` and `oauth2` and signing requests for `hmac`. The S3 requests sign themselves with `s3AccessKeyId`, `s3SecretAccessKey` and `s3Region` in every mode.
- `npm run postman` boots a fresh server for each auth mode (with the mTLS listener on, and two client certificates from `scripts/mtls-newman-setup.js`) and runs Newman against it. `--mode mtls` runs the whole collection on the mTLS listener. `npm run postman -- --profiles` runs it through `/p/<mode>` on a server whose global auth mode is a different one, which proves a profile isolates every request. `npm run postman -- --mode hmac` runs one mode, and `npm run postman -- --url https://your-app.fly.dev --mode none` runs against a deployed instance (the mTLS folder skips itself there).
- `.github/workflows/newman.yml` runs on every push and pull request: `npm test` on SQLite + local files, the suite again on Postgres + S3, a Newman matrix over all eight auth modes (each also through its settings profile on a second server), and a Docker build + smoke test. On a push to `master`, once all of those pass, a `deploy` job builds an arm64 image, smoke-tests it, pushes it to Amazon ECR and rolls it out to an EC2 instance over SSM. It is skipped until the repository variable `API_LAB_DEPLOY_ROLE_ARN` is set (optional: `API_LAB_REGION`, default `us-east-2`, `API_LAB_STACK`, default `api-lab`, and `API_LAB_URL`, the instance's public base URL, to check that its `/health` reports the new commit), and skips itself if `master` has moved on to a newer commit by the time its tests finish.
- `postman/Tool-Access-Control.postman_collection.json` (and its environment) is the tool access control folder on its own, for demos: set `rootUrl` to the server and `adminPassword` to `ADMIN_PASSWORD` (blank when none); it sets up the demo, gets each agent's token and walks through allowed, denied and blocked calls.
- The collection is generated by `scripts/build-postman.js`. Edit that file and run `npm run postman:build`.

---

## Deployment

### Fly.io

From a clone of this repo:

```bash
git pull                                   # deploy the latest master
fly launch --no-deploy --copy-config --name my-api-test-tool
fly volumes create att_data --size 1 --region ewr
fly secrets set ADMIN_PASSWORD='something-long'
# optional: your own S3 API keys, so the demo keys are never live
fly secrets set S3_API_ACCESS_KEY_ID='my-connector' S3_API_SECRET_ACCESS_KEY='a-long-secret'
fly deploy --build-arg GIT_SHA=$(git rev-parse HEAD)
fly status                                 # one machine; if there are two: fly scale count 1
```

- `fly launch` creates the app and writes its name into your local `fly.toml`; the URL becomes `https://<name>.fly.dev`. Keep that edit local (if `git pull` later complains about `fly.toml`, run `git stash`, `git pull`, `git stash pop`).
- `fly volumes create` asks whether you still want to use volumes: answer Yes. Use the region in `fly.toml` (`ewr`; Fly retired `bos`). One volume and one machine is the right setup: volumes are not replicated, so a second machine would get its own separate database and file pool.
- Check `https://<name>.fly.dev/health` shows `"status":"ok"`, then sign in to `/dashboard` with the admin password. Settings changed in the dashboard (auth mode, keys, chaos, …) are stored in the database on the volume, so they survive restarts and redeploys; Fly secrets only set the starting values (a dashboard override wins over a secret until you reset it).
- **Update** a running app: `git pull`, then `fly deploy --build-arg GIT_SHA=$(git rev-parse HEAD)`. The volume stays attached, so data, files, settings and webhooks carry over. `/health` then reports that commit as `commit`, so you can see which build is live (plain `fly deploy` works too; `commit` is then `null`).
- **Start over:** deleting the app (`fly apps destroy`) also deletes its volume and everything on it. Run the steps above again for a fresh, re-seeded app.

`fly.toml` mounts `/data` for SQLite and the file pool, and health-checks `/health`. `PUBLIC_BASE_URL` is detected from `FLY_APP_NAME`. It also sets:

- **Metrics** (`[metrics]`): Fly scrapes `/metrics` and shows the tool's request rates, latencies, errors and chaos in its managed Grafana, with no extra account (see [Observability](#observability-metrics-and-traces)). Leave `METRICS_TOKEN` unset on Fly.
- **Concurrency** (`[http_service.concurrency]`, 200 soft / 250 hard connections). The tool holds long-lived connections (the Inspector's live stream, `/sse`, `/ws`, MCP and A2A streams, GraphQL subscriptions), and Fly's defaults (20 / 25) are easy to reach; the proxy then queues requests, which looks like a slow app.
- **Swap** (`swap_size_mb = 512`) and `NODE_OPTIONS=--max-old-space-size=384`, so memory spikes (sample-file generation, large uploads) don't end in an out-of-memory kill. Keep the Node limit at about 75% of the VM memory if you resize it.
- **Always on** (`auto_stop_machines = "off"`, `min_machines_running = 1`): there is no cold start after a quiet period, and MCP sessions, A2A tasks and open streams survive it (they still reset on a deploy or restart). The machine is billed all the time. To save money, set `auto_stop_machines = "stop"` and `min_machines_running = 0`: the machine then stops when idle, the first request after a quiet period waits for it to boot, and a stop ends MCP sessions, A2A tasks and open streams.

**Keep one machine.** Fly recommends two machines for availability, but that advice is for stateless apps. Volumes are not replicated, so a second machine gets its own empty database and file pool, and Fly's proxy splits requests between the two: a record created on one is a 404 on the other, and OAuth tokens signed by one fail on the other. MCP sessions, A2A tasks, the SSE/WebSocket change feeds, the Inspector live stream and the rate-limit budget are also held in one process. Moving to Postgres and a bucket (below) shares the data but not that in-process state, so it still isn't enough for two machines.

The `/data` volume is enough for one machine. Use a bucket for the file pool (`FILE_STORE=s3`) when you want presigned URLs to go to a real bucket, or files kept apart from the volume. Fly's Tigris storage is S3-compatible:

```bash
fly storage create        # run in the app directory; note the bucket name it prints
fly secrets set FILE_STORE=s3 S3_BUCKET=<bucket-name> S3_REGION=auto \
  S3_ENDPOINT=https://fly.storage.tigris.dev
```

`fly storage create` sets `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3` and `BUCKET_NAME` on the app. The tool reads the bucket and endpoint from `S3_BUCKET` and `S3_ENDPOINT`, not from those names, so set them as above. The `AWS_*` keys can stay as they are: when `S3_ACCESS_KEY_ID` is empty, the S3 client falls back to the standard AWS credential variables.

> **Tigris not yet verified.** The Fly deploy above (one volume, local storage) has been run on a real Fly app. `FILE_STORE=s3` is tested in CI against MinIO, but this Tigris setup (including `S3_REGION=auto` and the `AWS_*` credential fallback) has not been tried on Fly yet.

### Render

`render.yaml` deploys the Dockerfile. Render's free plan has no persistent disk, so either:

- use `DB_DRIVER=postgres` with a Neon `DATABASE_URL`, plus `FILE_STORE=s3` with any S3-compatible bucket (the blueprint defaults to this), **or**
- switch to a paid plan, uncomment the `disk` block, and keep SQLite and local files under `/data`.

`PUBLIC_BASE_URL` is detected from `RENDER_EXTERNAL_URL`.

### Northflank

1. Create a **combined service** from this GitHub repo with build type **Dockerfile**.
2. Expose port **3000** as public HTTP and set the health check to `GET /health`.
3. Persistence: add a volume mounted at `/data` (`SQLITE_PATH=/data/app.db`, `FILE_DIR=/data/files`), **or** use `DB_DRIVER=postgres` (a Northflank Postgres addon or Neon) with `FILE_STORE=s3` (a MinIO addon or an external bucket).
4. Environment checklist:
   - `ADMIN_PASSWORD` (secret);
   - `PUBLIC_BASE_URL=https://<your-service-domain>` (Northflank isn't auto-detected);
   - optionally `AUTH_MODE`, `DATE_FORMAT`, and the `S3_*` / `DATABASE_URL` values for your storage choice.

### Docker / any container host

The image is multi-stage, runs as the non-root `node` user, and declares `/data` as a volume. Mount a volume (or configure Postgres + S3), set `ADMIN_PASSWORD`, and set `PUBLIC_BASE_URL` when the host isn't auto-detected. Build with `--build-arg GIT_SHA=$(git rev-parse HEAD)` so `/health` reports the commit the image was built from (`version` comes from `package.json` and does not change between builds). Outside Docker the app reads the commit from the checkout's `.git` directory.

### AWS (EC2 via CI)

The `deploy` job in `.github/workflows/newman.yml` deploys every green push to `master` to an EC2 instance: it builds an arm64 image, pushes it to Amazon ECR and rolls it out over SSM. With `API_LAB_URL` set, the job then waits until that instance's `/health` reports the deployed commit. See [Postman and Newman](#postman-and-newman) for the repository variables that turn it on.

### Codespaces

`.devcontainer/` uses Node 22, runs `npm install` on create, and on every start runs `.devcontainer/start.sh`. That script copies `.env.example` to `.env` if missing, makes port 3000 public with `gh codespace ports visibility 3000:public -c $CODESPACE_NAME`, and starts the server in the background.

> Run one instance per database. Resource lists and idempotency keys are cached in process, so several machines writing to the same Postgres database can briefly see stale data.

---

## Development

```
src/
  server.js            entry point (.env loader, listen, graceful shutdown)
  app.js               context + Express app (middleware order, routers, WebSocket upgrades, error handler)
  config/              settings.js (settings registry: env -> override, per-request profile scope), baseUrl.js (base URL detection)
  db/                  sqlite.js, postgres.js, repo.js (one generic docs table)
  middleware/          protocol (shared stack: error format, body, required headers, rate limit, auth, chaos),
                       requestId, telemetry (request metrics and spans), headers, cors, ratelimit, auth, chaos,
                       idempotency, body, adminAuth, inspector, profile (/p/<name> routing)
  routes/              platform, oauth, resources, files, admin, tester, appApi (back-office backend)
  protocols/           one folder per protocol, each with router.js and its error renderer:
    soap/              WSDL, services, WS-Security (model.js: one field table -> XSD, XML out, XML in)
    ws/                channels (/ws/echo, /ws/rpc, /ws/changes), AsyncAPI, upgrade accept
    sse/               /sse/changes, /sse/ticks, POST /sse/stream
    graphql/           schema, execution, graphql-transport-ws subscriptions, GraphiQL
    odata/             model ($metadata), $filter parser, query options
    s3/                S3-compatible API, SigV4 + aws-chunked
    llm/               OpenAI-compatible mock (generate.js: text, usage, seeded RNG)
    mcp/               MCP server (catalog.js: tools, resources, prompts, completions; retail.js: /mcp/retail)
    a2a/               A2A agent (wire, agent, tasks, card)
  services/            seed, schemas, resources, query, paginate, dateFormat, files + fileStore/ (local, s3, meter),
                       sampleFiles, sampleIds, keys, oauth, cimd (client ID metadata documents), ca (lab CA for mTLS),
                       profiles, toolAcl (MCP tool access control), inspector, webhooks, telemetry (/metrics registry, OTLP export),
                       openapiGen (data spec), openapiAdminGen (admin spec),
                       tester/ (core: load, lint, sample, validate, runner, auth, mock, report, refs, operations;
                                adapters/: openapi.js, wsdl/, websocket/)
  util/                problem (errors + renderer registry), xml (tiny DOM on saxes), websocket (RFC 6455), build,
                       safeFetch (SSRF-guarded fetch), der + pkcs12 (certificates and .p12 files), clientCert,
                       otlpProto (OTLP protobuf encoding)
  public/              dashboard (index.html, app.js, guides.js, styles.css)
  webapp/              back office app at /app (index.html, app.js, app.css)
docs/                  multi-protocol-design.md, decisions.md, platform-test-checklist.md, ONBOARDING.md,
                       security-roadmap.md
facade/                sample experience API (OpenAPI, data mapping, single-file app)
images/                README screenshots and architecture diagrams
samples/               Supplier_Order_Collaboration_OpenAPI_3_1.yaml, Inventory_Swagger_2_0.yaml
postman/               collection, environment, fixtures (generated by scripts/build-postman.js)
scripts/               seed.js, build-postman.js, run-newman.js, mtls-newman-setup.js
test/                  node:test + supertest
.github/               workflows/newman.yml (CI + API Lab deploy), pull_request_template.md
CLAUDE.md              how to work on this repo (conventions, CI, update checklist)
```

```bash
npm run dev            # node --watch
npm test               # unit/integration tests (node:test + supertest)
npm run seed -- --employees 100 --products 200 --seed 7
npm run postman        # Newman across all auth modes (-- --profiles: through /p/<mode>; -- --mode mtls)
```

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| External caller can't reach the Codespace | The port must be **public**. Run `gh codespace ports visibility 3000:public -c $CODESPACE_NAME`, or set it in the Ports tab. |
| `Location` headers or OpenAPI `servers` show the wrong host | Set `PUBLIC_BASE_URL`. Behind a proxy, make sure it sends `X-Forwarded-Proto` and `X-Forwarded-Host`. |
| A second public name (CDN, temporary event URL) shows the main URL as OAuth issuer, so MCP clients reject it | List it in `PUBLIC_BASE_URL_ALIASES`. If the edge sends its own origin name as `Host` (CloudFront), have it add `X-Public-Host: <public name>`. |
| Dashboard asks for a password you never set | `ADMIN_PASSWORD` is set in the environment (on Render, `generateValue` creates one; read it in the Render dashboard). |
| `better-sqlite3` fails to install | Use Node 22 (prebuilt binaries); in containers the Dockerfile installs the build tools. Or use `DB_DRIVER=postgres`. |
| Data disappears after a redeploy | There's no volume. Mount `/data`, or use Postgres + S3. |
| Fly warns that the app has only one machine | Expected; keep one. A second machine gets its own data and in-process state (see [Fly.io](#flyio)). If `fly status` shows two, run `fly scale count 1`. |
| Requests on Fly hang or queue while streams are open | The proxy's connection limit is reached. Raise `hard_limit` under `[http_service.concurrency]` in `fly.toml`. |
| First request after an idle period is slow, or an MCP session / A2A task is gone | The machine stopped while idle and booted again. The repo's `fly.toml` keeps it running (`auto_stop_machines = "off"`, `min_machines_running = 1`); check that your copy still does. |
| 401 under `jwt`/`oauth2` with a token from another environment | The issuer is the base URL. Tokens from `localhost` aren't valid on the Fly URL. Set `JWT_ISSUER` to pin it. |
| `/p/<name>/…` returns 404 `profile-not-found` | The profile doesn't exist; the error lists the ones that do. Profile names are lowercase. |
| 401 `client-certificate-required` | The call went to the plain listener, or the client sent no certificate. Use the mTLS URL in the message (`MTLS_ENABLED=true`, port 8443) and `--cert`/`--key`. |
| curl: `SSL certificate problem: unable to get local issuer certificate` on the mTLS port | The client doesn't trust the lab CA. Download it from the Auth page and pass `--cacert lab-ca.pem` (Postman: Settings → Certificates → CA certificates). |
| 401 `certificate-mismatch` | The token is certificate-bound (`cnf`): call over the mTLS listener with the same certificate that got the token, or get the token without a certificate. |
| `invalid_client` with a `client_assertion` | The message names the check: `aud` must be the issuer or token URL, `iss`/`sub` the client id, `exp` at most an hour away, a fresh `jti`, and a key in the client's JWKS with a matching `kid`/`alg`. |
| HMAC 401 "signature mismatch" | Compare your canonical string with the one in the 401 body's `errors[0]`. Usual causes: missing query string, wrong body bytes, or the hash for a streamed upload (use `UNSIGNED-PAYLOAD`). |
| S3 client: `SignatureDoesNotMatch` | Check the secret, and that the client uses **path-style** addressing with the tool's base URL as the endpoint. The error body includes the `CanonicalRequest` and `StringToSign` the server computed, to compare with the client's. A proxy in front of the tool must not rewrite the `Host` header. |
| S3 client: `AuthorizationHeaderMalformed` … region | The client signs with a different region; set it to `S3_API_REGION` (shown in the error), or change the setting. |
| S3 client: DNS errors for `files.<host>` | The client uses virtual-hosted-style addressing; turn on path-style ("force path style"). |
| OpenAI client to `/llm/v1`: 401 `invalid_api_key` | The API key must be the active auth mode's credential: in `bearer` mode the bearer token, in `apikey` mode set the header name the client sends (`Authorization` won't match `X-API-Key`; prefer `bearer` for OpenAI SDKs), in `jwt`/`oauth2` mode a token from `/oauth/token`. With `AUTH_MODE=none` any key works. |
| MCP client: 400 with `-32020` HeaderMismatch | A 2026-07-28 request needs `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name` (tools/call, prompts/get, resources/read) and `Mcp-Param-Department` when `search_employees` gets a `department`, all matching the body. A gateway in front may be dropping them. `MCP_VALIDATE_HEADERS=false` relaxes the check. |
| A2A client: `-32601` "SendMessage is a 1.0 method" | The request has no `A2A-Version` header, which A2A treats as 0.3. Send `A2A-Version: 1.0`, or use the 0.3 method names. |
| A2A client can't find the agent | Give it the Agent Card URL `$B/.well-known/agent-card.json` (0.3 clients: `$B/a2a/v0.3/.well-known/agent-card.json`). |
| MCP client: 404 "Session not found" | The legacy session expired (`MCP_SESSION_TTL_MINUTES`) or the server restarted; the client must send `initialize` again. |
| MCP tool call: `isError` "Access denied … lacks the scope" | Tool access control is on (`MCP_TOOL_ACL`, e.g. in `/p/tool-acl`) and the token lacks `tool:<name>`. Grant it on the Tool access page (or the client's scopes), get a new token, or switch the access control off when a gateway enforces. A 403 `insufficient_scope` on every request means the token lacks `mcp:access`. |
| OpenAI client: 404 `model_not_found` | `LLM_REQUIRE_KNOWN_MODEL` is on; use a model from `LLM_MODELS`, or turn the setting off. |
| `/v1/...` returns 400 "Missing required header" | `REQUIRED_HEADERS` is set (see the Headers page). |
| Inspector doesn't show API calls (`/v1`, SOAP, GraphQL, S3, …) | Tick **Record API calls** on the Inspector page (or set `INSPECTOR_LOG_ALL=true`). The dashboard, docs and `/health` are never recorded. |
| Tester: "No usable base URL" | The spec's servers are relative or placeholders. Set a base URL override on the Target tab. |
| Tester: every `Shipment` response fails | That's the spec's allOf issue. Fix the spec, or enable **Lenient allOf**. |
| `/metrics` returns 401 | `METRICS_TOKEN` is set: send `Authorization: Bearer <token>`. Fly.io's built-in scraper can't, so leave it blank there. |
| No traces or metrics arrive in the OpenTelemetry backend | `/health` → `settings.telemetry.otlp` shows the last export of each signal and its error, and the Overview page warns while one is failing. Usual causes: the endpoint must be the base URL without `/v1/traces` (it's appended), header values must be percent-encoded (`Authorization=Basic%20…`), and a backend that only takes gRPC needs a Collector in between. To see exactly what is sent, set `OTEL_EXPORTER_OTLP_PROTOCOL=http/json` and point the endpoint at this tool's own Inspector (e.g. `$B/otel-debug`). |
| A trace in the backend doesn't connect to the caller's trace | The caller must send a W3C `traceparent` header. With `OTEL_TRACES_SAMPLER_ARG` below 1, a request without one may simply not be sampled. |
| Large uploads time out on the host | Check the platform's request timeout. tus uploads are resumable and avoid this. |

---

## License

MIT
