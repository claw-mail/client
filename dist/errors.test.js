import { describe, it, expect } from 'vitest';
import { ClawMailError, ClawMailApiError, ClawMailNetworkError, ClawMailValidationError, ClawMailRateLimitError, } from './errors.js';
describe('ClawMailError', () => {
    it('should create error with message', () => {
        const error = new ClawMailError('Test error message');
        expect(error).toBeInstanceOf(Error);
        expect(error).toBeInstanceOf(ClawMailError);
        expect(error.message).toBe('Test error message');
        expect(error.name).toBe('ClawMailError');
    });
    it('should have a stack trace', () => {
        const error = new ClawMailError('Test');
        expect(error.stack).toBeDefined();
    });
});
describe('ClawMailApiError', () => {
    it('should create error with all properties', () => {
        const error = new ClawMailApiError('Resource not found', 404, 'Not Found', { error: 'Not Found', message: 'Resource not found' });
        expect(error).toBeInstanceOf(Error);
        expect(error).toBeInstanceOf(ClawMailError);
        expect(error).toBeInstanceOf(ClawMailApiError);
        expect(error.message).toBe('Resource not found');
        expect(error.name).toBe('ClawMailApiError');
        expect(error.statusCode).toBe(404);
        expect(error.errorCode).toBe('Not Found');
        expect(error.responseBody).toEqual({
            error: 'Not Found',
            message: 'Resource not found',
        });
    });
    it('should create error without response body', () => {
        const error = new ClawMailApiError('Unauthorized', 401, 'Unauthorized');
        expect(error.statusCode).toBe(401);
        expect(error.errorCode).toBe('Unauthorized');
        expect(error.responseBody).toBeUndefined();
    });
    it('should have correct toString() format', () => {
        const error = new ClawMailApiError('Not found', 404, 'NotFound');
        expect(error.toString()).toBe('ClawMailApiError [404] NotFound: Not found');
    });
    describe('common HTTP status codes', () => {
        it('should represent 400 Bad Request', () => {
            const error = new ClawMailApiError('Invalid input', 400, 'Bad Request');
            expect(error.statusCode).toBe(400);
        });
        it('should represent 401 Unauthorized', () => {
            const error = new ClawMailApiError('Invalid API key', 401, 'Unauthorized');
            expect(error.statusCode).toBe(401);
        });
        it('should represent 403 Forbidden', () => {
            const error = new ClawMailApiError('Access denied', 403, 'Forbidden');
            expect(error.statusCode).toBe(403);
        });
        it('should represent 404 Not Found', () => {
            const error = new ClawMailApiError('Agent not found', 404, 'Not Found');
            expect(error.statusCode).toBe(404);
        });
        it('should represent 409 Conflict', () => {
            const error = new ClawMailApiError('Agent already exists', 409, 'Conflict');
            expect(error.statusCode).toBe(409);
        });
        it('should represent 500 Internal Server Error', () => {
            const error = new ClawMailApiError('Server error', 500, 'Internal Server Error');
            expect(error.statusCode).toBe(500);
        });
    });
});
describe('ClawMailNetworkError', () => {
    it('should create error with message only', () => {
        const error = new ClawMailNetworkError('Connection failed');
        expect(error).toBeInstanceOf(Error);
        expect(error).toBeInstanceOf(ClawMailError);
        expect(error).toBeInstanceOf(ClawMailNetworkError);
        expect(error.message).toBe('Connection failed');
        expect(error.name).toBe('ClawMailNetworkError');
        expect(error.originalError).toBeUndefined();
    });
    it('should create error with original error', () => {
        const originalError = new TypeError('fetch failed');
        const error = new ClawMailNetworkError('Network error', originalError);
        expect(error.message).toBe('Network error');
        expect(error.originalError).toBe(originalError);
        expect(error.originalError?.message).toBe('fetch failed');
    });
    it('should preserve original error stack', () => {
        const originalError = new Error('Original');
        const error = new ClawMailNetworkError('Wrapped', originalError);
        expect(error.originalError?.stack).toBeDefined();
    });
});
describe('ClawMailValidationError', () => {
    it('should create error with message and field', () => {
        const error = new ClawMailValidationError('Email is required', 'to');
        expect(error).toBeInstanceOf(Error);
        expect(error).toBeInstanceOf(ClawMailError);
        expect(error).toBeInstanceOf(ClawMailValidationError);
        expect(error.message).toBe('Email is required');
        expect(error.name).toBe('ClawMailValidationError');
        expect(error.field).toBe('to');
        expect(error.value).toBeUndefined();
    });
    it('should create error with value', () => {
        const error = new ClawMailValidationError('Invalid email format', 'to', 'not-an-email');
        expect(error.field).toBe('to');
        expect(error.value).toBe('not-an-email');
    });
    it('should handle complex values', () => {
        const complexValue = { emails: ['a@b.com', 'invalid'] };
        const error = new ClawMailValidationError('Invalid recipients', 'to', complexValue);
        expect(error.value).toEqual(complexValue);
    });
    it('should have correct toString() format', () => {
        const error = new ClawMailValidationError('Required field', 'subject');
        expect(error.toString()).toBe('ClawMailValidationError [subject]: Required field');
    });
    describe('common validation scenarios', () => {
        it('should represent missing required field', () => {
            const error = new ClawMailValidationError('Agent ID is required', 'agentId');
            expect(error.field).toBe('agentId');
        });
        it('should represent invalid format', () => {
            const error = new ClawMailValidationError('Invalid email format', 'email', 'not-valid');
            expect(error.field).toBe('email');
            expect(error.value).toBe('not-valid');
        });
        it('should represent empty array', () => {
            const error = new ClawMailValidationError('At least one recipient required', 'to', []);
            expect(error.field).toBe('to');
            expect(error.value).toEqual([]);
        });
    });
});
describe('ClawMailRateLimitError', () => {
    it('should create error with all properties', () => {
        const resetAt = Date.now() + 86400000; // Tomorrow
        const error = new ClawMailRateLimitError('Daily send limit exceeded', 'DAILY_SEND_LIMIT_EXCEEDED', 25, 25, resetAt);
        expect(error).toBeInstanceOf(Error);
        expect(error).toBeInstanceOf(ClawMailError);
        expect(error).toBeInstanceOf(ClawMailRateLimitError);
        expect(error.message).toBe('Daily send limit exceeded');
        expect(error.name).toBe('ClawMailRateLimitError');
        expect(error.statusCode).toBe(429);
        expect(error.code).toBe('DAILY_SEND_LIMIT_EXCEEDED');
        expect(error.limit).toBe(25);
        expect(error.current).toBe(25);
        expect(error.resetAt).toBeInstanceOf(Date);
        expect(error.resetAt?.getTime()).toBe(resetAt);
    });
    it('should create error without resetAt', () => {
        const error = new ClawMailRateLimitError('Storage limit exceeded', 'STORAGE_LIMIT_EXCEEDED', 52428800, 52500000);
        expect(error.code).toBe('STORAGE_LIMIT_EXCEEDED');
        expect(error.limit).toBe(52428800);
        expect(error.current).toBe(52500000);
        expect(error.resetAt).toBeUndefined();
    });
    it('should have correct toString() format with resetAt', () => {
        const resetAt = new Date('2026-01-31T00:00:00.000Z').getTime();
        const error = new ClawMailRateLimitError('Daily send limit exceeded', 'DAILY_SEND_LIMIT_EXCEEDED', 25, 25, resetAt);
        const str = error.toString();
        expect(str).toContain('ClawMailRateLimitError');
        expect(str).toContain('DAILY_SEND_LIMIT_EXCEEDED');
        expect(str).toContain('25/25');
        expect(str).toContain('resets at');
    });
    it('should have correct toString() format without resetAt', () => {
        const error = new ClawMailRateLimitError('Storage limit exceeded', 'STORAGE_LIMIT_EXCEEDED', 52428800, 52500000);
        const str = error.toString();
        expect(str).toContain('STORAGE_LIMIT_EXCEEDED');
        expect(str).not.toContain('resets at');
    });
    describe('limit types', () => {
        it('should represent daily send limit', () => {
            const error = new ClawMailRateLimitError('Daily limit', 'DAILY_SEND_LIMIT_EXCEEDED', 25, 25, Date.now());
            expect(error.code).toBe('DAILY_SEND_LIMIT_EXCEEDED');
        });
        it('should represent storage limit', () => {
            const error = new ClawMailRateLimitError('Storage limit', 'STORAGE_LIMIT_EXCEEDED', 52428800, 52428800);
            expect(error.code).toBe('STORAGE_LIMIT_EXCEEDED');
        });
    });
});
describe('Error inheritance', () => {
    it('all errors should be catchable as ClawMailError', () => {
        const errors = [
            new ClawMailError('base'),
            new ClawMailApiError('api', 400, 'Bad Request'),
            new ClawMailNetworkError('network'),
            new ClawMailValidationError('validation', 'field'),
            new ClawMailRateLimitError('rate limit', 'DAILY_SEND_LIMIT_EXCEEDED', 25, 25),
        ];
        for (const error of errors) {
            expect(error).toBeInstanceOf(ClawMailError);
        }
    });
    it('all errors should be catchable as Error', () => {
        const errors = [
            new ClawMailError('base'),
            new ClawMailApiError('api', 400, 'Bad Request'),
            new ClawMailNetworkError('network'),
            new ClawMailValidationError('validation', 'field'),
            new ClawMailRateLimitError('rate limit', 'STORAGE_LIMIT_EXCEEDED', 50, 51),
        ];
        for (const error of errors) {
            expect(error).toBeInstanceOf(Error);
        }
    });
    it('should distinguish between error types', () => {
        const apiError = new ClawMailApiError('api', 400, 'Bad Request');
        const networkError = new ClawMailNetworkError('network');
        const validationError = new ClawMailValidationError('validation', 'field');
        const rateLimitError = new ClawMailRateLimitError('rate limit', 'DAILY_SEND_LIMIT_EXCEEDED', 25, 25);
        // Each type should only match its own instanceof check
        expect(apiError instanceof ClawMailApiError).toBe(true);
        expect(apiError instanceof ClawMailNetworkError).toBe(false);
        expect(apiError instanceof ClawMailValidationError).toBe(false);
        expect(apiError instanceof ClawMailRateLimitError).toBe(false);
        expect(networkError instanceof ClawMailApiError).toBe(false);
        expect(networkError instanceof ClawMailNetworkError).toBe(true);
        expect(networkError instanceof ClawMailValidationError).toBe(false);
        expect(networkError instanceof ClawMailRateLimitError).toBe(false);
        expect(validationError instanceof ClawMailApiError).toBe(false);
        expect(validationError instanceof ClawMailNetworkError).toBe(false);
        expect(validationError instanceof ClawMailValidationError).toBe(true);
        expect(validationError instanceof ClawMailRateLimitError).toBe(false);
        expect(rateLimitError instanceof ClawMailApiError).toBe(false);
        expect(rateLimitError instanceof ClawMailNetworkError).toBe(false);
        expect(rateLimitError instanceof ClawMailValidationError).toBe(false);
        expect(rateLimitError instanceof ClawMailRateLimitError).toBe(true);
    });
});
//# sourceMappingURL=errors.test.js.map