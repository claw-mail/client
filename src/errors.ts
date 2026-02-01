/**
 * @fileoverview Custom error classes for the ClawMail client library.
 *
 * This module provides a hierarchy of error classes that help identify
 * and handle different types of errors that can occur when interacting
 * with the ClawMail API.
 *
 * Error Hierarchy:
 * - ClawMailError (base class)
 *   - ClawMailApiError (API returned an error response)
 *   - ClawMailNetworkError (network/connection issues)
 *   - ClawMailValidationError (invalid input)
 *
 * @example
 * ```typescript
 * import { ClawMailClient, ClawMailApiError, ClawMailNetworkError } from '@clawmail/client';
 *
 * try {
 *   await client.agents.get('my-agent');
 * } catch (error) {
 *   if (error instanceof ClawMailApiError) {
 *     console.error(`API Error ${error.statusCode}: ${error.message}`);
 *   } else if (error instanceof ClawMailNetworkError) {
 *     console.error('Network issue:', error.message);
 *   }
 * }
 * ```
 */

/**
 * Base error class for all ClawMail client errors.
 *
 * All errors thrown by the ClawMail client extend this class,
 * making it easy to catch all ClawMail-related errors in one catch block.
 *
 * @example
 * ```typescript
 * try {
 *   await client.emails.list('my-agent');
 * } catch (error) {
 *   if (error instanceof ClawMailError) {
 *     // Handle any ClawMail error
 *     console.error('ClawMail error:', error.message);
 *   }
 * }
 * ```
 */
export class ClawMailError extends Error {
  /**
   * Creates a new ClawMailError.
   *
   * @param message - Human-readable error message describing what went wrong
   */
  constructor(message: string) {
    super(message);
    this.name = 'ClawMailError';

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ClawMailError);
    }
  }
}

/**
 * Error thrown when the ClawMail API returns an error response.
 *
 * This error contains detailed information about what went wrong on the server side,
 * including the HTTP status code and the error message from the API.
 *
 * Common status codes:
 * - 400: Bad Request - Invalid input data
 * - 401: Unauthorized - Invalid or missing API key
 * - 404: Not Found - Resource doesn't exist
 * - 409: Conflict - Resource already exists (e.g., duplicate agent ID)
 * - 500: Internal Server Error - Server-side issue
 *
 * @example
 * ```typescript
 * try {
 *   await client.agents.get('non-existent-agent');
 * } catch (error) {
 *   if (error instanceof ClawMailApiError) {
 *     if (error.statusCode === 404) {
 *       console.log('Agent not found');
 *     } else if (error.statusCode === 401) {
 *       console.log('Invalid API key');
 *     }
 *   }
 * }
 * ```
 */
export class ClawMailApiError extends ClawMailError {
  /**
   * The HTTP status code returned by the API.
   *
   * Use this to determine the type of error:
   * - 4xx: Client errors (bad request, unauthorized, not found, etc.)
   * - 5xx: Server errors (internal error, service unavailable, etc.)
   */
  public readonly statusCode: number;

  /**
   * The error code returned by the API (e.g., "Unauthorized", "Not Found").
   *
   * This is a machine-readable error identifier that can be used for
   * programmatic error handling.
   */
  public readonly errorCode: string;

  /**
   * The raw response body from the API, if available.
   *
   * This can be useful for debugging or logging purposes.
   */
  public readonly responseBody?: unknown;

  /**
   * Creates a new ClawMailApiError.
   *
   * @param message - Human-readable error message
   * @param statusCode - HTTP status code from the API response
   * @param errorCode - Machine-readable error code from the API
   * @param responseBody - Optional raw response body for debugging
   */
  constructor(
    message: string,
    statusCode: number,
    errorCode: string,
    responseBody?: unknown
  ) {
    super(message);
    this.name = 'ClawMailApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.responseBody = responseBody;
  }

  /**
   * Creates a human-readable string representation of the error.
   *
   * @returns Formatted error string including status code and error code
   */
  override toString(): string {
    return `ClawMailApiError [${this.statusCode}] ${this.errorCode}: ${this.message}`;
  }
}

/**
 * Error thrown when a network or connection issue prevents the request from completing.
 *
 * This error indicates that the request never reached the server or the response
 * was not received. Common causes include:
 * - No internet connection
 * - DNS resolution failure
 * - Connection timeout
 * - Server unreachable
 *
 * @example
 * ```typescript
 * try {
 *   await client.agents.list();
 * } catch (error) {
 *   if (error instanceof ClawMailNetworkError) {
 *     console.log('Network issue - please check your connection');
 *     // Implement retry logic
 *   }
 * }
 * ```
 */
export class ClawMailNetworkError extends ClawMailError {
  /**
   * The original error that caused the network failure.
   *
   * This could be a fetch error, timeout error, or other low-level error.
   */
  public readonly originalError?: Error;

