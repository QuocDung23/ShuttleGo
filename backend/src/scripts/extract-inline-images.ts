import '../config/env.js';
import { Like } from 'typeorm';
import { removeStoredImage, saveDataUrlImage } from '../common/image-storage.js';
import { AppDataSource } from '../database/data-source.js';
import { Venue } from '../modules/venues/venue.entity.js';

/**
 * One-off: moves venue images still stored inline as base64 `data:` URLs into
 * the uploads folder and replaces them with their `/uploads/...` path.
 * Safe to run more than once; rows already converted are skipped.
 *
 *   npm run images:extract
 */
const FIELDS = ['coverImageUrl', 'bankQrImageUrl'] as const;

async function main() {
  await AppDataSource.initialize();
  try {
    const repo = AppDataSource.getRepository(Venue);
    const venues = await repo.find({
      where: FIELDS.map((field) => ({ [field]: Like('data:%') })),
      select: { id: true, coverImageUrl: true, bankQrImageUrl: true },
    });

    let converted = 0;
    let failed = 0;
    for (const venue of venues) {
      const changes: Partial<Record<(typeof FIELDS)[number], string>> = {};
      for (const field of FIELDS) {
        const value = venue[field];
        if (!value?.startsWith('data:')) continue;
        try {
          changes[field] = await saveDataUrlImage(value);
        } catch (error) {
          failed++;
          console.error(`Venue #${venue.id} ${field}: ${error instanceof Error ? error.message : error}`);
        }
      }
      if (Object.keys(changes).length === 0) continue;
      try {
        await repo.update({ id: venue.id }, changes);
        converted += Object.keys(changes).length;
      } catch (error) {
        await Promise.all(Object.values(changes).map(removeStoredImage));
        throw error;
      }
    }
    console.log(`Converted ${converted} image(s) from ${venues.length} venue(s); ${failed} failed.`);
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
