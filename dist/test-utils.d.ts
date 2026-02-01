/**
 * Test utilities for the ClawMail client library
 */
/**
 * Creates a mock fetch function that returns the specified response
 */
export declare function createMockFetch(options: {
    status?: number;
    body?: unknown;
    headers?: Record<string, string>;
    throwError?: Error;
}): typeof fetch;
/**
 * Creates a mock fetch that returns different responses based on URL/method
 */
export declare function createMockFetchRouter(routes: Array<{
    method?: string;
    urlPattern: string | RegExp;
    status?: number;
    body?: unknown;
    throwError?: Error;
}>): typeof fetch;
/**
 * Sample agent data for tests
 */
export declare const sampleAgent: {
    id: string;
    name: string;
    email: string;
    createdAt: number;
    metadata: {
        tier: string;
    };
};
/**
 * Sample email data for tests
 */
export declare const sampleEmail: {
    id: string;
    agentId: string;
    messageId: string;
    from: {
        address: string;
        name: string;
    };
    to: string;
    subject: string;
    bodyText: string;
    bodyHtml: string;
    folder: string;
    isRead: boolean;
    receivedAt: number;
};
/**
 * Sample sent email data for tests
 */
export declare const sampleSentEmail: {
    id: string;
    agentId: string;
    to: string;
    subject: string;
    bodyText: string;
    bodyHtml: null;
    sentAt: number;
    resendId: string;
};
/**
 * Default client options for tests
 */
export declare const defaultTestOptions: {
    baseUrl: string;
    apiKey: string;
    agentId: string;
};
//# sourceMappingURL=test-utils.d.ts.map