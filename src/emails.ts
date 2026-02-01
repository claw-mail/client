/**
 * @fileoverview Email management module for the ClawMail client.
 *
 * This module provides methods for managing received emails (inbox operations).
 * It handles listing, retrieving, updating, and deleting emails.
 *
 * Email Lifecycle:
 * 1. Emails arrive in the 'inbox' folder
 * 2. Read and process emails as needed
 * 3. Mark as read, move to 'archive', or delete
 * 4. Deleted emails go to 'trash' (soft delete)
 * 5. Permanently delete from trash when ready
 *
 * Folder System:
 * - 'inbox': Default folder for new emails
 * - 'archive': For emails you want to keep but hide from inbox
 * - 'trash': For soft-deleted emails
 * - Custom folders: You can use any folder name
 *
 * @example
 * ```typescript
 * import { ClawMailClient } from '@clawmail/client';
 *
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.example.com',
 *   apiKey: 'your-api-key',
 *   agentId: 'your-agent-id'
 * });
 *
 * // List unread emails in inbox
 * const emails = await client.emails.list({ folder: 'inbox' });
 *
 * // Process each email
 * for (const email of emails.data) {
 *   console.log(`From: ${email.from.address}`);
 *   console.log(`Subject: ${email.subject}`);
 *
 *   // Mark as read
 *   await client.emails.update(email.id, { isRead: true });
 *
 *   // Archive after processing
 *   await client.emails.update(email.id, { folder: 'archive' });
 * }
 * ```
 */

import type { Email, PaginatedResponse } from '@clawmail/core';
import type {
  ClawMailClientOptions,
  ListEmailsOptions,
  UpdateEmailOptions,
  DeleteEmailOptions,
  DeleteEmailResponse,
} from './types.js';
import { ClawMailValidationError } from './errors.js';

/**
 * Email management API.
 *
 * This class provides methods for managing received emails, including
 * listing, retrieving, updating, and deleting emails.
 *
 * All methods require authentication via API key.
 *
 * @example
 * ```typescript
 * // List emails with filtering
 * const inboxEmails = await client.emails.list({ folder: 'inbox', limit: 20 });
 * const archivedEmails = await client.emails.list({ folder: 'archive' });
 *
 * // Get a single email with full content
 * const email = await client.emails.get('email-id');
 *
 * // Update email status
 * await client.emails.update('email-id', { isRead: true });
 * await client.emails.update('email-id', { folder: 'archive' });
 *
 * // Delete emails
 * await client.emails.delete('email-id'); // Moves to trash
 * await client.emails.delete('email-id', { permanent: true }); // Permanent delete
 * ```
 */
export class EmailsApi {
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
   * Creates a new EmailsApi instance.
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
   * Lists emails for the current agent.
   *
   * Returns a paginated list of emails, sorted by received date (newest first).
   * Use the `folder` option to filter by folder, and `limit`/`offset` for pagination.
   *
   * **Pagination:**
   * The response includes `total` count for calculating pages.
   * Use `offset` to navigate: page 2 with limit 50 = offset 50.
   *
   * **Performance Tip:**
   * For large inboxes, use smaller page sizes (20-50) for faster responses.
   *
   * @param options - List options for filtering and pagination
   * @param options.folder - Filter by folder name ('inbox', 'archive', 'trash', or custom)
   * @param options.limit - Maximum emails to return (default: 50, max: 100)
   * @param options.offset - Number of emails to skip for pagination (default: 0)
   *
   * @returns Paginated list of emails
   *
   * @throws {ClawMailValidationError} If no agent ID is configured
   * @throws {ClawMailApiError} If unauthorized (401)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // List inbox emails (default)
   * const result = await client.emails.list();
   * console.log(`Found ${result.total} emails`);
   *
   * // List inbox with custom limit
   * const inbox = await client.emails.list({
   *   folder: 'inbox',
   *   limit: 20
   * });
   *
   * // Paginate through all emails
   * let offset = 0;
   * const pageSize = 50;
   *
   * while (true) {
   *   const page = await client.emails.list({
   *     limit: pageSize,
   *     offset: offset
   *   });
   *
   *   for (const email of page.data) {
   *     console.log(email.subject);
   *   }
   *
   *   if (page.data.length < pageSize) break;
   *   offset += pageSize;
   * }
   *
   * // List archived emails
   * const archived = await client.emails.list({ folder: 'archive' });
   *
   * // List trash
   * const trash = await client.emails.list({ folder: 'trash' });
   * ```
   */
  async list(options: ListEmailsOptions = {}): Promise<PaginatedResponse<Email>> {
    const agentId = this.getAgentId();

    // Build query string
    const params = new URLSearchParams();
    if (options.folder) {
      params.set('folder', options.folder);
    }
    if (options.limit !== undefined) {
      params.set('limit', String(Math.min(options.limit, 100)));
    }
    if (options.offset !== undefined) {
      params.set('offset', String(options.offset));
    }

    const queryString = params.toString();
    const path = `/agents/${agentId}/emails${queryString ? `?${queryString}` : ''}`;

    return this.request<PaginatedResponse<Email>>('GET', path, { requiresAuth: true });
  }

  /**
   * Gets a single email by ID.
   *
   * Returns the full email content including headers, body (text and/or HTML),
   * and metadata. Use this to read the complete email after seeing it in a list.
   *
   * **Email Content:**
   * - `bodyText`: Plain text version of the email
   * - `bodyHtml`: HTML version (if available)
   * - Some emails only have text, some only HTML, some have both
   *
   * @param emailId - The unique identifier of the email
   *
   * @returns The complete email object
   *
   * @throws {ClawMailValidationError} If emailId is missing or agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401) or email not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Get email by ID
   * const email = await client.emails.get('ml15abc123');
   *
   * // Display email details
   * console.log('From:', email.from.name || email.from.address);
   * console.log('Subject:', email.subject);
   * console.log('Received:', new Date(email.receivedAt));
   * console.log('Read:', email.isRead);
   *
   * // Display body content
   * if (email.bodyText) {
   *   console.log('Text body:', email.bodyText);
   * }
   * if (email.bodyHtml) {
   *   console.log('HTML body:', email.bodyHtml);
   * }
   *
   * // Check sender
   * if (email.from.address.endsWith('@important.com')) {
   *   await client.emails.update(email.id, { folder: 'important' });
   * }
   * ```
   */
  async get(emailId: string): Promise<Email> {
    if (!emailId || typeof emailId !== 'string') {
      throw new ClawMailValidationError('Email ID is required', 'emailId', emailId);
    }

    const agentId = this.getAgentId();
    return this.request<Email>('GET', `/agents/${agentId}/emails/${emailId}`, { requiresAuth: true });
  }

