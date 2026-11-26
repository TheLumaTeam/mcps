# Left out or incomplete

Checked 2026-11-26. "Not confirmed" means the vendor pages that could be read did not establish it.

## Not listed

| Server | Reason |
|---|---|
| Canva | Official setup page refused automated fetching; no other official source confirmed it. |
| Zapier | No official page confirming the endpoint and auth could be read. |
| Webflow | The only URL found looks like a documentation endpoint; auth not confirmed. |
| Google Maps Grounding Lite | Endpoint confirmed, auth method not confirmed. |
| Salesforce | The official `salesforcecli/mcp` repository is archived and the local server is end of life. |
| Semgrep | Auth and transport not confirmed. |
| Docker Hub | No official page confirming endpoint and auth. |
| Cloudflare Observability and Bindings | Listed as deprecated by Cloudflare. |

## Listed with options left out

| Server | Left out |
|---|---|
| PayPal | Hosted server: the documented production URL `https://mcp.paypal.com/http` returned 404. |
| Replicate | Hosted server is SSE only, which Luma does not support. |
| ElevenLabs | Local `elevenlabs-mcp` package is deprecated and archived. |
| Atlassian | API token auth: header format not confirmed from verbatim vendor text. |
| Airtable | Personal access token: header format not confirmed. |
| GitLab | Personal access token: header format not confirmed. |
| Netlify | Hosted server: auth method not named. |
| Wix | Account sign-in: mechanism not named. |
| Sentry, Railway | Local CLI modes use commands outside the allowed list. |
| Amplitude, Mixpanel | Service-account header formats not confirmed or unusual. EU and India endpoints are noted, not separate options. |

## Weaker confirmation

- **Higgsfield:** the vendor page gives the URL and says no API key is required. OAuth comes from the server's own `401` response, not from documentation.
- **Prisma Postgres, Vercel, Figma, Miro, Box and others:** the docs describe a browser sign-in. They are listed as `oauth`.
- **Zoom:** the endpoint comes from an example on the getting-started page.
