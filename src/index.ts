/**
 * @fileoverview ClawMail Client Library
 *
 * Official TypeScript client for the ClawMail AI Agent Email System.
 * Provides a type-safe, fully-documented API for interacting with ClawMail.
 *
 * @packageDocumentation
 *
 * ## Installation
 *
 * ```bash
 * npm install @clawmail/client
 * ```
 *
 * ## Quick Start
 *
 * ```typescript
 * import { ClawMailClient } from '@clawmail/client';
 *
 * // Create a client
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.clawmail.to',
 *   apiKey: 'your-api-key',
 *   agentId: 'your-agent-id'
 * });
 *
 * // Send an email
 * await client.send.email({
 *   to: 'recipient@example.com',
 *   subject: 'Hello from ClawMail!',
 *   text: 'This is a test email.'
 * });
 *
 * // Read inbox
 * const inbox = await client.emails.list({ folder: 'inbox' });
 * for (const email of inbox.data) {
 *   console.log(email.subject);
 * }
 * ```
 *
 * ## Features
 *
 * - **Type-Safe:** Full TypeScript support with comprehensive types
 * - **Documented:** Extensive JSDoc comments for IDE support
 * - **Error Handling:** Custom error classes for easy error handling
 * - **Flexible:** Custom fetch, timeout, and header configuration
 *
 * ## API Overview
 *
 * ### Agent Management (`client.agents`)
 *
 * | Method | Description |
 * |--------|-------------|
 * | `create(options)` | Create a new agent |
 * | `get(agentId?)` | Get agent details |
 * | `delete(agentId?)` | Delete an agent |
 * | `rotateKey(agentId?)` | Generate new API key |
 *
 * ### Email Operations (`client.emails`)
 *
 * | Method | Description |
 * |--------|-------------|
 * | `list(options?)` | List emails with filtering |
 * | `get(emailId)` | Get single email |
 * | `update(emailId, options)` | Update email properties |
 * | `delete(emailId, options?)` | Delete/trash email |
 * | `markAsRead(emailId)` | Mark as read |
 * | `markAsUnread(emailId)` | Mark as unread |
 * | `move(emailId, folder)` | Move to folder |
 * | `archive(emailId)` | Archive email |
 * | `count(folder?)` | Count emails |
 *
 * ### Sending Emails (`client.send`)
 *
 * | Method | Description |
 * |--------|-------------|
 * | `email(options)` | Send an email |
 * | `list(options?)` | List sent emails |
 * | `reply(email, content)` | Reply to an email |
 * | `bulk(recipients, options)` | Send to multiple recipients |
 * | `count()` | Count sent emails |
 *
 * ## Error Handling
 *
 * ```typescript
 * import {
 *   ClawMailClient,
 *   ClawMailApiError,
 *   ClawMailNetworkError,
 *   ClawMailValidationError
 * } from '@clawmail/client';
 *
 * try {
 *   await client.emails.get('some-id');
 * } catch (error) {
 *   if (error instanceof ClawMailApiError) {
 *     // API returned an error (401, 404, 500, etc.)
 *     console.error(`API Error ${error.statusCode}: ${error.message}`);
 *   } else if (error instanceof ClawMailNetworkError) {
 *     // Network issue (timeout, connection failed)
 *     console.error('Network error:', error.message);
 *   } else if (error instanceof ClawMailValidationError) {
 *     // Invalid input
 *     console.error(`Invalid ${error.field}: ${error.message}`);
 *   }
 * }
 * ```
 *
 * ## Advanced Usage
 *
 * ### Multiple Agents
 *
 * ```typescript
 * // Create clients for different agents
 * const supportClient = client.forAgent('support', 'support-api-key');
 * const salesClient = client.forAgent('sales', 'sales-api-key');
 * ```
 *
 * ### Custom Configuration
 *
 * ```typescript
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.example.com',
 *   apiKey: 'key',
 *   agentId: 'agent',
 *   timeout: 60000, // 60 second timeout
 *   headers: {
 *     'X-Custom-Header': 'value'
 *   },
 *   fetch: customFetchFunction // For testing or middleware
 * });
 * ```
 *
 * @module @clawmail/client
 */

// =============================================================================
// Main Client
// =============================================================================

