/**
 * @fileoverview Main ClawMail client class.
 *
 * This is the entry point for interacting with the ClawMail API. The client
 * provides a unified interface for all ClawMail operations including:
 *
 * - Agent management (create, get, delete, rotate keys)
 * - Email operations (list, read, update, delete)
 * - Sending emails (single, bulk, replies)
 *
 * The client handles:
 * - Authentication via API keys
 * - Request/response formatting
 * - Error handling and retries
 * - Type-safe API interactions
 *
 * @example
 * ```typescript
 * import { ClawMailClient } from '@clawmail/client';
 *
 * // Create an unauthenticated client (for agent creation)
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.clawmail.to'
 * });
 *
 * // Create a new agent
 * const result = await client.agents.create({
 *   id: 'my-agent',
 *   name: 'My First Agent'
 * });
 *
 * // Create an authenticated client
 * const authClient = new ClawMailClient({
 *   baseUrl: 'https://api.clawmail.to',
 *   apiKey: result.apiKey,
 *   agentId: 'my-agent'
 * });
 *
 * // Now use the authenticated client
 * const agent = await authClient.agents.get();
 * console.log('Agent email:', agent.email);
 *
 * const inbox = await authClient.emails.list();
 * console.log('Emails:', inbox.total);
 *
 * await authClient.send.email({
 *   to: 'test@example.com',
 *   subject: 'Hello!',
 *   text: 'This is a test email.'
 * });
 * ```
 */

import type { ClawMailClientOptions } from './types.js';
import {
  ClawMailApiError,
  ClawMailNetworkError,
  ClawMailRateLimitError,
  ClawMailValidationError,
} from './errors.js';
import { AgentsApi } from './agents.js';
import { EmailsApi } from './emails.js';
import { SendApi } from './send.js';
import { VerifyApi } from './verify.js';

/**
 * Default timeout for requests (30 seconds).
 * @internal
 */
const DEFAULT_TIMEOUT = 30_000;

/**
 * ClawMail API Client.
 *
 * The main entry point for interacting with the ClawMail API. Provides
 * type-safe methods for all email operations.
 *
 * **Usage Patterns:**
 *
 * 1. **Agent Creation (no auth):** Use a client without apiKey/agentId to create new agents.
 *
 * 2. **Agent Operations (with auth):** Configure apiKey and agentId for all other operations.
 *
 * 3. **Multiple Agents:** Create separate client instances for each agent.
 *
 * **Client Configuration:**
 *
 * | Option | Required | Description |
 * |--------|----------|-------------|
 * | baseUrl | Yes | ClawMail API URL |
 * | apiKey | For auth | Agent's API key |
 * | agentId | For auth | Agent's unique ID |
 * | timeout | No | Request timeout (ms) |
 * | headers | No | Custom headers |
 * | fetch | No | Custom fetch function |
 *
 * @example
 * ```typescript
 * // Basic client for agent creation
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.example.com'
 * });
 *
 * // Full client for authenticated operations
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.example.com',
 *   apiKey: 'your-api-key',
 *   agentId: 'your-agent-id',
 *   timeout: 60000, // 60 second timeout
 *   headers: {
 *     'X-Custom-Header': 'value'
 *   }
 * });
 *
 * // Access sub-APIs
 * client.agents  // Agent management
 * client.emails  // Email operations
 * client.send    // Send emails
 * ```
 */
export class ClawMailClient {
  /**
   * Client configuration options.
   * @internal
   */
  private readonly options: Required<
    Pick<ClawMailClientOptions, 'baseUrl' | 'timeout'>
  > &
    ClawMailClientOptions;

  /**
   * The fetch function to use for HTTP requests.
   * @internal
   */
  private readonly fetchFn: typeof fetch;

  /**
   * Agent management API.
   *
   * Provides methods for creating, retrieving, and managing agents.
   *
   * **Available Methods:**
   * - `create(options)` - Create a new agent (no auth required)
   * - `get(agentId?)` - Get agent details
   * - `delete(agentId?)` - Delete an agent
   * - `rotateKey(agentId?)` - Generate new API key
   *
   * @example
   * ```typescript
   * // Create agent (no auth)
   * const result = await client.agents.create({
   *   id: 'support',
   *   name: 'Support Bot'
   * });
   *
   * // Get agent (requires auth)
   * const agent = await client.agents.get();
   *
   * // Rotate key (requires auth)
   * const newKey = await client.agents.rotateKey();
   * ```
   */
  public readonly agents: AgentsApi;

