import { describe, it, expect, vi } from 'vitest';
import { ClawMailClient } from './client.js';
import { ClawMailApiError, ClawMailNetworkError, ClawMailValidationError, ClawMailRateLimitError } from './errors.js';
import { createMockFetch, defaultTestOptions, sampleAgent } from './test-utils.js';
describe('ClawMailClient', () => {
    describe('constructor', () => {
        it('should create client with minimal options', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            expect(client).toBeInstanceOf(ClawMailClient);
            expect(client.getBaseUrl()).toBe('https://api.example.com');
        });
        it('should create client with full options', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                apiKey: 'test-key',
                agentId: 'test-agent',
                timeout: 60000,
                headers: { 'X-Custom': 'value' },
            });
            expect(client.getBaseUrl()).toBe('https://api.example.com');
            expect(client.getAgentId()).toBe('test-agent');
            expect(client.isAuthenticated()).toBe(true);
        });
        it('should normalize baseUrl (remove trailing slash)', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com/',
            });
            expect(client.getBaseUrl()).toBe('https://api.example.com');
        });
        it('should normalize baseUrl (remove multiple trailing slashes)', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com///',
            });
            expect(client.getBaseUrl()).toBe('https://api.example.com');
        });
        it('should throw validation error for missing baseUrl', () => {
            expect(() => {
                new ClawMailClient({ baseUrl: '' });
            }).toThrow(ClawMailValidationError);
        });
        it('should throw validation error for undefined baseUrl', () => {
            expect(() => {
                // @ts-expect-error - testing runtime validation
                new ClawMailClient({});
            }).toThrow(ClawMailValidationError);
        });
    });
    describe('isAuthenticated', () => {
        it('should return false when no apiKey or agentId', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            expect(client.isAuthenticated()).toBe(false);
        });
        it('should return false when only apiKey provided', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                apiKey: 'test-key',
            });
            expect(client.isAuthenticated()).toBe(false);
        });
        it('should return false when only agentId provided', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                agentId: 'test-agent',
            });
            expect(client.isAuthenticated()).toBe(false);
        });
        it('should return true when both apiKey and agentId provided', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                apiKey: 'test-key',
                agentId: 'test-agent',
            });
            expect(client.isAuthenticated()).toBe(true);
        });
    });
    describe('getAgentId', () => {
        it('should return undefined when not configured', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            expect(client.getAgentId()).toBeUndefined();
        });
        it('should return agentId when configured', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                agentId: 'my-agent',
            });
            expect(client.getAgentId()).toBe('my-agent');
        });
    });
    describe('withOptions', () => {
        it('should create new client with merged options', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                apiKey: 'key1',
            });
            const newClient = client.withOptions({
                apiKey: 'key2',
                agentId: 'agent',
            });
            expect(newClient).not.toBe(client);
            expect(newClient.getBaseUrl()).toBe('https://api.example.com');
            expect(newClient.getAgentId()).toBe('agent');
            expect(newClient.isAuthenticated()).toBe(true);
        });
        it('should preserve original client', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            client.withOptions({ agentId: 'new-agent' });
            expect(client.getAgentId()).toBeUndefined();
        });
    });
    describe('forAgent', () => {
        it('should create new client for specific agent', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            const agentClient = client.forAgent('support-agent', 'support-key');
            expect(agentClient.getAgentId()).toBe('support-agent');
            expect(agentClient.isAuthenticated()).toBe(true);
        });
        it('should preserve baseUrl', () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
            });
            const agentClient = client.forAgent('agent', 'key');
            expect(agentClient.getBaseUrl()).toBe('https://api.example.com');
        });
    });
    describe('sub-APIs', () => {
        it('should have agents API', () => {
            const client = new ClawMailClient(defaultTestOptions);
            expect(client.agents).toBeDefined();
        });
        it('should have emails API', () => {
            const client = new ClawMailClient(defaultTestOptions);
            expect(client.emails).toBeDefined();
        });
        it('should have send API', () => {
            const client = new ClawMailClient(defaultTestOptions);
            expect(client.send).toBeDefined();
        });
        it('should have verify API', () => {
            const client = new ClawMailClient(defaultTestOptions);
            expect(client.verify).toBeDefined();
        });
    });
    describe('HTTP request handling', () => {
        it('should send GET request correctly', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: sampleAgent,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.agents.get();
            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, options] = mockFetch.mock.calls[0];
            expect(url).toBe('https://api.test.example.com/agents/test-agent');
            expect(options.method).toBe('GET');
        });
        it('should send POST request with body', async () => {
            const mockFetch = createMockFetch({
                status: 201,
                body: { agent: sampleAgent, apiKey: 'new-key' },
            });
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                fetch: mockFetch,
            });
            await client.agents.create({ id: 'new-agent', name: 'New Agent' });
            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [, options] = mockFetch.mock.calls[0];
            expect(options.method).toBe('POST');
            expect(options.body).toBe(JSON.stringify({ id: 'new-agent', name: 'New Agent' }));
        });
        it('should include Authorization header for authenticated requests', async () => {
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
        it('should include custom headers', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: sampleAgent,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                headers: { 'X-Custom-Header': 'custom-value' },
                fetch: mockFetch,
            });
            await client.agents.get();
            const [, options] = mockFetch.mock.calls[0];
            expect(options.headers['X-Custom-Header']).toBe('custom-value');
        });
        it('should always include Content-Type header', async () => {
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
            expect(options.headers['Content-Type']).toBe('application/json');
        });
    });
    describe('error handling', () => {
        it('should throw ClawMailApiError for 4xx responses', async () => {
            const mockFetch = createMockFetch({
                status: 404,
                body: { error: 'Not Found', message: 'Agent not found' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.agents.get()).rejects.toThrow(ClawMailApiError);
            await expect(client.agents.get()).rejects.toMatchObject({
                statusCode: 404,
                errorCode: 'Not Found',
            });
        });
        it('should throw ClawMailApiError for 5xx responses', async () => {
            const mockFetch = createMockFetch({
                status: 500,
                body: { error: 'Internal Server Error', message: 'Something went wrong' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.agents.get()).rejects.toThrow(ClawMailApiError);
            await expect(client.agents.get()).rejects.toMatchObject({
                statusCode: 500,
            });
        });
        it('should throw ClawMailNetworkError for network failures', async () => {
            const mockFetch = createMockFetch({
                throwError: new TypeError('fetch failed'),
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.agents.get()).rejects.toThrow(ClawMailNetworkError);
        });
        it('should throw ClawMailNetworkError for timeout', async () => {
            const mockFetch = vi.fn().mockImplementation(() => {
                const error = new DOMException('The operation was aborted', 'AbortError');
                throw error;
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                timeout: 100,
                fetch: mockFetch,
            });
            await expect(client.agents.get()).rejects.toThrow(ClawMailNetworkError);
        });
        it('should throw ClawMailValidationError when API key missing for auth request', async () => {
            const client = new ClawMailClient({
                baseUrl: 'https://api.example.com',
                agentId: 'test-agent',
                // No apiKey
            });
            await expect(client.agents.get()).rejects.toThrow(ClawMailValidationError);
        });
        it('should throw ClawMailRateLimitError for 429 responses with rate limit code', async () => {
            const resetAt = Date.now() + 86400000;
            const mockFetch = createMockFetch({
                status: 429,
                body: {
                    error: 'Rate Limit Exceeded',
                    message: 'Daily send limit of 25 emails reached',
                    code: 'DAILY_SEND_LIMIT_EXCEEDED',
                    limit: 25,
                    current: 25,
                    resetAt,
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            try {
                await client.send.email({
                    to: 'test@example.com',
                    subject: 'Test',
                    text: 'Hello',
                });
                expect.fail('Should have thrown');
            }
            catch (error) {
                expect(error).toBeInstanceOf(ClawMailRateLimitError);
                const rateLimitError = error;
                expect(rateLimitError.code).toBe('DAILY_SEND_LIMIT_EXCEEDED');
                expect(rateLimitError.limit).toBe(25);
                expect(rateLimitError.current).toBe(25);
                expect(rateLimitError.resetAt?.getTime()).toBe(resetAt);
            }
        });
        it('should throw ClawMailRateLimitError for storage limit exceeded', async () => {
            const mockFetch = createMockFetch({
                status: 429,
                body: {
                    error: 'Rate Limit Exceeded',
                    message: 'Storage limit exceeded',
                    code: 'STORAGE_LIMIT_EXCEEDED',
                    limit: 52428800,
                    current: 52500000,
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.agents.get()).rejects.toThrow(ClawMailRateLimitError);
            await expect(client.agents.get()).rejects.toMatchObject({
                code: 'STORAGE_LIMIT_EXCEEDED',
                limit: 52428800,
                current: 52500000,
            });
        });
    });
    describe('custom fetch implementation', () => {
        it('should use provided fetch function', async () => {
            const customFetch = vi.fn().mockResolvedValue({
                ok: true,
                status: 200,
                headers: new Headers({ 'content-type': 'application/json' }),
                json: async () => sampleAgent,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: customFetch,
            });
            await client.agents.get();
            expect(customFetch).toHaveBeenCalled();
        });
        it('should allow middleware-like fetch wrapper', async () => {
            const requests = [];
            const loggingFetch = async (input, init) => {
                const url = typeof input === 'string' ? input : input.toString();
                requests.push(url);
                return {
                    ok: true,
                    status: 200,
                    headers: new Headers({ 'content-type': 'application/json' }),
                    json: async () => sampleAgent,
                };
            };
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: loggingFetch,
            });
            await client.agents.get();
            expect(requests).toContain('https://api.test.example.com/agents/test-agent');
        });
    });
});
//# sourceMappingURL=client.test.js.map