# ZEnhancer

CLI, JavaScript SDK, and stdio MCP server. Requires Node.js 18 or later.

## Tool pages

| Tool ID | Workbench |
| --- | --- |
| `photo-enhancer` | [Photo Enhancer](<https://enhancerfree.com/>) |
| `image-upscaler` | [Image Upscaler](<https://enhancerfree.com/image-upscaler>) |
| `unblur-image` | [Unblur Image](<https://enhancerfree.com/unblur-image>) |
| `unblur-text` | [Unblur Text](<https://enhancerfree.com/unblur-text>) |
| `photo-restoration` | [Photo Restoration](<https://enhancerfree.com/photo-restoration>) |
| `photo-colorizer` | [Photo Colorizer](<https://enhancerfree.com/photo-colorizer>) |
| `sharpen-image` | [Sharpen Image](<https://enhancerfree.com/sharpen-image>) |
| `denoise-photo` | [Denoise Photo](<https://enhancerfree.com/denoise-photo>) |
| `remove-image-glare` | [Remove Image Glare](<https://enhancerfree.com/remove-image-glare>) |
| `background-remover` | [Background Remover](<https://enhancerfree.com/background-remover>) |
| `developers` | [Developers & API](<https://enhancerfree.com/developers>) |

## CLI

```sh
npx --yes --package zenhancer-cli zenhancer-cli links
npx --yes --package zenhancer-cli zenhancer-cli link photo-enhancer
npx --yes --package zenhancer-cli zenhancer-cli call account
```

## JavaScript SDK

```sh
npm install zenhancer-cli
```

```js
import { buildWorkbenchLink, createClient } from 'zenhancer-cli';
console.log(buildWorkbenchLink('photo-enhancer'));
const client = createClient();
const result = await client.callEndpoint('account');
```

Available endpoints:
- `account` (GET) requires an API key.
- `credits` (GET) requires an API key.
- `generativeFillCapabilities` (GET).
- `generativeFillQuote` (POST).
- `pricingCatalog` (GET).
- `publicConfig` (GET).
- `tasks` (GET) requires an API key.

Pass query parameters as `query` and JSON request data as `body` in the SDK options.

## API keys

[Get an API key](<https://enhancerfree.com/developers>).

Set `SITE_API_KEY` in the process environment for authenticated API calls. Keep the value private.

## MCP setup

### Claude Desktop and Cursor

Add this entry to the `mcpServers` object in Claude Desktop or in Cursor's `.cursor/mcp.json`.

```json
{
  "mcpServers": {
    "zenhancer-cli": {
      "command": "npx",
      "args": [
        "--yes",
        "--package",
        "zenhancer-cli",
        "zenhancer-cli",
        "mcp"
      ],
      "env": {
        "SITE_API_KEY": "REPLACE_WITH_YOUR_API_KEY"
      }
    }
  }
}
```

### Codex

Add the following to `~/.codex/config.toml`.

```toml
[mcp_servers."zenhancer-cli"]
command = "npx"
args = ["--yes","--package","zenhancer-cli","zenhancer-cli","mcp"]
env_vars = ["SITE_API_KEY"]
```

Use `open_workbench` with a tool ID to get its URL. Use `call_api` with an endpoint ID to call a configured API.