  /**
   * Email management API.
   *
   * Provides methods for managing received emails.
   *
   * **Available Methods:**
   * - `list(options?)` - List emails with filtering
   * - `get(emailId)` - Get single email
   * - `update(emailId, options)` - Update email
   * - `delete(emailId, options?)` - Delete email
   * - `markAsRead(emailId)` - Mark as read
   * - `markAsUnread(emailId)` - Mark as unread
   * - `move(emailId, folder)` - Move to folder
   * - `archive(emailId)` - Archive email
   * - `count(folder?)` - Count emails
   *
   * @example
   * ```typescript
   * // List inbox
   * const inbox = await client.emails.list({ folder: 'inbox' });
   *
   * // Process emails
   * for (const email of inbox.data) {
   *   console.log(email.subject);
   *   await client.emails.archive(email.id);
   * }
   * ```
   */
  public readonly emails: EmailsApi;

  /**
   * Email sending API.
   *
   * Provides methods for sending emails.
   *
   * **Available Methods:**
   * - `email(options)` - Send an email
   * - `list(options?)` - List sent emails
   * - `reply(email, content)` - Reply to email
   * - `bulk(recipients, options)` - Bulk send
   * - `count()` - Count sent emails
   *
   * @example
   * ```typescript
   * // Send email
   * await client.send.email({
   *   to: 'user@example.com',
   *   subject: 'Hello',
   *   text: 'Hi there!'
   * });
   *
   * // Reply to email
   * const email = await client.emails.get('email-id');
   * await client.send.reply(email, {
   *   text: 'Thanks for your message!'
   * });
   * ```
   */
  public readonly send: SendApi;

  /**
   * Verification API.
   *
   * Provides methods for verifying agents via Twitter/X.
   * Verification is required before agents can access protected endpoints.
   *
   * **Available Methods:**
   * - `start()` - Start verification, get code
   * - `complete(tweetUrl)` - Complete with tweet URL
   * - `status()` - Check verification status
   *
   * @example
   * ```typescript
   * // Check if verified
   * const status = await client.verify.status();
   * if (!status.verified) {
   *   // Start verification
   *   const { verificationCode, twitterIntentUrl } = await client.verify.start();
   *   // User posts tweet...
   *   await client.verify.complete('https://x.com/user/status/123');
   * }
   * ```
   */
  public readonly verify: VerifyApi;

  /**
   * Creates a new ClawMail client instance.
   *
   * @param options - Client configuration options
   * @param options.baseUrl - The ClawMail API base URL (required)
   * @param options.apiKey - API key for authentication (required for most operations)
   * @param options.agentId - Agent ID for authenticated operations
   * @param options.timeout - Request timeout in milliseconds (default: 30000)
   * @param options.headers - Custom headers to include in all requests
   * @param options.fetch - Custom fetch implementation
   *
   * @throws {ClawMailValidationError} If baseUrl is not provided
   *
   * @example
   * ```typescript
   * // Minimal configuration
   * const client = new ClawMailClient({
   *   baseUrl: 'https://api.clawmail.to'
   * });
   *
   * // Full configuration
   * const client = new ClawMailClient({
   *   baseUrl: 'https://api.clawmail.to',
   *   apiKey: 'your-api-key',
   *   agentId: 'your-agent-id',
   *   timeout: 60000,
   *   headers: {
   *     'X-Request-ID': 'unique-id'
   *   }
   * });
   * ```
   */
  constructor(options: ClawMailClientOptions) {
    // Validate required options
    if (!options.baseUrl) {
      throw new ClawMailValidationError(
        'baseUrl is required',
        'baseUrl'
      );
    }

    // Normalize baseUrl (remove trailing slash)
    const baseUrl = options.baseUrl.replace(/\/+$/, '');

    // Store options with defaults
    this.options = {
      ...options,
      baseUrl,
      timeout: options.timeout ?? DEFAULT_TIMEOUT,
    };

    // Use provided fetch or global fetch
    this.fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);

