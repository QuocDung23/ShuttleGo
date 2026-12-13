import { z } from 'zod';
import { VenueStatus } from '@/common/enums.js';
import { isAcceptableImageUrl } from '@/common/image-storage.js';
import { dateString, idParam, pagination, timeString } from '@/common/validation.js';

const amenityIds = z
  .array(idParam)
  .refine((ids) => new Set(ids).size === ids.length, 'amenityIds must be unique');

/**
 * An image is sent as a `data:image/...;base64,` URL (stored to disk by the
 * service), kept as its existing `/uploads/...` path, or given as an http(s) URL.
 */
const imageUrl = z
  .string()
  .trim()
  .refine(isAcceptableImageUrl, 'Must be a data:image URL, an /uploads path or an http(s) URL');

const venuePriceRuleInput = z.object({
  label: z.enum(['Giờ thường', 'Giờ cao điểm']),
  startTime: timeString,
  endTime: timeString,
  /** VND per hour */
  pricePerHour: z.number().int().min(0),
});

export const createVenueSchema = z.object({
  /** Required for admins; owners always create venues for themselves. */
  ownerId: idParam.optional(),
  name: z.string().trim().min(1).max(150),
  address: z.string().trim().min(1).max(255),
  district: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  /** Number of courts to create with this venue. Not stored on the venue row. */
  courtCount: z.number().int().min(1).max(100),
  phone: z.string().max(20).nullable().optional(),
  description: z.string().nullable().optional(),
  coverImageUrl: imageUrl.nullable().optional(),
  /** extra VND added on weekends */
  weekendSurcharge: z.number().int().min(0).optional(),
  bankName: z.string().max(100).nullable().optional(),
  bankAccountNo: z.string().max(50).nullable().optional(),
  bankAccountHolder: z.string().max(100).nullable().optional(),
  bankQrImageUrl: imageUrl.nullable().optional(),
  /** amenity ids to attach */
  amenityIds: amenityIds.optional(),
  /** Exactly two adjacent pricing windows: regular then peak. */
  priceRules: z.array(venuePriceRuleInput).length(2),
});

/** Owner can't be changed; status goes through PATCH /venues/:id/review. */
export const updateVenueSchema = createVenueSchema
  .omit({ ownerId: true, priceRules: true, courtCount: true })
  .partial();

export const reviewVenueSchema = z.object({
  status: z.enum(VenueStatus),
  // The reviewer is always the authenticated admin; a client-sent `reviewedBy` is stripped.
  reviewNote: z.string().max(500).nullable().optional(),
});

export const setAmenitiesSchema = z.object({ amenityIds });

export const availabilityQuerySchema = z.object({ date: dateString });

export const queryVenuesSchema = z.object({
  ...pagination,
  ownerId: idParam.optional(),
  status: z.enum(VenueStatus).optional(),
  city: z.string().trim().min(1).optional(),
  district: z.string().trim().min(1).optional(),
  /** search by name or address */
  search: z.string().trim().min(1).optional(),
  sort: z.enum(['newest', 'name']).default('newest'),
});

export type CreateVenueInput = z.infer<typeof createVenueSchema>;
export type UpdateVenueInput = z.infer<typeof updateVenueSchema>;
export type ReviewVenueInput = z.infer<typeof reviewVenueSchema>;
export type QueryVenuesInput = z.infer<typeof queryVenuesSchema>;
