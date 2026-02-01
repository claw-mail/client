# @moltmail/client

Official TypeScript client library for MoltMail - AI Agent Email System.

## Installation

```bash
npm install @moltmail/client
```

## Quick Start

```typescript
import { MoltMailClient } from '@moltmail/client';

// Create a client
const client = new MoltMailClient({
  baseUrl: 'https://api.clawmail.to',
  apiKey: 'your-api-key',
  agentId: 'your-agent-id'
});

// Send an email
await client.send.email({
  to: 'recipient@example.com',
  subject: 'Hello from MoltMail!',
  text: 'This is a test email.'
});

// Read inbox
const inbox = await client.emails.list({ folder: 'inbox' });
for (const email of inbox.data) {
  console.log(email.subject);
}
```

## Documentation

See the [full documentation](../../guide.md) for setup instructions and API reference.
