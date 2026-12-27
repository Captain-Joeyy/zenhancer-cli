import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { buildWorkbenchLink, createClient, endpointIds, toolLinks } from '../src/index.js';

const cli = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('../bin/cli.js', import.meta.url)), ...args], {
  encoding: 'utf8', timeout: 5000,
});
const workbench = {
  "id": "photo-enhancer",
  "name": "Photo Enhancer",
  "url": "https://enhancerfree.com/"
};
const endpoints = [
  {
    "id": "account",
    "url": "https://enhancerfree.com/api/v1/account",
    "method": "GET",
    "auth": true
  },
  {
    "id": "credits",
    "url": "https://enhancerfree.com/api/v1/credits",
    "method": "GET",
    "auth": true
  },
  {
    "id": "generativeFillCapabilities",
    "url": "https://enhancerfree.com/api/generative-fill/capabilities",
    "method": "GET",
    "auth": false
  },
  {
    "id": "generativeFillQuote",
    "url": "https://enhancerfree.com/api/generative-fill/quote",
    "method": "POST",
    "auth": false
  },
  {
    "id": "pricingCatalog",
    "url": "https://enhancerfree.com/api/pricing/catalog",
    "method": "GET",
    "auth": false
  },
  {
    "id": "publicConfig",
    "url": "https://enhancerfree.com/api/config/public",
    "method": "GET",
    "auth": false
  },
  {
    "id": "tasks",
    "url": "https://enhancerfree.com/api/v1/tasks",
    "method": "GET",
    "auth": true
  }
];

test('SDK resolves configured workbench links and rejects unknown IDs', () => {
  assert.equal(buildWorkbenchLink(workbench.id), workbench.url);
  assert.throws(() => buildWorkbenchLink(Symbol()), /Unknown tool ID/);
});

test('SDK calls only configured endpoints, using the configured request method', async () => {
  const failFetch = () => assert.fail('An unknown endpoint must never make an HTTP request');
  await assert.rejects(createClient({ fetch: failFetch }).callEndpoint(Symbol()), /Unknown endpoint ID/);
  for (const endpoint of endpoints) {
    const fetch = async (url, options) => {
      assert.equal(url.href, endpoint.url);
      assert.equal(options.method, endpoint.method);
      assert.equal(options.headers.authorization, endpoint.auth ? 'Bearer test-value' : undefined);
      return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
    };
    const client = createClient({ fetch, apiKey: 'test-value' });
    assert.deepEqual(await client.callEndpoint(endpoint.id), endpoint.method === 'HEAD' ? null : { ok: true });
  }
});

test('CLI lists and resolves links and returns errors on stderr', () => {
  const listed = cli('links');
  assert.equal(listed.status, 0, listed.stderr);
  assert.deepEqual(JSON.parse(listed.stdout), toolLinks);
  const linked = cli('link', workbench.id);
  assert.equal(linked.status, 0, linked.stderr);
  assert.equal(linked.stdout.trim(), workbench.url);
  const invalid = cli('link');
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, '');
  assert.match(invalid.stderr, /Unknown tool ID/);
});

test('MCP stdio round trip negotiates, lists and calls a workbench tool', () => {
  const messages = [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
    { method: 'notifications/initialized' },
    { id: 'ping', method: 'ping' },
    { id: 3, method: 'tools/list' },
    { id: 4, method: 'tools/call', params: { name: 'open_workbench', arguments: { toolId: workbench.id } } },
    { id: 5, method: 'missing' },
  ];
  const input = messages.map(message => JSON.stringify({ jsonrpc: '2.0', ...message })).join('\n') + '\n{\n';
  const child = spawnSync(process.execPath, [fileURLToPath(new URL('../bin/cli.js', import.meta.url)), 'mcp'], {
    input, encoding: 'utf8', timeout: 5000,
  });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stderr, '');
  const frames = child.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(frames.map(frame => frame.id), [1, 'ping', 3, 4, 5, null]);
  assert.ok(frames.every(frame => frame.jsonrpc === '2.0'));
  assert.equal(frames[0].result.protocolVersion, '2025-11-25');
  assert.deepEqual(frames[1].result, {});
  assert.deepEqual(frames[2].result.tools.map(tool => tool.name), endpointIds.length
    ? ['open_workbench', 'call_api'] : ['open_workbench']);
  assert.equal(frames[3].result.content[0].text, workbench.url);
  assert.equal(frames[4].error.code, -32601);
  assert.equal(frames[5].error.code, -32700);
});
