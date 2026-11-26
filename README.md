# Luma MCP catalog

The catalog behind Luma's MCP Store. Each MCP server is one JSON file.

## Layout

```
mcps/{category}/{first letter}/{name}.json
index.json            generated from mcps/, this is what Luma downloads
scripts/build.ts      validator and index builder
```

For example, `mcps/project-management/l/linear.json`. `{name}` is the entry's `id`, and `{first letter}` is its first character.

Categories in use: `ai-media`, `analytics`, `calendar-scheduling`, `cloud`, `commerce-finance`, `communication`, `crm-marketing`, `databases`, `design`, `developer-tools`, `observability`, `productivity`, `project-management`, `web-search`, `website`.

## Entry format

```json
{
  "schema_version": 1,
  "id": "linear",
  "name": "Linear",
  "publisher": "Linear",
  "description": "Find, create and update Linear issues and projects.",
  "category": "project-management",
  "docs_url": "https://linear.app/docs/mcp",
  "verified_at": "2026-11-26",
  "notes": ["Optional caveats shown to the user before installing."],
  "options": [
    {
      "id": "api-key",
      "label": "API key or token",
      "transport": "http",
      "auth": "api_key",
      "url": "https://mcp.linear.app/mcp",
      "headers": { "Authorization": "Bearer {{LINEAR_API_KEY}}" },
      "inputs": [
        { "key": "LINEAR_API_KEY", "label": "Linear API key", "secret": true, "required": true }
      ]
    }
  ]
}
```

| Field | Required | Meaning |
|---|---|---|
| `schema_version` | yes | Always `1`. |
| `id` | yes | 1–64 lowercase letters, digits, `-` or `_`. Unique across the catalog. Used as the server ID in Luma. |
| `name`, `publisher`, `description` | yes | What the store shows. |
| `category` | yes | Must match the folder name. |
| `docs_url` | yes | The vendor's own page that the entry was checked against. |
| `verified_at` | yes | Date of that check, `YYYY-MM-DD`. |
| `notes` | no | Caveats: previews, paid plans, regions, risks. |
| `options` | yes | One or more ways to connect. Luma picks the first one it supports by default. |

### Options

| Field | Transport | Meaning |
|---|---|---|
| `id`, `label` | both | Unique within the entry. |
| `transport` | both | `http` (MCP Streamable HTTP) or `stdio` (local process). SSE-only servers are not supported. |
| `auth` | both | `none`, `api_key` or `oauth`. Luma cannot complete OAuth sign-in yet, so it lists `oauth` options but does not install them. |
| `url` | http | HTTPS endpoint. |
| `headers` | http | Request headers. |
| `command` | stdio | One of `npx`, `uvx`, `uv`, `docker`. |
| `args`, `env` | stdio | Arguments and environment variables. |
| `inputs` | both | Values the user supplies at install time. |

### Inputs and placeholders

`{{KEY}}` in `url`, `headers`, `args` or `env` is replaced with the value the user enters. Every placeholder needs an input, and every input must be used.

| Input field | Meaning |
|---|---|
| `key` | Upper-case name used in the placeholder. |
| `label` | Prompt shown to the user. |
| `secret` | Masked in the UI. Secret inputs cannot have a `default`. |
| `required` | Optional inputs may only appear in `headers` or `env`. If left empty, that header or variable is dropped. |
| `default` | Pre-filled value. |

## Rules

1. **Never commit credentials.** Anything secret is an input.
2. **No `${VARIABLE}` references.** Luma expands them from the user's environment, so a catalog entry could use one to send local secrets to a server. The validator and Luma both reject them.
3. **Verify against the vendor.** Take the endpoint or package name and the auth method from the vendor's own documentation or official repository, never from memory or a third-party directory. If you cannot confirm it, leave it out and record it in [UNVERIFIED.md](UNVERIFIED.md).
4. A `stdio` entry runs code on the user's machine. Review `command` and `args` changes carefully.

## Contributing

Add or edit a file under `mcps/`, then:

```sh
bun run scripts/build.ts          # validate and regenerate index.json
bun run scripts/build.ts --check  # what CI runs
```

## Using a local copy

```sh
LUMA_MCP_CATALOG=/path/to/mcps/index.json luma mcp catalog
```

`LUMA_MCP_CATALOG` accepts a file path or an HTTPS URL.

Listing here is not an endorsement. These servers are run by their publishers, under their own terms.