  /**
   * Updates an email's properties.
   *
   * Use this to:
   * - Mark emails as read/unread
   * - Move emails between folders
   * - Organize your inbox
   *
   * You can update multiple properties in one call.
   *
   * **Common Workflows:**
   * - Mark as read after processing: `{ isRead: true }`
   * - Archive processed emails: `{ folder: 'archive', isRead: true }`
   * - Mark important: `{ folder: 'important' }`
   * - Mark for follow-up: `{ folder: 'follow-up' }`
   *
   * @param emailId - The unique identifier of the email
   * @param options - Properties to update
   * @param options.folder - Move to this folder
   * @param options.isRead - Mark as read (true) or unread (false)
   *
   * @returns The updated email object
   *
   * @throws {ClawMailValidationError} If emailId is missing, options are empty, or agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401) or email not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Mark email as read
   * await client.emails.update('email-id', { isRead: true });
   *
   * // Mark email as unread
   * await client.emails.update('email-id', { isRead: false });
   *
   * // Move to archive
   * await client.emails.update('email-id', { folder: 'archive' });
   *
   * // Move to custom folder and mark read
   * await client.emails.update('email-id', {
   *   folder: 'processed',
   *   isRead: true
   * });
   *
   * // Workflow: Process and archive emails
   * const emails = await client.emails.list({ folder: 'inbox' });
   * for (const email of emails.data) {
   *   // Process the email...
   *   await processEmail(email);
   *
   *   // Archive after processing
   *   await client.emails.update(email.id, {
   *     folder: 'archive',
   *     isRead: true
   *   });
   * }
   * ```
   */
  async update(emailId: string, options: UpdateEmailOptions): Promise<Email> {
    if (!emailId || typeof emailId !== 'string') {
      throw new ClawMailValidationError('Email ID is required', 'emailId', emailId);
    }

    // Check that at least one field is being updated
    if (options.folder === undefined && options.isRead === undefined) {
      throw new ClawMailValidationError(
        'At least one field (folder or isRead) must be provided',
        'options',
        options
      );
    }

    const agentId = this.getAgentId();
    return this.request<Email>('PATCH', `/agents/${agentId}/emails/${emailId}`, {
      body: options,
      requiresAuth: true,
    });
  }

