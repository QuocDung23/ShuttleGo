import { MigrationInterface, QueryRunner } from 'typeorm';

export class BackfillChatNotificationThreads1797000000004 implements MigrationInterface {
  name = 'BackfillChatNotificationThreads1797000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`WITH matches AS (
      SELECT n."id" AS notification_id, t."id" AS thread_id,
        ROW_NUMBER() OVER (PARTITION BY n."id" ORDER BY m."id" DESC) AS match_rank
      FROM "notifications" n
      JOIN "chat_messages" m ON m."created_at" = n."created_at" AND m."body" = n."body"
      JOIN "chat_threads" t ON t."id" = m."thread_id"
      JOIN "venues" v ON v."id" = t."venue_id"
      JOIN "users" p ON p."id" = t."player_id"
      WHERE n."type"::text = 'chat_message' AND n."chat_thread_id" IS NULL
        AND (
          (n."user_id" = t."player_id" AND m."sender" = 'owner' AND n."title" = 'Tin nhắn mới từ ' || v."name")
          OR (n."user_id" = v."owner_id" AND m."sender" = 'player' AND n."title" = 'Tin nhắn mới từ ' || p."full_name")
        )
    )
    UPDATE "notifications" n SET "chat_thread_id" = matches.thread_id
    FROM matches WHERE n."id" = matches.notification_id AND matches.match_rank = 1`);
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {}
}
