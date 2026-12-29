import * as SQLite from "expo-sqlite";
import * as FileSystem from "expo-file-system/legacy";
import { APERTURE_VALUES, EXPOSURE_COUNTS, ISO_VALUES, SHUTTER_SPEED_VALUES } from "../constants/cameraSettings";
import type { FilmRoll } from "../types/FilmRoll";
import type { Shot } from "../types/Shot";
import { migrateDatabase } from "./migrations";
import { validateImage } from "../services/validateImage";

let database: Promise<SQLite.SQLiteDatabase> | undefined;

export function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!database) {
    database = (async () => {
      const db = await SQLite.openDatabaseAsync("filmnote.db");
      try {
        await db.execAsync("PRAGMA foreign_keys = ON");
        await migrateDatabase(db);
        return db;
      } catch (error) {
        await db.closeAsync();
        throw error;
      }
    })().catch((error) => {
      database = undefined;
      throw error;
    });
  }
  return database;
}

export async function createFilmRoll(roll: FilmRoll): Promise<void> {
  if (!roll.id?.trim() || !roll.name?.trim() || !ISO_VALUES.includes(roll.iso) || !EXPOSURE_COUNTS.includes(roll.total_frames) || !roll.created_at) throw new Error("Invalid film details.");
  roll = { ...roll, name: roll.name.trim() };
  const db = await initializeDatabase();
  await db.runAsync("INSERT INTO film_rolls (id, name, iso, total_frames, created_at) VALUES (?, ?, ?, ?, ?)", roll.id, roll.name, roll.iso, roll.total_frames, roll.created_at);
}

export async function getFilmRolls(): Promise<FilmRoll[]> {
  const db = await initializeDatabase();
  return db.getAllAsync<FilmRoll>("SELECT * FROM film_rolls ORDER BY created_at DESC");
}

export async function getFilmRoll(id: string): Promise<FilmRoll | null> {
  const db = await initializeDatabase();
  return db.getFirstAsync<FilmRoll>("SELECT * FROM film_rolls WHERE id = ?", id);
}

export async function createShot(shot: Shot): Promise<void> {
  if (!shot.id?.trim() || !shot.film_roll_id?.trim() || !APERTURE_VALUES.includes(shot.aperture) || !SHUTTER_SPEED_VALUES.includes(shot.shutter_speed) || !shot.reference_image_uri?.trim() || !shot.created_at) throw new Error("Invalid shot details.");
  if (!FileSystem.documentDirectory || !shot.reference_image_uri.startsWith(FileSystem.documentDirectory)) throw new Error("Reference image must be in persistent storage.");
  const info = await FileSystem.getInfoAsync(shot.reference_image_uri);
  if (!info.exists || info.isDirectory) throw new Error("Reference image is unavailable.");
  await validateImage(shot.reference_image_uri);
  const db = await initializeDatabase();
  const result = await db.runAsync(`INSERT INTO shots (id, film_roll_id, frame_number, aperture, shutter_speed, note, created_at, reference_image_uri)
    SELECT ?, film_rolls.id, next_frame.frame_number, ?, ?, ?, ?, ?
    FROM film_rolls
    CROSS JOIN (SELECT COALESCE(MAX(frame_number), 0) + 1 AS frame_number FROM shots WHERE film_roll_id = ?) AS next_frame
    WHERE film_rolls.id = ? AND next_frame.frame_number <= film_rolls.total_frames`,
    shot.id, shot.aperture, shot.shutter_speed, shot.note, shot.created_at, shot.reference_image_uri, shot.film_roll_id, shot.film_roll_id);
  if (result.changes !== 1) throw new Error("Film is full or unavailable.");
}

export async function getShotsForFilmRoll(filmRollId: string): Promise<Shot[]> {
  const db = await initializeDatabase();
  return db.getAllAsync<Shot>("SELECT * FROM shots WHERE film_roll_id = ? ORDER BY frame_number DESC", filmRollId);
}

export async function getShot(id: string): Promise<Shot | null> {
  const db = await initializeDatabase();
  return db.getFirstAsync<Shot>("SELECT * FROM shots WHERE id = ?", id);
}
