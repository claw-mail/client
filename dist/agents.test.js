import { describe, it, expect } from 'vitest';
import { ClawMailClient } from './client.js';
import { ClawMailApiError, ClawMailValidationError } from './errors.js';
import { createMockFetch, defaultTestOptions, sampleAgent } from './test-utils.js';
describe('AgentsApi', () => {
    describe('create', () => {
        it('should create agent successfully', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: {
                    agent: { ...sampleAgent, id: 'new-agent', name: 'New Agent' },
                    apiKey: 'new-api-key-12345',
                },
            });
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                fetch: mockFetch,
            });
            const result = await client.agents.create({
                id: 'new-agent',
                name: 'New Agent',
            });
            expect(result.agent.id).toBe('new-agent');
            expect(result.agent.name).toBe('New Agent');
            expect(result.apiKey).toBe('new-api-key-12345');
        });
        it('should create agent with metadata', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: {
                    agent: { ...sampleAgent, metadata: { tier: 'premium' } },
                    apiKey: 'key',
                },
            });
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                fetch: mockFetch,
            });
            const result = await client.agents.create({
                id: 'agent',
                name: 'Agent',
                metadata: { tier: 'premium' },
            });
            expect(result.agent.metadata).toEqual({ tier: 'premium' });
        });
        it('should not require authentication', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { agent: sampleAgent, apiKey: 'key' },
            });
            // No apiKey or agentId
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                fetch: mockFetch,
            });
            await client.agents.create({ id: 'agent', name: 'Agent' });
            const calls = mockFetch.mock.calls;
            expect(calls.length).toBeGreaterThan(0);
            const [, options] = calls[0];
            expect(options.headers['Authorization']).toBeUndefined();
        });
        it('should throw validation error for missing id', async () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            await expect(
            // @ts-expect-error - testing runtime validation
            client.agents.create({ name: 'Agent' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for missing name', async () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            await expect(
            // @ts-expect-error - testing runtime validation
            client.agents.create({ id: 'agent' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw validation error for invalid id format', async () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            await expect(client.agents.create({ id: 'agent@invalid', name: 'Agent' })).rejects.toThrow(ClawMailValidationError);
        });
        it('should accept valid id formats', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { agent: sampleAgent, apiKey: 'key' },
            });
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                fetch: mockFetch,
            });
            // Various valid formats
            const validIds = ['agent', 'my-agent', 'my_agent', 'Agent123', 'AGENT', 'agent-1_2'];
            for (const id of validIds) {
                await expect(client.agents.create({ id, name: 'Agent' })).resolves.toBeDefined();
            }
        });
        it('should handle 409 Conflict for duplicate agent', async () => {
            const mockFetch = createMockFetch({
                status: 409,
                body: { error: 'Conflict', message: 'Agent already exists' },
            });
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                fetch: mockFetch,
            });
            await expect(client.agents.create({ id: 'existing-agent', name: 'Agent' })).rejects.toMatchObject({
                statusCode: 409,
                errorCode: 'Conflict',
            });
        });
    });
    describe('get', () => {
        it('should get agent details', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: sampleAgent,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.agents.get();
            expect(result.id).toBe('test-agent');
            expect(result.name).toBe('Test Agent');
            expect(result.email).toBe('test-agent@example.com');
        });
        it('should get agent by specific id', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { ...sampleAgent, id: 'other-agent' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.agents.get('other-agent');
            expect(result.id).toBe('other-agent');
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('/agents/other-agent');
        });
        it('should require authentication', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: sampleAgent,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.agents.get();
            const [, options] = mockFetch.mock.calls[0];
            expect(options.headers['Authorization']).toBe('Bearer cmail_test-api-key-1234567890abcdef');
        });
        it('should throw validation error when agentId not configured', async () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                apiKey: 'key',
                // No agentId
            });
            await expect(client.agents.get()).rejects.toThrow(ClawMailValidationError);
        });
        it('should handle 401 Unauthorized', async () => {
            const mockFetch = createMockFetch({
                status: 401,
                body: { error: 'Unauthorized', message: 'Invalid API key' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.agents.get()).rejects.toThrow(ClawMailApiError);
        });
        it('should handle 404 Not Found', async () => {
            const mockFetch = createMockFetch({
                status: 404,
                body: { error: 'Not Found', message: 'Agent not found' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.agents.get()).rejects.toMatchObject({
                statusCode: 404,
            });
        });
    });
    describe('delete', () => {
        it('should delete agent successfully', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { success: true, message: 'Agent deleted' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.agents.delete();
            expect(result.success).toBe(true);
            expect(result.message).toContain('deleted');
        });
        it('should delete specific agent by id', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { success: true, message: 'Agent deleted' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.agents.delete('other-agent');
            const [url, options] = mockFetch.mock.calls[0];
            expect(url).toContain('/agents/other-agent');
            expect(options.method).toBe('DELETE');
        });
        it('should require authentication', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { success: true, message: 'Deleted' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.agents.delete();
            const [, options] = mockFetch.mock.calls[0];
            expect(options.headers['Authorization']).toBeDefined();
        });
        it('should throw validation error when agentId not configured', async () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                apiKey: 'key',
            });
            await expect(client.agents.delete()).rejects.toThrow(ClawMailValidationError);
        });
    });
    describe('rotateKey', () => {
        it('should rotate API key successfully', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: {
                    apiKey: 'new-api-key-67890',
                    message: 'API key rotated successfully',
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.agents.rotateKey();
            expect(result.apiKey).toBe('new-api-key-67890');
            expect(result.message).toContain('rotated');
        });
        it('should make POST request', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { apiKey: 'key', message: 'Rotated' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.agents.rotateKey();
            const [url, options] = mockFetch.mock.calls[0];
            expect(url).toContain('/agents/test-agent/rotate-key');
            expect(options.method).toBe('POST');
        });
        it('should require authentication', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { apiKey: 'key', message: 'Rotated' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.agents.rotateKey();
            const [, options] = mockFetch.mock.calls[0];
            expect(options.headers['Authorization']).toBeDefined();
        });
        it('should throw validation error when agentId not configured', async () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                apiKey: 'key',
            });
            await expect(client.agents.rotateKey()).rejects.toThrow(ClawMailValidationError);
        });
        it('should allow rotating key for specific agent', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: { apiKey: 'key', message: 'Rotated' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await client.agents.rotateKey('other-agent');
            const [url] = mockFetch.mock.calls[0];
            expect(url).toContain('/agents/other-agent/rotate-key');
        });
    });
});
//# sourceMappingURL=agents.test.js.map