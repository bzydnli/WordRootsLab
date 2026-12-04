# Optional Translation Service

Cloudflare Worker adapter for authenticated English translation requests using the Gemini API. The public learning application operates independently of this service.

## Architecture

- The Worker validates an access credential before issuing a signed, time-limited device session.
- Translation requests require a valid session and are processed server-side.
- The Gemini API key remains in the Worker's encrypted secret configuration; it is not included in the static website or generated deployment package.
- Remembered sessions are stored locally on the authorized device. Changing the access secret invalidates existing sessions.

## Configuration

Deploy [`worker.mjs`](worker.mjs) as a Cloudflare Worker. Configure the following values as Worker secrets, never as source code:

| Secret | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Gemini API authentication |
| `WORDROOTS_ACCESS_TOKEN` | Random access credential, at least 24 characters |

The adapter exposes `POST /translate` and validates the request origin, authentication and input size. The configured origin must match the deployed application's origin.

The Gemini service is subject to the provider's availability, quotas, pricing and data-use policies. Review the [Gemini API documentation](https://ai.google.dev/gemini-api/docs) before deployment.

## Tests

Run the isolated authentication and translation-adapter tests with Node.js:

```bash
node gemini/worker-test.mjs
```

The tests use a mocked Gemini response and do not consume API quota.
