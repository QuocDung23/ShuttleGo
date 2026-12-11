import type { Request, Response } from 'express';
import { parseId } from '@/common/validation.js';
import {
  openThreadSchema,
  queryMessagesSchema,
  queryThreadsSchema,
  sendMessageSchema,
  updateThreadSettingsSchema,
} from '@/modules/chat/chat.schema.js';
import * as service from '@/modules/chat/chat.service.js';
import { renderCreated, renderOk } from '@/views/json.view.js';

export async function index(req: Request, res: Response) {
  renderOk(res, await service.findThreads(queryThreadsSchema.parse(req.query), req.user!));
}

export async function unread(req: Request, res: Response) {
  renderOk(res, await service.unreadCount(req.user!));
}

export async function open(req: Request, res: Response) {
  renderOk(res, await service.openThread(openThreadSchema.parse(req.body), req.user!));
}

export async function show(req: Request, res: Response) {
  renderOk(res, await service.findThread(parseId(req.params.id), req.user!));
}

export async function messages(req: Request, res: Response) {
  const query = queryMessagesSchema.parse(req.query);
  renderOk(res, await service.findMessages(parseId(req.params.id), query, req.user!));
}

export async function send(req: Request, res: Response) {
  const input = sendMessageSchema.parse(req.body);
  renderCreated(res, await service.sendMessage(parseId(req.params.id), input, req.user!));
}

export async function read(req: Request, res: Response) {
  renderOk(res, await service.markRead(parseId(req.params.id), req.user!));
}

export async function updateSettings(req: Request, res: Response) {
  renderOk(
    res,
    await service.updateThreadSettings(
      parseId(req.params.id),
      updateThreadSettingsSchema.parse(req.body),
      req.user!,
    ),
  );
}