  /**
   * Deletes an email.
   *
   * By default, this performs a "soft delete" - moving the email to the
   * 'trash' folder. The email can still be recovered.
   *
   * Use `permanent: true` to permanently delete the email. This action
   * cannot be undone.
   *
   * **Deletion Behavior:**
   * - From inbox/archive → Moves to 'trash'
   * - From trash → Permanently deletes
   * - With `permanent: true` → Always permanently deletes
   *
   * **Trash Management:**
   * Emails in trash are not automatically deleted. You can:
   * - Recover by moving back: `update(id, { folder: 'inbox' })`
   * - Permanently delete: `delete(id, { permanent: true })`
   * - Or delete again from trash (auto-permanent)
   *
   * @param emailId - The unique identifier of the email
   * @param options - Delete options
   * @param options.permanent - If true, permanently delete (cannot be undone)
   *
   * @returns Confirmation of the delete operation
   *
   * @throws {ClawMailValidationError} If emailId is missing or agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401) or email not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Soft delete (moves to trash)
   * await client.emails.delete('email-id');
   * // Response: { success: true, message: 'Email moved to trash' }
   *
   * // Permanent delete
   * await client.emails.delete('email-id', { permanent: true });
   * // Response: { success: true, message: 'Email permanently deleted' }
   *
   * // Recover from trash
   * await client.emails.update('email-id', { folder: 'inbox' });
   *
   * // Empty trash (delete all trash emails permanently)
   * const trash = await client.emails.list({ folder: 'trash' });
   * for (const email of trash.data) {
   *   await client.emails.delete(email.id, { permanent: true });
   * }
   *
   * // Delete old emails (older than 30 days)
   * const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
   * const oldEmails = await client.emails.list({ folder: 'archive' });
   * for (const email of oldEmails.data) {
   *   if (email.receivedAt < thirtyDaysAgo) {
   *     await client.emails.delete(email.id);
   *   }
   * }
   * ```
   */
  async delete(emailId: string, options: DeleteEmailOptions = {}): Promise<DeleteEmailResponse> {
    if (!emailId || typeof emailId !== 'string') {
      throw new ClawMailValidationError('Email ID is required', 'emailId', emailId);
    }

    const agentId = this.getAgentId();
    const queryString = options.permanent ? '?permanent=true' : '';

    return this.request<DeleteEmailResponse>(
      'DELETE',
      `/agents/${agentId}/emails/${emailId}${queryString}`,
      { requiresAuth: true }
    );
  }

  /**
   * Marks an email as read.
   *
   * Convenience method equivalent to `update(emailId, { isRead: true })`.
   *
   * @param emailId - The unique identifier of the email
   *
   * @returns The updated email object
   *
   * @throws {ClawMailValidationError} If emailId is missing or agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401) or email not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * await client.emails.markAsRead('email-id');
   * ```
   */
  async markAsRead(emailId: string): Promise<Email> {
    return this.update(emailId, { isRead: true });
  }

  /**
   * Marks an email as unread.
   *
   * Convenience method equivalent to `update(emailId, { isRead: false })`.
   *
   * @param emailId - The unique identifier of the email
   *
   * @returns The updated email object
   *
   * @throws {ClawMailValidationError} If emailId is missing or agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401) or email not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * await client.emails.markAsUnread('email-id');
   * ```
   */
  async markAsUnread(emailId: string): Promise<Email> {
    return this.update(emailId, { isRead: false });
  }

  /**
   * Moves an email to a specific folder.
   *
   * Convenience method equivalent to `update(emailId, { folder })`.
   *
   * @param emailId - The unique identifier of the email
   * @param folder - The destination folder name
   *
   * @returns The updated email object
   *
   * @throws {ClawMailValidationError} If emailId or folder is missing, or agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401) or email not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Move to archive
   * await client.emails.move('email-id', 'archive');
   *
   * // Move to custom folder
   * await client.emails.move('email-id', 'important');
   *
   * // Recover from trash
   * await client.emails.move('email-id', 'inbox');
   * ```
   */
  async move(emailId: string, folder: string): Promise<Email> {
    if (!folder || typeof folder !== 'string') {
      throw new ClawMailValidationError('Folder name is required', 'folder', folder);
    }
    return this.update(emailId, { folder });
  }

  /**
   * Archives an email.
   *
   * Convenience method equivalent to `update(emailId, { folder: 'archive' })`.
   * Also marks the email as read.
   *
   * @param emailId - The unique identifier of the email
   *
   * @returns The updated email object
   *
   * @throws {ClawMailValidationError} If emailId is missing or agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401) or email not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Archive after processing
   * const email = await client.emails.get('email-id');
   * await processEmail(email);
   * await client.emails.archive(email.id);
   * ```
   */
  async archive(emailId: string): Promise<Email> {
    return this.update(emailId, { folder: 'archive', isRead: true });
  }

  /**
   * Gets the count of emails in a folder.
   *
   * Efficient way to check how many emails are in a folder without
   * fetching the actual emails.
   *
   * @param folder - The folder to count (default: all folders)
   *
   * @returns The number of emails
   *
   * @throws {ClawMailValidationError} If agent ID not configured
   * @throws {ClawMailApiError} If unauthorized (401)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Count inbox emails
   * const inboxCount = await client.emails.count('inbox');
   * console.log(`You have ${inboxCount} emails in your inbox`);
   *
   * // Count unread (all folders)
   * const allCount = await client.emails.count();
   * ```
   */
  async count(folder?: string): Promise<number> {
    const result = await this.list({ folder, limit: 1 });
    return result.total;
  }
}
