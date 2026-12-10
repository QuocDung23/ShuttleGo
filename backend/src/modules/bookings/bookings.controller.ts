import type { Request, Response } from 'express';
import { UserRole } from '@/common/enums.js';
import { parseId } from '@/common/validation.js';
import {
  claimPaymentSchema,
  createBookingSchema,
  queryBookingsSchema,
  updateBookingSchema,
} from '@/modules/bookings/bookings.schema.js';
import { parsePaymentProof, paymentProofType } from '@/modules/bookings/payment-proof.js';
import * as service from '@/modules/bookings/bookings.service.js';
import { renderCreated, renderNoContent, renderOk } from '@/views/json.view.js';

export async function index(req: Request, res: Response) {
  renderOk(res, await service.findAll(queryBookingsSchema.parse(req.query), req.user!));
}

export async function show(req: Request, res: Response) {
  renderOk(res, await service.findOne(parseId(req.params.id), req.user!));
}

export async function create(req: Request, res: Response) {
  renderCreated(res, await service.create(createBookingSchema.parse(req.body), req.user!));
}

export async function update(req: Request, res: Response) {
  const user = req.user!;
  const id = parseId(req.params.id);
  if (user.role === UserRole.PLAYER) {
    // Players may only report a transfer; strict schema blocks field tampering.
    const { proofId } = claimPaymentSchema.parse(req.body);
    renderOk(res, await service.claimPayment(id, user, proofId));
    return;
  }
  renderOk(res, await service.update(id, updateBookingSchema.parse(req.body), user));
}

export async function cancelPendingCheckout(req: Request, res: Response) {
  renderOk(
    res,
    await service.cancelPendingCheckout(parseId(req.params.id), req.user!),
  );
}

export async function remove(req: Request, res: Response) {
  await service.remove(parseId(req.params.id), req.user!);
  renderNoContent(res);
}

export async function uploadPaymentProof(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const image = await parsePaymentProof(req.get('content-type') ?? '', req.body);
  renderCreated(res, await service.uploadPaymentProof(id, req.user!, image));
}

export async function readPaymentProof(req: Request, res: Response) {
  const image = await service.readPaymentProof(parseId(req.params.id), req.user!);
  res.set('Cache-Control', 'private, no-store')
    .set('X-Content-Type-Options', 'nosniff')
    .type(paymentProofType(image))
    .send(image);
}
