/**
 * Test utilities for the ClawMail client library
 */
import { vi } from 'vitest';
/**
 * Creates a mock fetch function that returns the specified response
 */
export function createMockFetch(options) {
    return vi.fn().mockImplementation(async () => {
        if (options.throwError) {
            throw options.throwError;
        }
        return {
            ok: (options.status ?? 200) >= 200 && (options.status ?? 200) < 300,
            status: options.status ?? 200,
            headers: new Headers({
                'content-type': 'application/json',
                ...(options.headers ?? {}),
            }),
            json: async () => options.body,
            text: async () => JSON.stringify(options.body),
        };
    });
}
/**
 * Creates a mock fetch that returns different responses based on URL/method
 */
export function createMockFetchRouter(routes) {
    return vi.fn().mockImplementation(async (input, init) => {
        const url = typeof input === 'string' ? input : input.toString();
        const method = init?.method ?? 'GET';
        for (const route of routes) {
            const methodMatches = !route.method || route.method === method;
            const urlMatches = typeof route.urlPattern === 'string'
                ? url.includes(route.urlPattern)
                : route.urlPattern.test(url);
            if (methodMatches && urlMatches) {
                if (route.throwError) {
                    throw route.throwError;
                }
                return {
                    ok: (route.status ?? 200) >= 200 && (route.status ?? 200) < 300,
                    status: route.status ?? 200,
                    headers: new Headers({
                        'content-type': 'application/json',
                    }),
                    json: async () => route.body,
                    text: async () => JSON.stringify(route.body),
                };
            }
        }
        // Default 404 response
        return {
            ok: false,
            status: 404,
            headers: new Headers({
                'content-type': 'application/json',
            }),
            json: async () => ({ error: 'Not Found', message: 'Route not found' }),
            text: async () => JSON.stringify({ error: 'Not Found', message: 'Route not found' }),
        };
    });
}
/**
 * Sample agent data for tests
 */
export const sampleAgent = {
    id: 'test-agent',
    name: 'Test Agent',
    email: 'test-agent@example.com',
    createdAt: 1704067200000,
    metadata: { tier: 'free' },
};
/**
 * Sample email data for tests
 */
export const sampleEmail = {
    id: 'email-123',
    agentId: 'test-agent',
    messageId: 'msg-abc',
    from: { address: 'sender@example.com', name: 'Sender Name' },
    to: 'test-agent@example.com',
    subject: 'Test Subject',
    bodyText: 'Hello, this is a test email.',
    bodyHtml: '<p>Hello, this is a test email.</p>',
    folder: 'inbox',
    isRead: false,
    receivedAt: 1704067200000,
};
/**
 * Sample sent email data for tests
 */
export const sampleSentEmail = {
    id: 'sent-123',
    agentId: 'test-agent',
    to: 'recipient@example.com',
    subject: 'Test Sent Email',
    bodyText: 'Hello!',
    bodyHtml: null,
    sentAt: 1704067200000,
    resendId: 'resend-abc',
};
/**
 * Default client options for tests
 */
export const defaultTestOptions = {
    baseUrl: 'https://api.test.example.com',
    apiKey: 'cmail_test-api-key-1234567890abcdef',
    agentId: 'test-agent',
};
//# sourceMappingURL=test-utils.js.map