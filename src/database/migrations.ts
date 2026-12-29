import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  const version = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  if ((version?.user_version ?? 0) < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS film_rolls (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          iso INTEGER NOT NULL,
          total_frames INTEGER NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS shots (
          id TEXT PRIMARY KEY NOT NULL,
          film_roll_id TEXT NOT NULL,
          frame_number INTEGER NOT NULL,
          aperture TEXT NOT NULL,
          shutter_speed TEXT NOT NULL,
          note TEXT,
          created_at TEXT NOT NULL,
          reference_image_uri TEXT NOT NULL,
          FOREIGN KEY (film_roll_id) REFERENCES film_rolls(id) ON DELETE CASCADE,
          UNIQUE (film_roll_id, frame_number)
        );
        PRAGMA user_version = 1;
      `);
    });
  }
}
