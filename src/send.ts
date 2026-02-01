/**
 * @fileoverview Email sending module for the ClawMail client.
 *
 * This module provides methods for sending emails and viewing sent email history.
 * It uses Resend under the hood for reliable email delivery.
 *
 * Sending Features:
 * - Send to single or multiple recipients
 * - Plain text and/or HTML content
 * - Custom reply-to addresses
 * - Sent email logging for history
 *
 * Email Composition Tips:
 * - Always provide a clear, descriptive subject
 * - Include both text and HTML for best compatibility
 * - Keep HTML simple and mobile-friendly
 * - Use reply-to when sending from no-reply addresses
 *
 * @example
 * ```typescript
 * import { ClawMailClient } from '@clawmail/client';
 *
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.example.com',
 *   apiKey: 'your-api-key',
 *   agentId: 'notifications'
 * });
 *
 * // Send a simple text email
 * await client.send.email({
 *   to: 'user@example.com',
 *   subject: 'Hello from ClawMail!',
 *   text: 'This is a test email.'
 * });
 *
 * // Send an HTML email with multiple recipients
 * await client.send.email({
 *   to: ['user1@example.com', 'user2@example.com'],
 *   subject: 'Weekly Newsletter',
 *   html: '<h1>Newsletter</h1><p>Welcome to our weekly update!</p>',
 *   text: 'Newsletter\n\nWelcome to our weekly update!'
 * });
 * ```
 */

import type { SendEmailResponse, PaginatedResponse } from '@clawmail/core';
import type {
  ClawMailClientOptions,
  SendEmailOptions,
  ListSentEmailsOptions,
  SentEmail,
} from './types.js';
import { ClawMailValidationError } from './errors.js';

/**
 * Email sending API.
 *
 * This class provides methods for sending emails and viewing sent email history.
 * Emails are sent via Resend and logged for tracking purposes.
 *
 * All methods require authentication via API key.
 *
 * @example
 * ```typescript
 * // Send a simple email
 * const result = await client.send.email({
 *   to: 'recipient@example.com',
 *   subject: 'Hello',
 *   text: 'This is a test email.'
 * });
 * console.log('Sent with ID:', result.id);
 *
 * // View sent emails
 * const sent = await client.send.list();
 * for (const email of sent.data) {
 *   console.log(`Sent to ${email.to}: ${email.subject}`);
 * }
 * ```
 */
export class SendApi {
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
   * Creates a new SendApi instance.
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
   * Validates that an agent ID is available.
   *
   * @internal
   * @throws {ClawMailValidationError} If no agent ID is configured
   */
  private getAgentId(): string {
    if (!this.options.agentId) {
      throw new ClawMailValidationError(
        'Agent ID is required. Configure it in client options.',
        'agentId'
      );
    }
    return this.options.agentId;
  }