    // Initialize sub-APIs
    this.agents = new AgentsApi(this.request.bind(this), this.options);
    this.emails = new EmailsApi(this.request.bind(this), this.options);
    this.send = new SendApi(this.request.bind(this), this.options);
    this.verify = new VerifyApi(this.request.bind(this), this.options);
  }

  /**
   * Makes an HTTP request to the ClawMail API.
   *
   * @internal
   * @param method - HTTP method (GET, POST, PATCH, DELETE)
   * @param path - API path (e.g., '/agents')
   * @param options - Request options
   * @returns Parsed JSON response
   */
  private async request<T>(
    method: string,
    path: string,
    options: { body?: unknown; requiresAuth?: boolean } = {}
  ): Promise<T> {
    const url = `${this.options.baseUrl}${path}`;

    // Build headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...this.options.headers,
    };

    // Add authorization header if required
    if (options.requiresAuth) {
      if (!this.options.apiKey) {
        throw new ClawMailValidationError(
          'API key is required for this operation. Configure it in client options.',
          'apiKey'
        );
      }
      headers['Authorization'] = `Bearer ${this.options.apiKey}`;
    }

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.options.timeout);

    try {
      const response = await this.fetchFn(url, {
        method,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Parse response
      const contentType = response.headers.get('content-type');
      let data: unknown;

      if (contentType?.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      // Handle error responses
      if (!response.ok) {
        const errorData = data as {
          error?: string;
          message?: string;
          code?: 'STORAGE_LIMIT_EXCEEDED' | 'DAILY_SEND_LIMIT_EXCEEDED';
          limit?: number;
          current?: number;
          resetAt?: number;
        } | undefined;

        // Handle rate limit errors (429)
        if (response.status === 429 && errorData?.code) {
          throw new ClawMailRateLimitError(
            errorData.message ?? 'Rate limit exceeded',
            errorData.code,
            errorData.limit ?? 0,
            errorData.current ?? 0,
            errorData.resetAt
          );
        }

        throw new ClawMailApiError(
          errorData?.message ?? `Request failed with status ${response.status}`,
          response.status,
          errorData?.error ?? 'Unknown',
          data
        );
      }

      return data as T;
    } catch (error) {
      clearTimeout(timeoutId);

      // Re-throw ClawMail errors
      if (
        error instanceof ClawMailApiError ||
        error instanceof ClawMailValidationError ||
        error instanceof ClawMailRateLimitError
      ) {
        throw error;
      }

      // Handle abort (timeout)
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ClawMailNetworkError(
          `Request timed out after ${this.options.timeout}ms`,
          error
        );
      }

      // Handle other fetch errors
      if (error instanceof TypeError) {
        throw new ClawMailNetworkError(
          `Network error: ${error.message}`,
          error
        );
      }

      // Re-throw unknown errors
      throw error;
    }
  }

  /**
   * Checks if the client is configured for authenticated requests.
   *
   * Returns true if both apiKey and agentId are configured.
   *
   * @returns true if authenticated requests can be made
   *
   * @example
   * ```typescript
   * const client = new ClawMailClient({ baseUrl: '...' });
   * console.log(client.isAuthenticated()); // false
   *
   * const authClient = new ClawMailClient({
   *   baseUrl: '...',
   *   apiKey: '...',
   *   agentId: '...'
   * });
   * console.log(authClient.isAuthenticated()); // true
   * ```
   */
  isAuthenticated(): boolean {
    return !!(this.options.apiKey && this.options.agentId);
  }

  /**
   * Gets the configured agent ID.
   *
   * @returns The agent ID, or undefined if not configured
   *
   * @example
   * ```typescript
   * const agentId = client.getAgentId();
   * if (agentId) {
   *   console.log('Configured for agent:', agentId);
   * }
   * ```
   */
  getAgentId(): string | undefined {
    return this.options.agentId;
  }

  /**
   * Gets the configured base URL.
   *
   * @returns The base URL
   *
   * @example
   * ```typescript
   * console.log('API URL:', client.getBaseUrl());
   * ```
   */
  getBaseUrl(): string {
    return this.options.baseUrl;
  }

  /**
   * Creates a new client instance with different configuration.
   *
   * Useful for switching agents or updating API keys without creating
   * an entirely new client.
   *
   * @param options - New options to merge with existing options
   * @returns A new ClawMailClient instance
   *
   * @example
   * ```typescript
   * // Create client for a different agent
   * const agent2Client = client.withOptions({
   *   apiKey: 'agent2-api-key',
   *   agentId: 'agent2'
   * });
   *
   * // Create client with updated API key (after rotation)
   * const newKeyClient = client.withOptions({
   *   apiKey: newApiKey
   * });
   * ```
   */
  withOptions(options: Partial<ClawMailClientOptions>): ClawMailClient {
    return new ClawMailClient({
      ...this.options,
      ...options,
    });
  }

  /**
   * Creates a new client instance for a specific agent.
   *
   * Convenience method for switching between agents.
   *
   * @param agentId - The agent ID to use
   * @param apiKey - The agent's API key
   * @returns A new ClawMailClient instance
   *
   * @example
   * ```typescript
   * // Switch to a different agent
   * const supportClient = client.forAgent('support-agent', 'support-api-key');
   * const salesClient = client.forAgent('sales-agent', 'sales-api-key');
   *
   * // Use different clients for different purposes
   * await supportClient.send.email({ ... });
   * await salesClient.send.email({ ... });
   * ```
   */
  forAgent(agentId: string, apiKey: string): ClawMailClient {
    return this.withOptions({ agentId, apiKey });
  }
}
