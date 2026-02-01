/**
 * @fileoverview Agent management module for the ClawMail client.
 *
 * This module provides methods for managing agents (virtual mailboxes) in ClawMail.
 * Agents are the core entities that can send and receive emails.
 *
 * Agent Lifecycle:
 * 1. Create an agent with a unique ID → Returns API key (store securely!)
 * 2. Use the API key for all subsequent operations
 * 3. Optionally rotate the API key periodically for security
 * 4. Delete the agent when no longer needed
 *
 * @example
 * ```typescript
 * import { ClawMailClient } from '@clawmail/client';
 *
 * const client = new ClawMailClient({
 *   baseUrl: 'https://api.example.com'
 * });
 *
 * // Create a new agent
 * const result = await client.agents.create({
 *   id: 'my-agent',
 *   name: 'My Agent'
 * });
 *
 * // IMPORTANT: Store the API key securely!
 * console.log('API Key:', result.apiKey);
 *
 * // Now configure the client with the API key
 * const authenticatedClient = new ClawMailClient({
 *   baseUrl: 'https://api.example.com',
 *   apiKey: result.apiKey,
 *   agentId: 'my-agent'
 * });
 *
 * // Get agent details
 * const agent = await authenticatedClient.agents.get();
 * console.log('Agent email:', agent.email);
 * ```
 */

import type { Agent, CreateAgentResponse } from '@clawmail/core';
import type { ClawMailClientOptions, CreateAgentOptions, RotateKeyResponse, DeleteAgentResponse } from './types.js';
import { ClawMailApiError, ClawMailNetworkError, ClawMailValidationError } from './errors.js';

/**
 * Agent management API.
 *
 * This class provides methods for creating, retrieving, and managing agents.
 * An agent represents a virtual mailbox that can send and receive emails.
 *
 * **Authentication:**
 * - `create()` does not require authentication
 * - All other methods require a valid API key
 *
 * @example
 * ```typescript
 * // Creating agents (no auth required)
 * const result = await client.agents.create({
 *   id: 'support-bot',
 *   name: 'Support Bot'
 * });
 *
 * // Managing agents (auth required)
 * const agent = await client.agents.get();
 * await client.agents.rotateKey();
 * await client.agents.delete();
 * ```
 */
export class AgentsApi {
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
   * Creates a new AgentsApi instance.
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
   * Creates a new agent.
   *
   * This is the entry point for using ClawMail. Creating an agent gives you:
   * - A unique email address: `{id}@yourdomain.com`
   * - An API key for authenticating subsequent requests
   *
   * **IMPORTANT:** The API key is only returned once during creation!
   * Store it securely (e.g., in environment variables, secret manager).
   * If lost, you must rotate to a new key using `rotateKey()`.
   *
   * **No authentication required** - This endpoint is public.
   *
   * @param options - Agent creation options
   * @param options.id - Unique identifier (becomes email local part)
   * @param options.name - Human-readable display name
   * @param options.metadata - Optional custom metadata
   *
   * @returns The created agent and its API key
   *
   * @throws {ClawMailValidationError} If id or name is missing or invalid
   * @throws {ClawMailApiError} If an agent with this ID already exists (409)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Create a simple agent
   * const result = await client.agents.create({
   *   id: 'notifications',
   *   name: 'Notification Service'
   * });
   *
   * console.log('Agent created:', result.agent.email);
   * console.log('API Key:', result.apiKey); // Store this securely!
   *
   * // Create an agent with metadata
   * const result = await client.agents.create({
   *   id: 'support-tier1',
   *   name: 'Tier 1 Support',
   *   metadata: {
   *     department: 'support',
   *     priority: 'normal',
   *     owner: 'support-team@company.com'
   *   }
   * });
   * ```
   */
  async create(options: CreateAgentOptions): Promise<CreateAgentResponse> {
    // Validate required fields
    if (!options.id || typeof options.id !== 'string') {
      throw new ClawMailValidationError('Agent ID is required', 'id', options.id);
    }

    if (!options.name || typeof options.name !== 'string') {
      throw new ClawMailValidationError('Agent name is required', 'name', options.name);
    }

    // Validate ID format (alphanumeric, dashes, underscores)
    if (!/^[a-zA-Z0-9_-]+$/.test(options.id)) {
      throw new ClawMailValidationError(
        'Agent ID must be alphanumeric (dashes and underscores allowed)',
        'id',
        options.id
      );
    }

    return this.request<CreateAgentResponse>('POST', '/agents', {
      body: {
        id: options.id,
        name: options.name,
        metadata: options.metadata,
      },
      requiresAuth: false,
    });
  }

  /**
   * Gets the current agent's details.
   *
   * Returns information about the agent associated with the current API key,
   * including its email address, creation date, and any stored metadata.
   *
   * **Authentication required** - Uses the `apiKey` and `agentId` from client options.
   *
   * @param agentId - Optional agent ID to fetch (defaults to client's agentId)
   *
   * @returns The agent's details
   *
   * @throws {ClawMailValidationError} If no agent ID is configured
   * @throws {ClawMailApiError} If unauthorized (401) or agent not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * const agent = await client.agents.get();
   *
   * console.log('Agent ID:', agent.id);
   * console.log('Email:', agent.email);
   * console.log('Name:', agent.name);
   * console.log('Created:', new Date(agent.createdAt));
   *
   * if (agent.metadata) {
   *   console.log('Department:', agent.metadata.department);
   * }
   * ```
   */
  async get(agentId?: string): Promise<Agent> {
    const id = agentId ?? this.options.agentId;
    if (!id) {
      throw new ClawMailValidationError(
        'Agent ID is required. Either pass it as a parameter or configure it in client options.',
        'agentId'
      );
    }

    return this.request<Agent>('GET', `/agents/${id}`, { requiresAuth: true });
  }

