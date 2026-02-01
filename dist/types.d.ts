/**
 * @fileoverview Type definitions for the ClawMail client library.
 *
 * This module exports all types needed to interact with the ClawMail API,
 * including configuration options, request/response types, and re-exports
 * from the core package.
 *
 * Type Categories:
 * - Client Configuration: Options for initializing the client
 * - Agent Types: Types related to agent management
 * - Email Types: Types for email operations
 * - Send Types: Types for sending emails
 * - Response Types: Paginated response wrappers
 *
 * @example
 * ```typescript
 * import type {
 *   ClawMailClientOptions,
 *   Agent,
 *   Email,
 *   SendEmailOptions,
 *   PaginatedResponse
 * } from '@clawmail/client';
 * ```
 */
export type { Agent, CreateAgentResponse, CreateAgentRequest, Email, SendEmailRequest, SendEmailResponse, UpdateEmailRequest, PaginatedResponse, ApiError, RateLimitError, ErrorCode, VerificationStartResponse, VerificationCompleteRequest, VerificationCompleteResponse, VerificationStatusResponse, } from '@clawmail/core';
/**
 * Configuration options for initializing the ClawMail client.
 *
 * At minimum, you need to provide the `baseUrl` where your ClawMail API is hosted.
 * If you're making authenticated requests (most operations), you also need
 * to provide `apiKey` and `agentId`.
 *
 * @example
 * ```typescript
 * // Minimal configuration (for creating agents only)
 * const options: ClawMailClientOptions = {
 *   baseUrl: 'https://api.clawmail.to'
 * };
 *
 * // Full configuration (for all operations)
 * const options: ClawMailClientOptions = {
 *   baseUrl: 'https://api.clawmail.to',
 *   apiKey: 'your-api-key',
 *   agentId: 'your-agent-id',
 *   timeout: 30000
 * };
 * ```
 */
export interface ClawMailClientOptions {
    /**
     * The base URL of the ClawMail API.
     *
     * This should be the full URL to your deployed ClawMail API worker,
     * without a trailing slash.
     *
     * @example 'https://api.clawmail.to'
     * @example 'https://api.mail.mycompany.com'
     */
    baseUrl: string;
    /**
     * The API key for authenticating requests.
     *
     * This is the key returned when creating an agent. It's required for
     * all operations except creating a new agent.
     *
     * **Security Note:** Never commit API keys to source control.
     * Use environment variables or secure secret management.
     *
     * @example 'mltk_abc123def456...'
     */
    apiKey?: string;
    /**
     * The agent ID to use for authenticated requests.
     *
     * Most API operations are scoped to a specific agent. This ID is used
     * to construct the URL paths for API requests.
     *
     * @example 'my-support-agent'
     * @example 'sales-bot-1'
     */
    agentId?: string;
    /**
     * Request timeout in milliseconds.
     *
     * If a request takes longer than this, it will be aborted and a
     * ClawMailNetworkError will be thrown.
     *
     * @default 30000 (30 seconds)
     */
    timeout?: number;
    /**
     * Custom headers to include in all requests.
     *
     * Useful for adding tracking headers, custom authentication, or
     * other metadata to all API requests.
     *
     * @example { 'X-Request-ID': 'unique-id', 'X-Custom-Header': 'value' }
     */
    headers?: Record<string, string>;
    /**
     * Custom fetch implementation.
     *
     * By default, the client uses the global `fetch` function. You can
     * provide a custom implementation for testing, logging, or to add
     * custom behavior like automatic retries.
     *
     * @example
     * ```typescript
     * const options: ClawMailClientOptions = {
     *   baseUrl: 'https://api.example.com',
     *   fetch: async (url, init) => {
     *     console.log('Fetching:', url);
     *     return globalThis.fetch(url, init);
     *   }
     * };
     * ```
     */
    fetch?: typeof fetch;
}
/**
 * Options for creating a new agent.
 *
 * When creating an agent, you must provide a unique ID and a display name.
 * The ID is used to construct the agent's email address.
 *
 * @example
 * ```typescript
 * const options: CreateAgentOptions = {
 *   id: 'support-bot',
 *   name: 'Customer Support Bot',
 *   metadata: {
 *     department: 'support',
 *     tier: 'premium'
 *   }
 * };
 * // This creates agent with email: support-bot@yourdomain.com
 * ```
 */
