import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPaymentProof1795000000002 implements MigrationInterface {
  async up(queryRunner: QueryRunner) {
    await queryRunner.query('ALTER TABLE bookings ADD COLUMN payment_proof_id uuid, ADD COLUMN payment_proof_image bytea');
  }

  async down(queryRunner: QueryRunner) {
    await queryRunner.query('ALTER TABLE bookings DROP COLUMN payment_proof_id, DROP COLUMN payment_proof_image');
  }
}
