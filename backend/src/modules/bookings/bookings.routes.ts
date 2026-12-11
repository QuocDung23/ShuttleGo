import { raw, Router } from 'express';
import { authenticate } from '@/common/auth.js';
import { requireApprovedOwnerVenue } from '@/modules/venues/owner-approval.middleware.js';
import { MAX_PROOF_BYTES } from '@/modules/bookings/payment-proof.js';
import * as controller from '@/modules/bookings/bookings.controller.js';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);
// Owners must have an approved venue to manage bookings; players/admins unaffected.
bookingsRouter.use(requireApprovedOwnerVenue);

bookingsRouter.get('/', controller.index);
bookingsRouter.post('/:id/cancel', controller.cancelPendingCheckout);
bookingsRouter.post('/:id/payment-proof',
  raw({ type: 'multipart/form-data', limit: MAX_PROOF_BYTES + 4096, inflate: false }),
  controller.uploadPaymentProof,
);
bookingsRouter.get('/:id/payment-proof', controller.readPaymentProof);
bookingsRouter.get('/:id', controller.show);
bookingsRouter.post('/', controller.create);

/** Also used to confirm / cancel / mark paid: { status }, { paymentStatus }, ... */
bookingsRouter.patch('/:id', controller.update);
bookingsRouter.delete('/:id', controller.remove);