  /**
   * Creates a new ClawMailNetworkError.
   *
   * @param message - Human-readable error message
   * @param originalError - The original error that caused the network failure
   */
  constructor(message: string, originalError?: Error) {
    super(message);
    this.name = 'ClawMailNetworkError';
    this.originalError = originalError;
  }
}

/**
 * Error thrown when input validation fails before making an API request.
 *
 * This error is thrown by the client library when it detects invalid input
 * that would definitely fail on the server. Catching validation errors early
 * saves an unnecessary network round-trip.
 *
 * Common validation errors:
 * - Missing required fields
 * - Invalid email format
 * - Invalid agent ID format
 * - Empty arrays where at least one item is required
 *
 * @example
 * ```typescript
 * try {
 *   // This will throw ClawMailValidationError because 'to' is empty
 *   await client.send.email('my-agent', {
 *     to: [],
 *     subject: 'Test',
 *     text: 'Hello'
 *   });
 * } catch (error) {
 *   if (error instanceof ClawMailValidationError) {
 *     console.log('Invalid input:', error.field, '-', error.message);
 *   }
 * }
 * ```
 */
export class ClawMailValidationError extends ClawMailError {
  /**
   * The name of the field that failed validation.
   *
   * Use this to highlight the specific form field or parameter
   * that needs to be corrected.
   */
  public readonly field: string;

  /**
   * The invalid value that was provided.
   *
   * This can be useful for debugging or displaying to the user.
   */
  public readonly value?: unknown;

  /**
   * Creates a new ClawMailValidationError.
   *
   * @param message - Human-readable error message explaining the validation failure
   * @param field - The name of the field that failed validation
   * @param value - The invalid value that was provided
   */
  constructor(message: string, field: string, value?: unknown) {
    super(message);
    this.name = 'ClawMailValidationError';
    this.field = field;
    this.value = value;
  }

  /**
   * Creates a human-readable string representation of the error.
   *
   * @returns Formatted error string including field name
   */
  override toString(): string {
    return `ClawMailValidationError [${this.field}]: ${this.message}`;
  }
}

/**
 * Error thrown when a rate limit or quota is exceeded.
 *
 * This error indicates that the agent has exceeded a usage limit:
 * - STORAGE_LIMIT_EXCEEDED: Agent's mailbox is full (50MB limit)
 * - DAILY_SEND_LIMIT_EXCEEDED: Agent has sent too many emails today (25/day limit)
 *
 * @example
 * ```typescript
 * try {
 *   await client.send.email('my-agent', { to: 'user@example.com', subject: 'Hi', text: 'Hello' });
 * } catch (error) {
 *   if (error instanceof ClawMailRateLimitError) {
 *     if (error.code === 'DAILY_SEND_LIMIT_EXCEEDED') {
 *       console.log(`Daily limit reached. Resets at ${error.resetAt?.toISOString()}`);
 *     } else if (error.code === 'STORAGE_LIMIT_EXCEEDED') {
 *       console.log('Mailbox full. Delete some emails to free up space.');
 *     }
 *   }
 * }
 * ```
 */
export class ClawMailRateLimitError extends ClawMailError {
  /**
   * The HTTP status code (always 429 for rate limits)
   */
  public readonly statusCode: number = 429;

  /**
   * The specific limit that was exceeded
   */
  public readonly code: 'STORAGE_LIMIT_EXCEEDED' | 'DAILY_SEND_LIMIT_EXCEEDED';

  /**
   * The maximum allowed value for this limit
   */
  public readonly limit: number;

  /**
   * The current value that exceeded the limit
   */
  public readonly current: number;

  /**
   * When the limit will reset (for daily limits)
   */
  public readonly resetAt?: Date;

  /**
   * Creates a new ClawMailRateLimitError.
   *
   * @param message - Human-readable error message
   * @param code - The specific limit code that was exceeded
   * @param limit - The maximum allowed value
   * @param current - The current value
   * @param resetAt - When the limit resets (for time-based limits)
   */
  constructor(
    message: string,
    code: 'STORAGE_LIMIT_EXCEEDED' | 'DAILY_SEND_LIMIT_EXCEEDED',
    limit: number,
    current: number,
    resetAt?: number
  ) {
    super(message);
    this.name = 'ClawMailRateLimitError';
    this.code = code;
    this.limit = limit;
    this.current = current;
    this.resetAt = resetAt ? new Date(resetAt) : undefined;
  }

  /**
   * Creates a human-readable string representation of the error.
   *
   * @returns Formatted error string including limit details
   */
  override toString(): string {
    const resetInfo = this.resetAt ? ` (resets at ${this.resetAt.toISOString()})` : '';
    return `ClawMailRateLimitError [${this.code}]: ${this.message} (${this.current}/${this.limit})${resetInfo}`;
  }
}