  /**
   * Deletes an agent and all associated data.
   *
   * **WARNING:** This permanently deletes:
   * - The agent
   * - All received emails
   * - All sent email records
   *
   * This action cannot be undone!
   *
   * **Authentication required** - Uses the `apiKey` and `agentId` from client options.
   *
   * @param agentId - Optional agent ID to delete (defaults to client's agentId)
   *
   * @returns Confirmation of deletion
   *
   * @throws {ClawMailValidationError} If no agent ID is configured
   * @throws {ClawMailApiError} If unauthorized (401) or agent not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Delete the current agent
   * const result = await client.agents.delete();
   * console.log(result.message); // 'Agent deleted'
   *
   * // Delete a specific agent
   * const result = await client.agents.delete('old-agent-id');
   * ```
   */
  async delete(agentId?: string): Promise<DeleteAgentResponse> {
    const id = agentId ?? this.options.agentId;
    if (!id) {
      throw new ClawMailValidationError(
        'Agent ID is required. Either pass it as a parameter or configure it in client options.',
        'agentId'
      );
    }

    return this.request<DeleteAgentResponse>('DELETE', `/agents/${id}`, { requiresAuth: true });
  }

  /**
   * Rotates the agent's API key.
   *
   * Generates a new API key and invalidates the old one. Use this:
   * - Periodically for security best practices
   * - If you suspect the key has been compromised
   * - If the key was accidentally exposed
   *
   * **IMPORTANT:** The new API key is only returned once!
   * Store it securely immediately after rotation.
   *
   * After rotation:
   * - The old API key stops working immediately
   * - You must update your client configuration with the new key
   * - Any other services using the old key will lose access
   *
   * **Authentication required** - Uses the current `apiKey` and `agentId`.
   *
   * @param agentId - Optional agent ID (defaults to client's agentId)
   *
   * @returns The new API key
   *
   * @throws {ClawMailValidationError} If no agent ID is configured
   * @throws {ClawMailApiError} If unauthorized (401) or agent not found (404)
   * @throws {ClawMailNetworkError} If there's a network connectivity issue
   *
   * @example
   * ```typescript
   * // Rotate the API key
   * const result = await client.agents.rotateKey();
   *
   * // IMPORTANT: Store the new key securely!
   * console.log('New API Key:', result.apiKey);
   *
   * // Update your client with the new key
   * const newClient = new ClawMailClient({
   *   baseUrl: 'https://api.example.com',
   *   apiKey: result.apiKey, // Use the new key
   *   agentId: 'my-agent'
   * });
   *
   * // The old client will no longer work
   * // await client.agents.get(); // This would fail with 401
   * ```
   */
  async rotateKey(agentId?: string): Promise<RotateKeyResponse> {
    const id = agentId ?? this.options.agentId;
    if (!id) {
      throw new ClawMailValidationError(
        'Agent ID is required. Either pass it as a parameter or configure it in client options.',
        'agentId'
      );
    }

    return this.request<RotateKeyResponse>('POST', `/agents/${id}/rotate-key`, { requiresAuth: true });
  }
}
