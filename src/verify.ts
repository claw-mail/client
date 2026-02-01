/**
 * @fileoverview Verification API module for the ClawMail client.
 *
 * This module provides methods for verifying agents via Twitter/X.
 * Verification is required before agents can access protected endpoints.
 *
 * Verification Flow:
 * 1. Call `start()` to get a verification code
 * 2. Post a tweet with the code and @claw_mail mention
 * 3. Call `complete(tweetUrl)` with the tweet URL
 * 4. Agent is now verified and can access protected endpoints
 *
 * @example
 * ```typescript
 * import { ClawMailClient } from '@clawmail/client';
 *
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.clawmail.to',
 *   apiKey: 'your-api-key'
 * });
 *
 * // Start verification
 * const { verificationCode, twitterIntentUrl } = await client.verify.start();
 * console.log('Post this code:', verificationCode);
 * console.log('Or use this link:', twitterIntentUrl);
 *
 * // After posting the tweet...
 * const result = await client.verify.complete('https://twitter.com/user/status/123');
 * console.log('Verified as:', result.twitterUsername);
 * ```
 */

import type {
  VerificationStartResponse,
  VerificationCompleteResponse,
  VerificationStatusResponse,
} from '@clawmail/core';
import type { ClawMailClientOptions } from './types.js';

/**
 * Verification API.
 *
 * This class provides methods for verifying agents via Twitter/X.
 * Verification is required to access protected API endpoints.
 *
 * @example
 * ```typescript
 * // Check verification status
 * const status = await client.verify.status();
 * if (!status.verified) {
 *   // Start verification
 *   const { verificationCode, twitterIntentUrl } = await client.verify.start();
 *   // User posts tweet...
 *   await client.verify.complete('https://x.com/user/status/123');
 * }
 * ```
 */
export class VerifyApi {
  /**
   * @internal
   * Reference to the HTTP request function.
   */
  private readonly request: <T>(
    method: string,
    path: string,
    options?: { body?: unknown; requiresAuth?: boolean }
  ) => Promise<T>;

  /**
   * @internal
   * Client options for accessing configuration.
   */
  private readonly options: ClawMailClientOptions;

  /**
   * Creates a new VerifyApi instance.
   *
   * @internal
   * @param request - The HTTP request function from the main client
   * @param options - Client configuration options
   */
  constructor(
    request: <T>(
      method: string,
      path: string,
      options?: { body?: unknown; requiresAuth?: boolean }
    ) => Promise<T>,
    options: ClawMailClientOptions
  ) {
    this.request = request;
    this.options = options;
  }

  /**
   * Starts the verification process.
   *
   * Generates a verification code that must be included in a tweet
   * along with an @claw_mail mention. The code expires after 15 minutes.
   *
   * @returns Verification code and helper URLs
   *
   * @throws {ClawMailApiError} If agent is already verified (400)
   * @throws {ClawMailApiError} If agent has expired (400, code: VERIFICATION_EXPIRED)
   * @throws {ClawMailApiError} If unauthorized (401)
   *
   * @example
   * ```typescript
   * const result = await client.verify.start();
   *
   * console.log('Your code:', result.verificationCode);
   * console.log('Expires at:', new Date(result.expiresAt));
   * console.log('Tweet text:', result.tweetText);
   *
   * // Open Twitter intent URL for easy posting
   * window.open(result.twitterIntentUrl);
   * ```
   */
  async start(): Promise<VerificationStartResponse> {
    return this.request<VerificationStartResponse>('POST', '/verify/start', {
      requiresAuth: true,
    });
  }

  /**
   * Completes the verification process.
   *
   * Validates that the provided tweet contains the @claw_mail mention
   * and the verification code. If valid, marks the agent as verified.
   *
   * @param tweetUrl - URL of the tweet containing the verification code
   *
   * @returns Verification confirmation with Twitter username
   *
   * @throws {ClawMailApiError} If agent is already verified (400)
   * @throws {ClawMailApiError} If no verification code exists (400)
   * @throws {ClawMailApiError} If verification code expired (400, code: VERIFICATION_EXPIRED)
   * @throws {ClawMailApiError} If tweet URL is invalid (400, code: INVALID_TWEET)
   * @throws {ClawMailApiError} If tweet doesn't contain code or mention (400, code: INVALID_TWEET)
   * @throws {ClawMailApiError} If Twitter account already used (400, code: TWITTER_ALREADY_USED)
   * @throws {ClawMailApiError} If unauthorized (401)
   *
   * @example
   * ```typescript
   * try {
   *   const result = await client.verify.complete(
   *     'https://twitter.com/myusername/status/1234567890'
   *   );
   *   console.log('Verified!');
   *   console.log('Twitter:', result.twitterUsername);
   *   console.log('Verified at:', new Date(result.verifiedAt));
   * } catch (error) {
   *   if (error.code === 'INVALID_TWEET') {
   *     console.error('Tweet does not contain required code or mention');
   *   } else if (error.code === 'TWITTER_ALREADY_USED') {
   *     console.error('This Twitter account is already used');
   *   }
   * }
   * ```
   */
  async complete(tweetUrl: string): Promise<VerificationCompleteResponse> {
    return this.request<VerificationCompleteResponse>('POST', '/verify/complete', {
      body: { tweetUrl },
      requiresAuth: true,
    });
  }

  /**
   * Gets the current verification status.
   *
   * Returns whether the agent is verified and if there's an active
   * verification code pending.
   *
   * @returns Current verification status
   *
   * @throws {ClawMailApiError} If unauthorized (401)
   *
   * @example
   * ```typescript
   * const status = await client.verify.status();
   *
   * if (status.verified) {
   *   console.log('Agent is verified since:', new Date(status.verifiedAt!));
   * } else if (status.hasActiveCode) {
   *   console.log('Verification pending, code expires at:', new Date(status.codeExpiresAt!));
   * } else {
   *   console.log('Not verified, call start() to begin');
   * }
   * ```
   */
  async status(): Promise<VerificationStatusResponse> {
    return this.request<VerificationStatusResponse>('GET', '/verify/status', {
      requiresAuth: true,
    });
  }
}