export interface CreateAgentOptions {
    /**
     * Unique identifier for the agent.
     *
     * This ID becomes the local part of the agent's email address.
     * Must be alphanumeric with dashes and underscores allowed.
     *
     * Constraints:
     * - Must be unique across all agents
     * - Alphanumeric characters, dashes (-), and underscores (_) only
     * - Case-sensitive
     *
     * @example 'my-agent'
     * @example 'support_bot_v2'
     * @example 'Agent123'
     */
    id: string;
    /**
     * Human-readable display name for the agent.
     *
     * This name is used for identification purposes and may be displayed
     * in email clients as the sender name.
     *
     * @example 'Customer Support Bot'
     * @example 'Order Notifications'
     */
    name: string;
    /**
     * Optional metadata to associate with the agent.
     *
     * Store any custom data you need, such as department, owner,
     * configuration settings, or integration IDs.
     *
     * @example { department: 'sales', owner: 'john@example.com' }
     * @example { webhookUrl: 'https://example.com/webhook', priority: 'high' }
     */
    metadata?: Record<string, unknown>;
}
/**
 * Options for listing emails.
 *
 * Use these options to filter and paginate the email list.
 *
 * @example
 * ```typescript
 * // Get unread emails in inbox
 * const options: ListEmailsOptions = {
 *   folder: 'inbox',
 *   limit: 20
 * };
 *
 * // Get archived emails with pagination
 * const options: ListEmailsOptions = {
 *   folder: 'archive',
 *   limit: 50,
 *   offset: 100
 * };
 * ```
 */
export interface ListEmailsOptions {
    /**
     * Filter emails by folder.
     *
     * Common folders:
     * - 'inbox': New incoming emails (default)
     * - 'archive': Archived emails
     * - 'trash': Deleted emails
     *
     * Custom folder names are also supported.
     *
     * @example 'inbox'
     * @example 'archive'
     * @example 'important'
     */
    folder?: string;
    /**
     * Maximum number of emails to return.
     *
     * Use this for pagination. The API enforces a maximum of 100.
     *
     * @default 50
     * @minimum 1
     * @maximum 100
     */
    limit?: number;
    /**
     * Number of emails to skip.
     *
     * Use this with `limit` for pagination.
     * offset=0 returns the first page, offset=50 returns the second page (with limit=50), etc.
     *
     * @default 0
     * @minimum 0
     */
    offset?: number;
}
/**
 * Options for listing sent emails.
 *
 * Use these options to paginate through sent emails.
 *
 * @example
 * ```typescript
 * const options: ListSentEmailsOptions = {
 *   limit: 25,
 *   offset: 0
 * };
 * ```
 */
export interface ListSentEmailsOptions {
    /**
     * Maximum number of sent emails to return.
     *
     * @default 50
     * @minimum 1
     * @maximum 100
     */
    limit?: number;
    /**
     * Number of sent emails to skip.
     *
     * @default 0
     * @minimum 0
     */
    offset?: number;
}
/**
 * Options for sending an email.
 *
 * At minimum, you must provide recipient(s), subject, and either
 * text or HTML body content.
 *
 * @example
 * ```typescript
 * // Simple text email
 * const options: SendEmailOptions = {
 *   to: 'recipient@example.com',
 *   subject: 'Hello!',
 *   text: 'This is a plain text email.'
 * };
 *
 * // HTML email to multiple recipients
 * const options: SendEmailOptions = {
 *   to: ['user1@example.com', 'user2@example.com'],
 *   subject: 'Newsletter',
 *   html: '<h1>Welcome!</h1><p>Thanks for subscribing.</p>',
 *   replyTo: 'newsletter@example.com'
 * };
 *
 * // Email with both text and HTML (multipart)
 * const options: SendEmailOptions = {
 *   to: 'customer@example.com',
 *   subject: 'Order Confirmation',
 *   text: 'Your order #123 has been confirmed.',
 *   html: '<h1>Order Confirmed</h1><p>Your order #123 has been confirmed.</p>'
 * };
 * ```
 */
