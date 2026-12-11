import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChatSettingsAndPushDevices1797000000000 implements MigrationInterface {
  name = 'AddChatSettingsAndPushDevices1797000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "chat_thread_settings" (
      "id" BIGSERIAL NOT NULL,
      "thread_id" bigint NOT NULL,
      "user_id" bigint NOT NULL,
      "muted" boolean NOT NULL DEFAULT false,
      "hidden_at" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "PK_chat_thread_settings" PRIMARY KEY ("id"),
      CONSTRAINT "UQ_chat_thread_settings_thread_user" UNIQUE ("thread_id", "user_id"),
      CONSTRAINT "FK_chat_thread_settings_thread" FOREIGN KEY ("thread_id") REFERENCES "chat_threads"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
      CONSTRAINT "FK_chat_thread_settings_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    )`);
    await queryRunner.query(`CREATE INDEX "IDX_chat_thread_settings_user_hidden" ON "chat_thread_settings" ("user_id", "hidden_at")`);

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

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_push_devices_user_id"`);
    await queryRunner.query(`DROP TABLE "push_devices"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_chat_thread_settings_user_hidden"`);
    await queryRunner.query(`DROP TABLE "chat_thread_settings"`);
  }
}
