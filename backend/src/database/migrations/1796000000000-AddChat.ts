import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChat1796000000000 implements MigrationInterface {
  name = 'AddChat1796000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."chat_sender" AS ENUM('player', 'owner')`);
    await queryRunner.query(`CREATE TABLE "chat_threads" (
      "id" BIGSERIAL NOT NULL,
      "venue_id" bigint NOT NULL,
      "player_id" bigint NOT NULL,
      "booking_id" bigint,
      "last_message_at" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "PK_chat_threads" PRIMARY KEY ("id"),
      CONSTRAINT "UQ_chat_threads_venue_player" UNIQUE ("venue_id", "player_id"),
      CONSTRAINT "FK_chat_threads_venue" FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
      CONSTRAINT "FK_chat_threads_player" FOREIGN KEY ("player_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
      CONSTRAINT "FK_chat_threads_booking" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    )`);
    await queryRunner.query(`CREATE INDEX "IDX_chat_threads_player_last_message" ON "chat_threads" ("player_id", "last_message_at")`);
    await queryRunner.query(`CREATE INDEX "IDX_chat_threads_venue_last_message" ON "chat_threads" ("venue_id", "last_message_at")`);
    await queryRunner.query(`CREATE TABLE "chat_messages" (
      "id" BIGSERIAL NOT NULL,
      "thread_id" bigint NOT NULL,
      "sender" "public"."chat_sender" NOT NULL,
      "sender_id" bigint,
      "body" text NOT NULL,
      "read_at" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "PK_chat_messages" PRIMARY KEY ("id"),
      CONSTRAINT "FK_chat_messages_thread" FOREIGN KEY ("thread_id") REFERENCES "chat_threads"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
      CONSTRAINT "FK_chat_messages_sender" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    )`);
    await queryRunner.query(`CREATE INDEX "IDX_chat_messages_thread_id" ON "chat_messages" ("thread_id", "id")`);
    // Unread lookups only touch the (small) set of unread rows.
    await queryRunner.query(`CREATE INDEX "IDX_chat_messages_unread" ON "chat_messages" ("thread_id", "sender") WHERE "read_at" IS NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_chat_messages_unread"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_chat_messages_thread_id"`);
    await queryRunner.query(`DROP TABLE "chat_messages"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_chat_threads_venue_last_message"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_chat_threads_player_last_message"`);
    await queryRunner.query(`DROP TABLE "chat_threads"`);
    await queryRunner.query(`DROP TYPE "public"."chat_sender"`);
  }
}
