import type { Request, Response } from 'express';
import { parseId } from '@/common/validation.js';
import {
  availabilityQuerySchema,
  createVenueSchema,
  queryVenuesSchema,
  reviewVenueSchema,
  setAmenitiesSchema,
  updateVenueSchema,
} from '@/modules/venues/venues.schema.js';
import * as service from '@/modules/venues/venues.service.js';
import { renderCreated, renderNoContent, renderOk } from '@/views/json.view.js';

export async function index(req: Request, res: Response) {
  renderOk(res, await service.findAll(queryVenuesSchema.parse(req.query)));
}

export async function show(req: Request, res: Response) {
  renderOk(res, await service.findOne(parseId(req.params.id)));
}

/** Public slot availability; only approved venues are served. */
export async function availability(req: Request, res: Response) {
  const venueId = parseId(req.params.venueId, 'venueId');
  const { date } = availabilityQuerySchema.parse(req.query);
  renderOk(res, await service.getAvailability(venueId, date));
}

export async function create(req: Request, res: Response) {
  renderCreated(res, await service.create(createVenueSchema.parse(req.body), req.user!));
}

export async function update(req: Request, res: Response) {
  renderOk(
    res,
    await service.update(parseId(req.params.id), updateVenueSchema.parse(req.body), req.user!),
  );
}

export async function review(req: Request, res: Response) {
  renderOk(res, await service.review(parseId(req.params.id), reviewVenueSchema.parse(req.body), req.user!));
}

export async function remove(req: Request, res: Response) {
  await service.remove(parseId(req.params.id), req.user!);
  renderNoContent(res);
}

export async function amenities(req: Request, res: Response) {
  renderOk(res, await service.getAmenities(parseId(req.params.id)));
}

export async function setAmenities(req: Request, res: Response) {
  const { amenityIds } = setAmenitiesSchema.parse(req.body);
  renderOk(res, await service.setAmenities(parseId(req.params.id), amenityIds, req.user!));
}

export async function mine(req: Request, res: Response) {
  renderOk(res, await service.findMine(req.user!.id));
}

export async function resubmit(req: Request, res: Response) {
  renderOk(res, await service.resubmit(parseId(req.params.id), req.user!));
}