export interface SendEmailOptions {
    /**
     * Recipient email address(es).
     *
     * Can be a single email address or an array of addresses.
     * All recipients will receive the same email.
     *
     * @example 'user@example.com'
     * @example ['user1@example.com', 'user2@example.com']
     */
    to: string | string[];
    /**
     * Email subject line.
     *
     * Keep subjects concise and descriptive. Some email clients
     * truncate subjects longer than ~60 characters.
     *
     * @example 'Your order has shipped!'
     * @example 'Weekly Report - January 2024'
     */
    subject: string;
    /**
     * Plain text body content.
     *
     * At least one of `text` or `html` must be provided.
     * If both are provided, the email will be sent as multipart,
     * with the text version as a fallback for clients that don't support HTML.
     *
     * @example 'Hello! This is your order confirmation.'
     */
    text?: string;
    /**
     * HTML body content.
     *
     * At least one of `text` or `html` must be provided.
     * Use HTML for rich formatting, images, and styled content.
     *
     * **Best Practice:** Always provide a `text` version as well
     * for accessibility and email clients that don't render HTML.
     *
     * @example '<html><body><h1>Hello!</h1><p>Your order is confirmed.</p></body></html>'
     */
    html?: string;
    /**
     * Reply-to email address.
     *
     * When recipients reply to this email, their response will be
     * sent to this address instead of the agent's address.
     *
     * Useful when you want replies to go to a different address
     * than the sending agent.
     *
     * @example 'support@example.com'
     * @example 'no-reply@example.com'
     */
    replyTo?: string;
}
/**
 * Options for updating an email.
 *
 * Use this to move emails between folders or mark them as read/unread.
 *
 * @example
 * ```typescript
 * // Mark email as read
 * const options: UpdateEmailOptions = {
 *   isRead: true
 * };
 *
 * // Move email to archive
 * const options: UpdateEmailOptions = {
 *   folder: 'archive'
 * };
 *
 * // Move to archive and mark as read
 * const options: UpdateEmailOptions = {
 *   folder: 'archive',
 *   isRead: true
 * };
 * ```
 */
export interface UpdateEmailOptions {
    /**
     * Move the email to a different folder.
     *
     * Common folders: 'inbox', 'archive', 'trash'
     * Custom folder names are also supported.
     *
     * @example 'archive'
     * @example 'important'
     */
    folder?: string;
    /**
     * Mark the email as read or unread.
     *
     * - true: Mark as read
     * - false: Mark as unread
     *
     * @example true
     */
    isRead?: boolean;
}
/**
 * Options for deleting an email.
 *
 * By default, deleting moves the email to trash. Use `permanent: true`
 * to permanently delete the email.
 *
 * @example
 * ```typescript
 * // Move to trash (default)
 * await client.emails.delete('email-id');
 *
 * // Permanently delete
 * await client.emails.delete('email-id', { permanent: true });
 * ```
 */
export interface DeleteEmailOptions {
    /**
     * Permanently delete the email.
     *
     * If true, the email is permanently deleted and cannot be recovered.
     * If false or omitted, the email is moved to the 'trash' folder.
     *
     * **Warning:** Permanent deletion cannot be undone!
     *
     * @default false
     */
    permanent?: boolean;
}
/**
 * A sent email record.
 *
 * This represents an email that was sent by an agent, as stored in
 * the sent emails log.
 */
export interface SentEmail {
    /**
     * Unique identifier for this sent email record.
     */
    id: string;
    /**
     * The agent ID that sent this email.
     */
    agentId: string;
    /**
     * Recipient email address(es).
     *
     * Multiple addresses are stored as a comma-separated string.
     */
    to: string;
    /**
     * The email subject.
     */
    subject: string | null;
    /**
     * Plain text body content, if provided.
     */
    bodyText: string | null;
    /**
     * HTML body content, if provided.
     */
    bodyHtml: string | null;
    /**
     * Timestamp when the email was sent (Unix milliseconds).
     */
    sentAt: number;
    /**
     * Resend API message ID, for tracking delivery status.
     */
    resendId: string | null;
}
/**
 * Response from rotating an agent's API key.
 */
export interface RotateKeyResponse {
    /**
     * The new API key.
     *
     * **Important:** Store this securely! It cannot be retrieved again.
     */
    apiKey: string;
    /**
     * Confirmation message.
     */
    message: string;
}
/**
 * Response from deleting an email.
 */
export interface DeleteEmailResponse {
    /**
     * Whether the operation succeeded.
     */
    success: boolean;
    /**
     * Description of what happened.
     *
     * @example 'Email moved to trash'
     * @example 'Email permanently deleted'
     */
    message: string;
}
/**
 * Response from deleting an agent.
 */
export interface DeleteAgentResponse {
    /**
     * Whether the operation succeeded.
     */
    success: boolean;
    /**
     * Description of what happened.
     */
    message: string;
}
//# sourceMappingURL=types.d.ts.map