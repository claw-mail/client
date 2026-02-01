import { describe, it, expect, vi } from 'vitest';
import { ClawMailClient } from './client.js';
import { ClawMailValidationError } from './errors.js';
import { createMockFetch, defaultTestOptions, sampleSentEmail } from './test-utils.js';
describe('SendApi', () => {
    describe('email', () => {
        it('should send email with text body', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: {
                    id: 'sent-123',
                    to: 'recipient@example.com',
                    subject: 'Test Subject',
                    sentAt: Date.now(),
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.send.email({
                to: 'recipient@example.com',
                subject: 'Test Subject',
                text: 'Hello, World!',
            });
            expect(result.id).toBe('sent-123');
            expect(result.to).toBe('recipient@example.com');
            expect(result.subject).toBe('Test Subject');
        });
        it('should send email with html body', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { id: 'sent-123', to: 'test@example.com', subject: 'Test', sentAt: Date.now() },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.send.email({
                to: 'test@example.com',
                subject: 'Test',
                html: '<h1>Hello!</h1>',
            });
            const [, options] = mockFetch.mock.calls[0];
            expect(JSON.parse(options.body)).toMatchObject({
                html: '<h1>Hello!</h1>',
            });
        });
        it('should send email with both text and html', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { id: 'sent-123', to: 'test@example.com', subject: 'Test', sentAt: Date.now() },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.send.email({
                to: 'test@example.com',
                subject: 'Test',
                text: 'Plain text',
                html: '<p>HTML</p>',
            });
            const [, options] = mockFetch.mock.calls[0];
            const body = JSON.parse(options.body);
            expect(body.text).toBe('Plain text');
            expect(body.html).toBe('<p>HTML</p>');
        });
        it('should send email to multiple recipients', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: {
                    id: 'sent-123',
                    to: ['user1@example.com', 'user2@example.com'],
                    subject: 'Test',
                    sentAt: Date.now(),
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.send.email({
                to: ['user1@example.com', 'user2@example.com'],
                subject: 'Test',
                text: 'Hello!',
            });
            expect(result.to).toEqual(['user1@example.com', 'user2@example.com']);
        });
        it('should include replyTo when provided', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { id: 'sent-123', to: 'test@example.com', subject: 'Test', sentAt: Date.now() },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.send.email({
                to: 'test@example.com',
                subject: 'Test',
                text: 'Hello!',
                replyTo: 'reply@example.com',
            });
            const [, options] = mockFetch.mock.calls[0];
            expect(JSON.parse(options.body).replyTo).toBe('reply@example.com');
        });
        it('should throw validation error for missing to', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(
            // @ts-expect-error - testing runtime validation
            client.send.email({ subject: 'Test', text: 'Hello' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for missing subject', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(
            // @ts-expect-error - testing runtime validation
            client.send.email({ to: 'test@example.com', text: 'Hello' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for missing body (no text or html)', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.send.email({ to: 'test@example.com', subject: 'Test' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for empty recipients array', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.send.email({ to: [], subject: 'Test', text: 'Hello' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for invalid email format', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.send.email({ to: 'not-an-email', subject: 'Test', text: 'Hello' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for invalid email in array', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.send.email({
                to: ['valid@example.com', 'invalid-email'],
                subject: 'Test',
                text: 'Hello',
            })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for invalid replyTo', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.send.email({
                to: 'valid@example.com',
                subject: 'Test',
                text: 'Hello',
                replyTo: 'not-valid',
            })).rejects.toThrow(ClawMailValidationError);
        });
        it('should validate various email formats', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { id: 'sent', to: 'test@example.com', subject: 'Test', sentAt: Date.now() },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            // Valid emails should work
            const validEmails = [
                'simple@example.com',
                'user.name@example.com',
                'user+tag@example.com',
                'user@subdomain.example.com',
            ];
            for (const email of validEmails) {
                await expect(client.send.email({ to: email, subject: 'Test', text: 'Hello' })).resolves.toBeDefined();
            }
        });
    });
    describe('list', () => {
        it('should list sent emails', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: {
                    data: [sampleSentEmail],
                    total: 1,
                    limit: 50,
                    offset: 0,
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.send.list();
            expect(result.data).toHaveLength(1);
            expect(result.data[0].id).toBe('sent-123');
            expect(result.total).toBe(1);
        });
        it('should respect limit parameter', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { data: [], total: 0, limit: 20, offset: 0 },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.send.list({ limit: 20 });
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('limit=20');
        });
        it('should cap limit at 100', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { data: [], total: 0, limit: 100, offset: 0 },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.send.list({ limit: 500 });
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('limit=100');
        });
        it('should respect offset parameter', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { data: [], total: 0, limit: 50, offset: 25 },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.send.list({ offset: 25 });
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('offset=25');
        });
    });
    describe('reply', () => {
        it('should reply to email', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: {
                    id: 'sent-123',
                    to: 'original-sender@example.com',
                    subject: 'Re: Original Subject',
                    sentAt: Date.now(),
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const originalEmail = {
                from: { address: 'original-sender@example.com' },
                subject: 'Original Subject',
            };
            const result = await client.send.reply(originalEmail, {
                text: 'Thanks for your message!',
            });
            expect(result.to).toBe('original-sender@example.com');
            const [, options] = mockFetch.mock.calls[0];
            const body = JSON.parse(options.body);
            expect(body.to).toBe('original-sender@example.com');
            expect(body.subject).toBe('Re: Original Subject');
        });
        it('should not duplicate Re: prefix', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { id: 'sent', to: 'test@example.com', subject: 'Re: Test', sentAt: Date.now() },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.send.reply({ from: { address: 'test@example.com' }, subject: 'Re: Test' }, { text: 'Reply' });
            const [, options] = mockFetch.mock.calls[0];
            const body = JSON.parse(options.body);
            expect(body.subject).toBe('Re: Test');
            expect(body.subject).not.toBe('Re: Re: Test');
        });
        it('should handle missing subject', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { id: 'sent', to: 'test@example.com', subject: 'Re: (no subject)', sentAt: Date.now() },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.send.reply({ from: { address: 'test@example.com' } }, { text: 'Reply' });
            const [, options] = mockFetch.mock.calls[0];
            expect(JSON.parse(options.body).subject).toBe('Re: (no subject)');
        });
        it('should throw validation error for missing from address', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(
            // @ts-expect-error - testing runtime validation
            client.send.reply({ from: {} }, { text: 'Reply' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for missing content', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.send.reply({ from: { address: 'test@example.com' } }, {})).rejects.toThrow(ClawMailValidationError);
        });
    });
    describe('bulk', () => {
        it('should send to multiple recipients individually', async () => {
            const mockFetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 201,
                headers: new Headers({ 'content-type': 'application/json' }),
                json: async () => ({
                    id: `sent-${Math.random()}`,
                    to: 'test@example.com',
                    subject: 'Test',
                    sentAt: Date.now(),
                }),
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const recipients = ['user1@example.com', 'user2@example.com', 'user3@example.com'];
            const results = await client.send.bulk(recipients, {
                subject: 'Bulk Email',
                text: 'Hello!',
            });
            expect(results).toHaveLength(3);
            expect(mockFetch).toHaveBeenCalledTimes(3);
        });
        it('should throw validation error for empty recipients', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.send.bulk([], { subject: 'Test', text: 'Hello' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should validate all emails before sending', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.send.bulk(['valid@example.com', 'invalid-email', 'another@example.com'], { subject: 'Test', text: 'Hello' })).rejects.toThrow(ClawMailValidationError);
        });
    });
    describe('count', () => {
        it('should return total sent email count', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { data: [], total: 123, limit: 1, offset: 0 },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const count = await client.send.count();
            expect(count).toBe(123);
        });
    });
});
//# sourceMappingURL=send.test.js.map