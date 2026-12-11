import { Router } from 'express';
import { authenticate } from '@/common/auth.js';
import * as controller from '@/modules/chat/chat.controller.js';

/**
 * Player <-> venue owner conversations. Access is checked per thread in the
 * service: participants read and write, admins may only read.
 * New messages and read receipts are pushed on the /realtime socket as
 * `chat.message_created` and `chat.thread_read` to both participants.
 */
export const chatRouter = Router();

chatRouter.use(authenticate);

chatRouter.get('/threads', controller.index);
chatRouter.get('/unread-count', controller.unread);
/** Body: { venueId, playerId?, bookingId? } — finds or creates the thread. */
chatRouter.post('/threads', controller.open);
chatRouter.get('/threads/:id', controller.show);
chatRouter.patch('/threads/:id/settings', controller.updateSettings);
/** Query: before / after (message id cursors), limit. */
chatRouter.get('/threads/:id/messages', controller.messages);
chatRouter.post('/threads/:id/messages', controller.send);
chatRouter.post('/threads/:id/read', controller.read);