  /**
   * Validates an email address format.
   *
   * @internal
   * @param email - Email address to validate
   * @returns true if valid
   */
  private isValidEmail(email: string): boolean {
    // Basic email validation - checks for @ and domain
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /**
   * Sends an email from the current agent.
   *
   * The email will be sent from the agent's email address (e.g., agent-id@yourdomain.com).
   * The sent email is logged for tracking and can be viewed with `list()`.
   *
   * **Content Requirements:**
   * - At least one of `text` or `html` must be provided
   * - For best compatibility, provide both text and HTML versions
   * - HTML should be self-contained (inline styles recommended)
   *
   * **Recipient Options:**
   * - Single recipient: `to: 'user@example.com'`
   * - Multiple recipients: `to: ['user1@example.com', 'user2@example.com']`
   * - All recipients receive the same email (not BCC)
   *
   * **Reply-To:**
   * Use `replyTo` when you want replies to go to a different address.
   * Common use cases:
   * - No-reply sending addresses
   * - Support ticket routing
   * - Forwarding to a shared inbox
   *
   * @param options - Email sending options
   * @param options.to - Recipient email address(es)
   * @param options.subject - Email subject line
   * @param options.text - Plain text body (optional if html provided)
   * @param options.html - HTML body (optional if text provided)
   * @param options.replyTo - Reply-to address (optional)
   *
   * @returns Send result with email ID and timestamp
   *
   * @throws {ClawMailValidationError} If required fields missing, invalid email, or agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401) or send fails (500)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Simple text email
   * const result = await client.send.email({
   *   to: 'customer@example.com',
   *   subject: 'Order Confirmation',
   *   text: 'Your order #123 has been confirmed!'
   * });
   *
   * // HTML email
   * const result = await client.send.email({
   *   to: 'customer@example.com',
   *   subject: 'Order Confirmation',
   *   html: `
   *     <h1>Order Confirmed!</h1>
   *     <p>Your order <strong>#123</strong> has been confirmed.</p>
   *     <p>Thank you for your purchase!</p>
   *   `,
   *   text: 'Order Confirmed!\n\nYour order #123 has been confirmed.\nThank you for your purchase!'
   * });
   *
   * // Multiple recipients
   * await client.send.email({
   *   to: ['admin@example.com', 'manager@example.com'],
   *   subject: 'Daily Report',
   *   text: 'Here is the daily report...'
   * });
   *
   * // With reply-to
   * await client.send.email({
   *   to: 'user@example.com',
   *   subject: 'Support Ticket #456',
   *   text: 'A new support ticket has been created.',
   *   replyTo: 'support@example.com'
   * });
   *
   * // Send notification and log result
   * const result = await client.send.email({
   *   to: 'user@example.com',
   *   subject: 'New Message',
   *   text: 'You have a new message!'
   * });
   *
   * console.log('Email sent successfully!');
   * console.log('ID:', result.id);
   * console.log('Sent at:', new Date(result.sentAt));
   * ```
   */
  async email(options: SendEmailOptions): Promise<SendEmailResponse> {
    // Validate required fields
    if (!options.to) {
      throw new ClawMailValidationError('Recipient (to) is required', 'to');
    }

    if (!options.subject || typeof options.subject !== 'string') {
      throw new ClawMailValidationError('Subject is required', 'subject', options.subject);
    }

    if (!options.text && !options.html) {
      throw new ClawMailValidationError(
        'Email body is required. Provide either text or html (or both).',
        'body'
      );
    }

    // Validate recipient email addresses
    const recipients = Array.isArray(options.to) ? options.to : [options.to];

    if (recipients.length === 0) {
      throw new ClawMailValidationError('At least one recipient is required', 'to', options.to);
    }

    for (const email of recipients) {
      if (!this.isValidEmail(email)) {
        throw new ClawMailValidationError(
          `Invalid email address: ${email}`,
          'to',
          email
        );
      }
    }

    // Validate reply-to if provided
    if (options.replyTo && !this.isValidEmail(options.replyTo)) {
      throw new ClawMailValidationError(
        `Invalid reply-to email address: ${options.replyTo}`,
        'replyTo',
        options.replyTo
      );
    }

    const agentId = this.getAgentId();

    return this.request<SendEmailResponse>('POST', `/agents/${agentId}/send`, {
      body: {
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
        replyTo: options.replyTo,
      },
      requiresAuth: true,
    });
  }

  /**
   * Lists sent emails for the current agent.
   *
   * Returns a paginated list of sent emails, sorted by send date (newest first).
   * Use this to track email delivery and review sent communications.
   *
   * **Sent Email Records Include:**
   * - Recipient addresses
   * - Subject and body content
   * - Send timestamp
   * - Resend tracking ID (for delivery status)
   *
   * @param options - List options for pagination
   * @param options.limit - Maximum emails to return (default: 50, max: 100)
   * @param options.offset - Number of emails to skip for pagination (default: 0)
   *
   * @returns Paginated list of sent emails
   *
   * @throws {ClawMailValidationError} If agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // List recent sent emails
   * const sent = await client.send.list();
   *
   * for (const email of sent.data) {
   *   console.log(`To: ${email.to}`);
   *   console.log(`Subject: ${email.subject}`);
   *   console.log(`Sent: ${new Date(email.sentAt)}`);
   *   console.log('---');
   * }
   *
   * // Paginate through all sent emails
   * let offset = 0;
   * const pageSize = 50;
   *
   * while (true) {
   *   const page = await client.send.list({ limit: pageSize, offset });
   *
   *   for (const email of page.data) {
   *     console.log(email.subject);
   *   }
   *
   *   if (page.data.length < pageSize) break;
   *   offset += pageSize;
   * }
   *
   * // Count total sent emails
   * const result = await client.send.list({ limit: 1 });
   * console.log(`Total sent: ${result.total}`);
   * ```
   */
  async list(options: ListSentEmailsOptions = {}): Promise<PaginatedResponse<SentEmail>> {
    const agentId = this.getAgentId();

    // Build query string
    const params = new URLSearchParams();
    if (options.limit !== undefined) {
      params.set('limit', String(Math.min(options.limit, 100)));
    }
    if (options.offset !== undefined) {
      params.set('offset', String(options.offset));
    }

    const queryString = params.toString();
    const path = `/agents/${agentId}/sent${queryString ? `?${queryString}` : ''}`;

    return this.request<PaginatedResponse<SentEmail>>('GET', path, { requiresAuth: true });
  }

  /**
   * Sends a reply to an email.
   *
   * Convenience method for replying to a received email. Automatically
   * sets the recipient to the original sender and prefixes the subject
   * with "Re: " if not already present.
   *
   * @param originalEmail - The email to reply to (must have from.address and subject)
   * @param content - Reply content
   * @param content.text - Plain text reply (optional if html provided)
   * @param content.html - HTML reply (optional if text provided)
   *
   * @returns Send result with email ID and timestamp
   *
   * @throws {ClawMailValidationError} If original email or content is invalid
   * @throws {ClawMailApiError} If unauthorized (401) or send fails (500)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Fetch and reply to an email
   * const email = await client.emails.get('email-id');
   *
   * await client.send.reply(email, {
   *   text: 'Thank you for your message! We will get back to you shortly.'
   * });
   *
   * // Reply with HTML
   * await client.send.reply(email, {
   *   html: '<p>Thank you for your message!</p><p>We will get back to you shortly.</p>',
   *   text: 'Thank you for your message! We will get back to you shortly.'
   * });
   *
   * // Auto-reply to new emails
   * const inbox = await client.emails.list({ folder: 'inbox' });
   * for (const email of inbox.data) {
   *   if (!email.isRead) {
   *     await client.send.reply(email, {
   *       text: 'We received your email and will respond within 24 hours.'
   *     });
   *     await client.emails.markAsRead(email.id);
   *   }
   * }
   * ```
   */
  async reply(
    originalEmail: { from: { address: string }; subject?: string },
    content: { text?: string; html?: string }
  ): Promise<SendEmailResponse> {
    if (!originalEmail?.from?.address) {
      throw new ClawMailValidationError(
        'Original email must have from.address',
        'originalEmail',
        originalEmail
      );
    }

    if (!content.text && !content.html) {
      throw new ClawMailValidationError(
        'Reply content is required. Provide either text or html (or both).',
        'content'
      );
    }

    // Construct reply subject
    let subject = originalEmail.subject ?? 'Re: (no subject)';
    if (!subject.toLowerCase().startsWith('re:')) {
      subject = `Re: ${subject}`;
    }

    return this.email({
      to: originalEmail.from.address,
      subject,
      text: content.text,
      html: content.html,
    });
  }

  /**
   * Sends the same email to multiple recipients (bulk send).
   *
   * Sends individual emails to each recipient. Each recipient receives
   * their own copy and cannot see other recipients.
   *
   * **Note:** For large batches, consider rate limiting to avoid
   * overwhelming the email service. Resend has rate limits.
   *
   * @param recipients - Array of recipient email addresses
   * @param options - Email content (subject, text, html)
   *
   * @returns Array of send results (one per recipient)
   *
   * @throws {ClawMailValidationError} If recipients array is empty or content invalid
   * @throws {ClawMailApiError} If any send fails
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Send newsletter to subscribers
   * const subscribers = ['user1@example.com', 'user2@example.com', 'user3@example.com'];
   *
   * const results = await client.send.bulk(subscribers, {
   *   subject: 'Monthly Newsletter',
   *   html: '<h1>Newsletter</h1><p>This month\'s updates...</p>',
   *   text: 'Newsletter\n\nThis month\'s updates...'
   * });
   *
   * console.log(`Sent ${results.length} emails`);
   *
   * // Check results
   * for (let i = 0; i < results.length; i++) {
   *   console.log(`${subscribers[i]}: ${results[i].id}`);
   * }
   * ```
   */
  async bulk(
    recipients: string[],
    options: Omit<SendEmailOptions, 'to'>
  ): Promise<SendEmailResponse[]> {
    if (!recipients || recipients.length === 0) {
      throw new ClawMailValidationError(
        'At least one recipient is required',
        'recipients',
        recipients
      );
    }

    // Validate all emails first
    for (const email of recipients) {
      if (!this.isValidEmail(email)) {
        throw new ClawMailValidationError(
          `Invalid email address: ${email}`,
          'recipients',
          email
        );
      }
    }

    // Send to all recipients in parallel
    const results = await Promise.all(
      recipients.map((to) =>
        this.email({
          ...options,
          to,
        })
      )
    );

    return results;
  }

  /**
   * Gets the count of sent emails.
   *
   * Efficient way to check how many emails have been sent without
   * fetching the actual emails.
   *
   * @returns The number of sent emails
   *
   * @throws {ClawMailValidationError} If agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * const sentCount = await client.send.count();
   * console.log(`Total emails sent: ${sentCount}`);
   * ```
   */
  async count(): Promise<number> {
    const result = await this.list({ limit: 1 });
    return result.total;
  }
}
