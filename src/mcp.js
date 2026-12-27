import { createInterface } from 'node:readline';
import { buildWorkbenchLink, createClient, endpointIds, toolLinks } from './index.js';

const serverInfo = {"name":"zenhancer-cli","version":"1.0.0"};
const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const schema = (properties, required) => ({ type: 'object', properties, required, additionalProperties: false });
const tools = [{
  name: 'open_workbench',
  description: 'Get the URL of a configured workbench.',
  inputSchema: schema({ toolId: { type: 'string', enum: toolLinks.map(tool => tool.id) } }, ['toolId']),
}];
if (endpointIds.length) tools.push({
  name: 'call_api',
  description: 'Call a configured site API endpoint.',
  inputSchema: schema({
    endpointId: { type: 'string', enum: endpointIds },
    query: { type: 'object', additionalProperties: { type: 'string' } },
    body: {},
  }, ['endpointId']),
});

export async function runMcp({ input = process.stdin, output = process.stdout } = {}) {
  const client = createClient();
  const lines = createInterface({ input, crlfDelay: Infinity, terminal: false });
  const send = (id, payload) => output.write(JSON.stringify({ jsonrpc: '2.0', id, ...payload }) + '\n');
  const fail = (id, code, message) => send(id, { error: { code, message } });
  const text = value => ({ content: [{ type: 'text', text: value }] });
  let initialized = false;
  for await (const line of lines) {
    if (!line.trim()) continue;
    let request;
    try {
      request = JSON.parse(line);
    } catch {
      fail(null, -32700, 'Parse error');
      continue;
    }
    const id = request?.id;
    const hasId = object(request) && Object.hasOwn(request, 'id');
    const validId = typeof id === 'string' || Number.isInteger(id);
    if (!object(request) || request.jsonrpc !== '2.0' || typeof request.method !== 'string' || (hasId && !validId)) {
      fail(validId ? id : null, -32600, 'Invalid request');
      continue;
    }
    if (!hasId) continue;
    const { method, params } = request;
    if (params !== undefined && !object(params)) {
      fail(id, -32602, 'Invalid params');
      continue;
    }
    if (method === 'initialize') {
      if (initialized || typeof params?.protocolVersion !== 'string') {
        fail(id, -32602, 'Invalid initialization');
        continue;
      }
      initialized = true;
      const protocolVersion = versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0];
      send(id, { result: { protocolVersion, capabilities: { tools: {} }, serverInfo } });
    } else if (method === 'ping') {
      send(id, { result: {} });
    } else if (!initialized) {
      fail(id, -32002, 'Server is not initialized');
    } else if (method === 'tools/list') {
      send(id, { result: { tools } });
    } else if (method === 'tools/call') {
      const definition = tools.find(tool => tool.name === params?.name);
      const args = params?.arguments;
      if (!definition || !object(args) || Object.keys(args).some(key => !Object.hasOwn(definition.inputSchema.properties, key))) {
        fail(id, -32602, 'Unknown tool or invalid arguments');
        continue;
      }
      try {
        const result = definition.name === 'open_workbench'
          ? buildWorkbenchLink(args.toolId)
          : await client.callEndpoint(args.endpointId, { query: args.query, body: args.body });
        send(id, { result: text(typeof result === 'string' ? result : JSON.stringify(result)) });
      } catch (error) {
        send(id, { result: { ...text(error.message), isError: true } });
      }
    } else {
      fail(id, -32601, 'Method not found');
    }
  }
}
