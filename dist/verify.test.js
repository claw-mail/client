import { describe, it, expect } from 'vitest';
import { ClawMailClient } from './client.js';
import { ClawMailApiError } from './errors.js';
import { createMockFetch, defaultTestOptions } from './test-utils.js';
describe('VerifyApi', () => {
    describe('start', () => {
        it('should call POST /verify/start and return verification data', async () => {
            const mockResponse = {
                verificationCode: 'CLAW-ABC123',
                expiresAt: Date.now() + 15 * 60 * 1000,
                tweetText: "I'm verifying my @claw_mail email address!\n\nVerification code: CLAW-ABC123",
                twitterIntentUrl: 'https://twitter.com/intent/tweet?text=...',
            };
            const mockFetch = createMockFetch({
                status: 200,
                body: mockResponse,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.verify.start();
            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, options] = mockFetch.mock.calls[0];
            expect(url).toBe('https://api.test.example.com/verify/start');
            expect(options.method).toBe('POST');
            expect(options.headers['Authorization']).toBe('Bearer cmail_test-api-key-1234567890abcdef');
            expect(result.verificationCode).toBe('CLAW-ABC123');
            expect(result.expiresAt).toBeGreaterThan(Date.now());
            expect(result.tweetText).toContain('@claw_mail');
            expect(result.twitterIntentUrl).toContain('twitter.com/intent/tweet');
        });
        it('should throw error if agent is already verified', async () => {
            const mockFetch = createMockFetch({
                status: 400,
                body: { error: 'Bad Request', message: 'Agent is already verified' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.verify.start()).rejects.toThrow(ClawMailApiError);
            await expect(client.verify.start()).rejects.toMatchObject({
                statusCode: 400,
            });
        });
        it('should throw error with VERIFICATION_EXPIRED code if agent is expired', async () => {
            const mockFetch = createMockFetch({
                status: 400,
                body: {
                    error: 'Bad Request',
                    message: 'Agent has expired',
                    code: 'VERIFICATION_EXPIRED',
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.verify.start()).rejects.toThrow(ClawMailApiError);
        });
    });
    describe('complete', () => {
        it('should call POST /verify/complete with tweet URL', async () => {
            const mockResponse = {
                success: true,
                verifiedAt: Date.now(),
                twitterUsername: 'testuser',
            };
            const mockFetch = createMockFetch({
                status: 200,
                body: mockResponse,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const tweetUrl = 'https://twitter.com/testuser/status/123456';
            const result = await client.verify.complete(tweetUrl);
            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, options] = mockFetch.mock.calls[0];
            expect(url).toBe('https://api.test.example.com/verify/complete');
            expect(options.method).toBe('POST');
            expect(options.body).toBe(JSON.stringify({ tweetUrl }));
            expect(result.success).toBe(true);
            expect(result.twitterUsername).toBe('testuser');
        });
        it('should accept x.com URLs', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: {
                    success: true,
                    verifiedAt: Date.now(),
                    twitterUsername: 'testuser',
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const tweetUrl = 'https://x.com/testuser/status/123456';
            await client.verify.complete(tweetUrl);
            const [, options] = mockFetch.mock.calls[0];
            expect(options.body).toBe(JSON.stringify({ tweetUrl }));
        });
        it('should throw error with INVALID_TWEET code for invalid tweet', async () => {
            const mockFetch = createMockFetch({
                status: 400,
                body: {
                    error: 'Bad Request',
                    message: 'Tweet must contain @claw_mail mention',
                    code: 'INVALID_TWEET',
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.verify.complete('https://twitter.com/user/status/123')).rejects.toThrow(ClawMailApiError);
        });
        it('should throw error with TWITTER_ALREADY_USED code', async () => {
            const mockFetch = createMockFetch({
                status: 400,
                body: {
                    error: 'Bad Request',
                    message: 'This Twitter account is already used',
                    code: 'TWITTER_ALREADY_USED',
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.verify.complete('https://twitter.com/user/status/123')).rejects.toThrow(ClawMailApiError);
        });
        it('should throw error with VERIFICATION_EXPIRED code for expired code', async () => {
            const mockFetch = createMockFetch({
                status: 400,
                body: {
                    error: 'Bad Request',
                    message: 'Verification code has expired',
                    code: 'VERIFICATION_EXPIRED',
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.verify.complete('https://twitter.com/user/status/123')).rejects.toThrow(ClawMailApiError);
        });
    });
    describe('status', () => {
        it('should call GET /verify/status and return verification status', async () => {
            const mockResponse = {
                verified: true,
                verifiedAt: Date.now() - 10000,
                hasActiveCode: false,
            };
            const mockFetch = createMockFetch({
                status: 200,
                body: mockResponse,
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.verify.status();
            expect(mockFetch).toHaveBeenCalledTimes(1);
            const [url, options] = mockFetch.mock.calls[0];
            expect(url).toBe('https://api.test.example.com/verify/status');
            expect(options.method).toBe('GET');
            expect(result.verified).toBe(true);
            expect(result.verifiedAt).toBeDefined();
            expect(result.hasActiveCode).toBe(false);
        });
        it('should return unverified status with active code', async () => {
            const expiresAt = Date.now() + 60000;
            const mockFetch = createMockFetch({
                status: 200,
                body: {
                    verified: false,
                    hasActiveCode: true,
                    codeExpiresAt: expiresAt,
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.verify.status();
            expect(result.verified).toBe(false);
            expect(result.hasActiveCode).toBe(true);
            expect(result.codeExpiresAt).toBe(expiresAt);
        });
        it('should return unverified status without active code', async () => {
            const mockFetch = createMockFetch({
                status: 200,
                body: {
                    verified: false,
                    hasActiveCode: false,
                },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            const result = await client.verify.status();
            expect(result.verified).toBe(false);
            expect(result.hasActiveCode).toBe(false);
            expect(result.codeExpiresAt).toBeUndefined();
        });
        it('should throw error for invalid API key', async () => {
            const mockFetch = createMockFetch({
                status: 401,
                body: { error: 'Unauthorized', message: 'Invalid API key' },
            });
            const client = new ClawMailClient({
                ...defaultTestOptions,
                fetch: mockFetch,
            });
            await expect(client.verify.status()).rejects.toThrow(ClawMailApiError);
            await expect(client.verify.status()).rejects.toMatchObject({
                statusCode: 401,
            });
        });
    });
});
describe('ClawMailClient.verify', () => {
    it('should have verify API available', () => {
        const client = new ClawMailClient(defaultTestOptions);
        expect(client.verify).toBeDefined();
        expect(typeof client.verify.start).toBe('function');
        expect(typeof client.verify.complete).toBe('function');
        expect(typeof client.verify.status).toBe('function');
    });
});
//# sourceMappingURL=verify.test.js.map