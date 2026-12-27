#!/usr/bin/env node
import { buildWorkbenchLink, createClient, endpointIds, toolLinks } from '../src/index.js';
import { runMcp } from '../src/mcp.js';

const [command = '--help', id, payload, ...extra] = process.argv.slice(2);
try {
  if (extra.length || (id !== undefined && !['link', 'call'].includes(command)) || (payload !== undefined && command !== 'call')) {
    throw new Error('Unexpected arguments');
  }
  switch (command) {
    case '-h':
    case '--help':
      console.log('Usage: zenhancer-cli links | link TOOL_ID | mcp | --version' +
        (endpointIds.length ? ' | call ENDPOINT_ID [JSON_BODY]' : ''));
      break;
    case '--version':
      console.log("1.0.0");
      break;
    case 'links':
      console.log(JSON.stringify(toolLinks, null, 2));
      break;
    case 'link':
      console.log(buildWorkbenchLink(id));
      break;
    case 'call': {
      const body = payload === undefined ? undefined : JSON.parse(payload);
      const result = await createClient().callEndpoint(id, { body });
      console.log(JSON.stringify(result, null, 2));
      break;
    }
    case 'mcp':
      await runMcp();
      break;
    default:
      throw new Error('Unknown command. Run with --help.');
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Invalid JSON' : error.message);
  process.exitCode = 1;
}
