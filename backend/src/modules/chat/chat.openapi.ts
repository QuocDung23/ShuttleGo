import type { OpenApiPaths } from '@/docs/openapi.helpers.js';
import {
  bearerSecurity,
  commonErrors,
  idParameter,
  jsonBody,
  jsonResponse,
  pageOf,
  paginationParameters,
  queryParameter,
  schemaRef,
} from '@/docs/openapi.helpers.js';

const threadId = idParameter('id', 'Chat thread id');

export const chatPaths: OpenApiPaths = {
  '/chat/threads': {
    get: {
      tags: ['Chat'],
      summary: 'List my chat threads',
      description:
        'Threads with at least one message where the caller is the player or the venue owner ' +
        '(admins: every thread), newest message first. Each item carries its last message and unread count.',
      security: bearerSecurity,
      parameters: [...paginationParameters, queryParameter('venueId', { type: 'integer', minimum: 1 })],
      responses: {
        200: jsonResponse('Paginated threads', pageOf(schemaRef('ChatThread'))),
        400: commonErrors[400],
        401: commonErrors[401],
      },
    },
    post: {
      tags: ['Chat'],
      summary: 'Open (find or create) a thread',
      description:
        'Players send { venueId } and optionally the bookingId they came from. Venue owners also name the ' +
        'player, as playerId or through bookingId; they can only reach players who have booked the venue. ' +
        'Walk-in bookings have no account and cannot be messaged. Opening again with a bookingId moves the ' +
        "thread's booking card to that booking.",
      security: bearerSecurity,
      requestBody: jsonBody(schemaRef('OpenChatThreadInput')),
      responses: {
        200: jsonResponse('Thread', schemaRef('ChatThread')),
        400: commonErrors[400],
        401: commonErrors[401],
        403: commonErrors[403],
        404: commonErrors[404],
      },
    },
  },
  '/chat/unread-count': {
    get: {
      tags: ['Chat'],
      summary: 'Total unread messages across my threads',
      security: bearerSecurity,
      responses: {
        200: jsonResponse('Unread count', {
          type: 'object',
          required: ['unread'],
          properties: { unread: { type: 'integer' } },
        }),
        401: commonErrors[401],
      },
    },
  },
  '/chat/threads/{id}': {
    get: {
      tags: ['Chat'],
      summary: 'Get a thread',
      security: bearerSecurity,
      parameters: [threadId],
      responses: {
        200: jsonResponse('Thread', schemaRef('ChatThread')),
        401: commonErrors[401],
        403: commonErrors[403],
        404: commonErrors[404],
      },
    },
  },
  '/chat/threads/{id}/settings': {
    patch: {
      tags: ['Chat'],
      summary: 'Mute or hide a thread for the caller',
      description: 'Hiding removes the thread from this participant’s inbox but keeps its messages. A new message makes it visible again.',
      security: bearerSecurity,
      parameters: [threadId],
      requestBody: jsonBody(schemaRef('ChatThreadSettingsInput')),
      responses: {
        200: jsonResponse('Settings updated', {
          type: 'object',
          required: ['muted', 'hidden'],
          properties: { muted: { type: 'boolean' }, hidden: { type: 'boolean' } },
        }),
        400: commonErrors[400],
        401: commonErrors[401],
        403: commonErrors[403],
        404: commonErrors[404],
      },
    },
  },
  '/chat/threads/{id}/messages': {
    get: {
      tags: ['Chat'],
      summary: 'List messages of a thread',
      description:
        'Always oldest first. Without a cursor returns the latest `limit` messages; `before` pages back ' +
        'in history, `after` catches up on messages missed while disconnected.',
      security: bearerSecurity,
      parameters: [
        threadId,
        queryParameter('before', { type: 'integer', minimum: 1 }, 'Only messages with a smaller id'),
        queryParameter('after', { type: 'integer', minimum: 1 }, 'Only messages with a larger id'),
        queryParameter('limit', { type: 'integer', minimum: 1, maximum: 100, default: 50 }),
      ],
      responses: {
        200: jsonResponse('Messages', { type: 'array', items: schemaRef('ChatMessage') }),
        400: commonErrors[400],
        401: commonErrors[401],
        403: commonErrors[403],
        404: commonErrors[404],
      },
    },
    post: {
      tags: ['Chat'],
      summary: 'Send a message',
      description:
        'Only the two participants can send. The message is also pushed as `chat.message_created` ' +
        'on the /realtime socket to both of them.',
      security: bearerSecurity,
      parameters: [threadId],
      requestBody: jsonBody(schemaRef('SendChatMessageInput')),
      responses: {
        201: jsonResponse('Message sent', schemaRef('ChatMessage')),
        400: commonErrors[400],
        401: commonErrors[401],
        403: commonErrors[403],
        404: commonErrors[404],
      },
    },
  },
  '/chat/threads/{id}/read': {
    post: {
      tags: ['Chat'],
      summary: 'Mark the thread read',
      description:
        "Marks every unread message from the other side as read and pushes `chat.thread_read` to both participants.",
      security: bearerSecurity,
      parameters: [threadId],
      responses: {
        200: jsonResponse('Messages marked read', {
          type: 'object',
          required: ['updated', 'readAt'],
          properties: {
            updated: { type: 'integer' },
            readAt: { type: 'string', format: 'date-time' },
          },
        }),
        401: commonErrors[401],
        403: commonErrors[403],
        404: commonErrors[404],
      },
    },
  },
};
