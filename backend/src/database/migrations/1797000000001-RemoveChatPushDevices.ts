import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveChatPushDevices1797000000001 implements MigrationInterface {
  name = 'RemoveChatPushDevices1797000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "push_devices"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "push_devices" (
      "id" BIGSERIAL NOT NULL,
      "user_id" bigint NOT NULL,
      "expo_push_token" text NOT NULL,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "PK_push_devices" PRIMARY KEY ("id"),
      CONSTRAINT "UQ_push_devices_expo_token" UNIQUE ("expo_push_token"),
      CONSTRAINT "FK_push_devices_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    )`);
    await queryRunner.query(`CREATE INDEX "IDX_push_devices_user_id" ON "push_devices" ("user_id")`);
  }
}