/**
 * The main ClawMail client class.
 *
 * Use this to interact with the ClawMail API. Create an instance with your
 * configuration and access the sub-APIs via `client.agents`, `client.emails`,
 * and `client.send`.
 *
 * @see {@link ClawMailClientOptions} for configuration options
 */
export { ClawMailClient } from './client.js';

// =============================================================================
// Error Classes
// =============================================================================

/**
 * Base error class for all ClawMail errors.
 * All ClawMail errors extend this class.
 */
export { ClawMailError } from './errors.js';

/**
 * Error thrown when the API returns an error response.
 * Contains statusCode, errorCode, and responseBody for debugging.
 */
export { ClawMailApiError } from './errors.js';

/**
 * Error thrown when a network or connection issue occurs.
 * Contains the original error as `cause`.
 */
export { ClawMailNetworkError } from './errors.js';

/**
 * Error thrown when input validation fails.
 * Contains the field name and invalid value.
 */
export { ClawMailValidationError } from './errors.js';

/**
 * Error thrown when a rate limit or quota is exceeded.
 * Contains limit details and reset time.
 */
export { ClawMailRateLimitError } from './errors.js';

// =============================================================================
// Sub-API Classes (for advanced type usage)
// =============================================================================

/**
 * Agent management API class.
 * Access via `client.agents`.
 */
export { AgentsApi } from './agents.js';

/**
 * Email management API class.
 * Access via `client.emails`.
 */
export { EmailsApi } from './emails.js';

/**
 * Email sending API class.
 * Access via `client.send`.
 */
export { SendApi } from './send.js';

/**
 * Verification API class.
 * Access via `client.verify`.
 */
export { VerifyApi } from './verify.js';

// =============================================================================
// Types
// =============================================================================

// Client configuration
export type {
  /**
   * Configuration options for the ClawMail client.
   */
  ClawMailClientOptions,

  /**
   * Options for creating a new agent.
   */
  CreateAgentOptions,

  /**
   * Options for listing emails.
   */
  ListEmailsOptions,

  /**
   * Options for listing sent emails.
   */
  ListSentEmailsOptions,

  /**
   * Options for sending an email.
   */
  SendEmailOptions,

  /**
   * Options for updating an email.
   */
  UpdateEmailOptions,

  /**
   * Options for deleting an email.
   */
  DeleteEmailOptions,

  /**
   * A sent email record.
   */
  SentEmail,

  /**
   * Response from rotating an API key.
   */
  RotateKeyResponse,

  /**
   * Response from deleting an email.
   */
  DeleteEmailResponse,

  /**
   * Response from deleting an agent.
   */
  DeleteAgentResponse,
} from './types.js';

// Re-exported constants
export {
  /**
   * Storage limit per agent in bytes (50MB)
   */
  STORAGE_LIMIT_BYTES,

  /**
   * Maximum emails an agent can send per day
   */
  DAILY_SEND_LIMIT,

  /**
   * Human-readable storage limit
   */
  STORAGE_LIMIT_DISPLAY,

  /**
   * Error codes for rate limit errors
   */
  ERROR_CODES,
} from '@clawmail/core';

// Re-exported core types
export type {
  /**
   * Agent entity representing a virtual mailbox.
   */
  Agent,

  /**
   * Response from creating a new agent (includes API key).
   */
  CreateAgentResponse,

  /**
   * Request body for creating an agent.
   */
  CreateAgentRequest,

  /**
   * Email entity representing a received email.
   */
  Email,

  /**
   * Request body for sending an email.
   */
  SendEmailRequest,

  /**
   * Response from sending an email.
   */
  SendEmailResponse,

  /**
   * Request body for updating an email.
   */
  UpdateEmailRequest,

  /**
   * Generic paginated response wrapper.
   */
  PaginatedResponse,

  /**
   * API error response format.
   */
  ApiError,

  /**
   * Rate limit error response with additional limit info.
   */
  RateLimitError,

  /**
   * Error code type for rate limit errors.
   */
  ErrorCode,
} from './types.js';

// Re-exported verification types
export type {
  /**
   * Response from starting verification.
   */
  VerificationStartResponse,

  /**
   * Request body for completing verification.
   */
  VerificationCompleteRequest,

  /**
   * Response from completing verification.
   */
  VerificationCompleteResponse,

  /**
   * Response from checking verification status.
   */
  VerificationStatusResponse,
} from '@clawmail/core';
