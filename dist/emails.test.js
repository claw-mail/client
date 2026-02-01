import { describe, it, expect } from 'vitest';
import { ClawMailClient } from './client.js';
import { ClawMailValidationError } from './errors.js';
import { createMockFetch, defaultTestOptions, sampleEmail } from './test-utils.js';
describe('EmailsApi', () => {
    describe('list', () => {
        it('should list emails with default options', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: {
                    data: [sampleEmail],
                    total: 1,
                    limit: 50,
                    offset: 0,
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.emails.list();
            expect(result.data).toHaveLength(1);
            expect(result.data[0].id).toBe('email-123');
            expect(result.total).toBe(1);
        });
        it('should filter by folder', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { data: [], total: 0, limit: 50, offset: 0 },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.emails.list({ folder: 'archive' });
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('folder=archive');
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
            await client.emails.list({ limit: 20 });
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
            await client.emails.list({ limit: 500 });
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('limit=100');
        });
        it('should respect offset parameter', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { data: [], total: 100, limit: 50, offset: 50 },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.emails.list({ offset: 50 });
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('offset=50');
        });
        it('should combine multiple parameters', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { data: [], total: 0, limit: 25, offset: 50 },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.emails.list({ folder: 'inbox', limit: 25, offset: 50 });
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('folder=inbox');
            expect(url).toContain('limit=25');
            expect(url).toContain('offset=50');
        });
        it('should throw validation error when agentId not configured', async () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                apiKey: 'key',
            });
            await expect(client.emails.list()).rejects.toThrow(ClawMailValidationError);
        });
    });
    describe('get', () => {
        it('should get email by id', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: sampleEmail,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.emails.get('email-123');
            expect(result.id).toBe('email-123');
            expect(result.subject).toBe('Test Subject');
            expect(result.from.address).toBe('sender@example.com');
        });
        it('should construct correct URL', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: sampleEmail,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.emails.get('abc123');
            const [url] = mockFetch.mock.calls[0];
            expect(url).toBe('https://api.test.example.com/agents/test-agent/emails/abc123');
        });
        it('should throw validation error for missing emailId', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(
            // @ts-expect-error - testing runtime validation
            client.emails.get()).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for empty emailId', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.emails.get('')).rejects.toThrow(ClawMailValidationError);
        });
    });
    describe('update', () => {
        it('should update email folder', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { ...sampleEmail, folder: 'archive' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.emails.update('email-123', { folder: 'archive' });
            expect(result.folder).toBe('archive');
            const [, options] = mockFetch.mock.calls[0];
            expect(options.method).toBe('PATCH');
            expect(JSON.parse(options.body)).toEqual({ folder: 'archive' });
        });
        it('should update isRead status', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { ...sampleEmail, isRead: true },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.emails.update('email-123', { isRead: true });
            expect(result.isRead).toBe(true);
            const [, options] = mockFetch.mock.calls[0];
            expect(JSON.parse(options.body)).toEqual({ isRead: true });
        });
        it('should update multiple fields', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { ...sampleEmail, folder: 'archive', isRead: true },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.emails.update('email-123', { folder: 'archive', isRead: true });
            const [, options] = mockFetch.mock.calls[0];
            expect(JSON.parse(options.body)).toEqual({ folder: 'archive', isRead: true });
        });
        it('should throw validation error for missing emailId', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(
            // @ts-expect-error - testing runtime validation
            client.emails.update(undefined, { isRead: true })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for empty options', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(client.emails.update('email-123', {})).rejects.toThrow(ClawMailValidationError);
        });
    });
    describe('delete', () => {
        it('should soft delete email (move to trash)', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { success: true, message: 'Email moved to trash' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.emails.delete('email-123');
            expect(result.success).toBe(true);
            const [url] = mockFetch.mock.calls[0];
            expect(url).not.toContain('permanent');
        });
        it('should permanently delete email', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { success: true, message: 'Email permanently deleted' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.emails.delete('email-123', { permanent: true });
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('permanent=true');
        });
        it('should throw validation error for missing emailId', async () => {
            const client = new ClawMailClient(defaultTestOptions);
            await expect(
            // @ts-expect-error - testing runtime validation
            client.emails.delete()).rejects.toThrow(ClawMailValidationError);
        });
    });
    describe('convenience methods', () => {
        describe('markAsRead', () => {
            it('should mark email as read', async () => {
                const mockFetch = createMockFetch({
                    status: 200,
                    body: { ...sampleEmail, isRead: true },
                });
                const client = new ClawMailClient({
                    ...defaultTestOptions,
                    fetch: mockFetch,
                });
                const result = await client.emails.markAsRead('email-123');
                expect(result.isRead).toBe(true);
                const [, options] = mockFetch.mock.calls[0];
                expect(JSON.parse(options.body)).toEqual({ isRead: true });
            });
        });
        describe('markAsUnread', () => {
            it('should mark email as unread', async () => {
                const mockFetch = createMockFetch({
                    status: 200,
                    body: { ...sampleEmail, isRead: false },
                });
                const client = new ClawMailClient({
                    ...defaultTestOptions,
                    fetch: mockFetch,
                });
                const result = await client.emails.markAsUnread('email-123');
                expect(result.isRead).toBe(false);
                const [, options] = mockFetch.mock.calls[0];
                expect(JSON.parse(options.body)).toEqual({ isRead: false });
            });
        });
        describe('move', () => {
            it('should move email to folder', async () => {
                const mockFetch = createMockFetch({
                    status: 200,
                    body: { ...sampleEmail, folder: 'important' },
                });
                const client = new ClawMailClient({
                    ...defaultTestOptions,
                    fetch: mockFetch,
                });
                const result = await client.emails.move('email-123', 'important');
                expect(result.folder).toBe('important');
                const [, options] = mockFetch.mock.calls[0];
                expect(JSON.parse(options.body)).toEqual({ folder: 'important' });
            });
            it('should throw validation error for empty folder', async () => {
                const client = new ClawMailClient(defaultTestOptions);
                await expect(client.emails.move('email-123', '')).rejects.toThrow(ClawMailValidationError);
            });
        });
        describe('archive', () => {
            it('should archive email (move to archive and mark read)', async () => {
                const mockFetch = createMockFetch({
                    status: 200,
                    body: { ...sampleEmail, folder: 'archive', isRead: true },
                });
                const client = new ClawMailClient({
                    ...defaultTestOptions,
                    fetch: mockFetch,
                });
                const result = await client.emails.archive('email-123');
                expect(result.folder).toBe('archive');
                expect(result.isRead).toBe(true);
                const [, options] = mockFetch.mock.calls[0];
                expect(JSON.parse(options.body)).toEqual({ folder: 'archive', isRead: true });
            });
        });
        describe('count', () => {
            it('should return total email count', async () => {
                const mockFetch = createMockFetch({
                    status: 200,
                    body: { data: [], total: 42, limit: 1, offset: 0 },
                });
                const client = new ClawMailClient({
                    ...defaultTestOptions,
                    fetch: mockFetch,
                });
                const count = await client.emails.count();
                expect(count).toBe(42);
            });
            it('should count emails in specific folder', async () => {
                const mockFetch = createMockFetch({
                    status: 200,
                    body: { data: [], total: 10, limit: 1, offset: 0 },
                });
                const client = new ClawMailClient({
                    ...defaultTestOptions,
                    fetch: mockFetch,
                });
                const count = await client.emails.count('inbox');
                expect(count).toBe(10);
                const [url] = mockFetch.mock.calls[0];
                expect(url).toContain('folder=inbox');
            });
        });
    });
});
//# sourceMappingURL=emails.test.js.map