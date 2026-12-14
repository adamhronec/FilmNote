import { Link, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Button, Text, View } from "react-native";
import { getFilmRoll, getShotsForFilmRoll } from "../../../database/database";
import type { FilmRoll } from "../../../types/FilmRoll";
import type { Shot } from "../../../types/Shot";

export default function FilmDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [film, setFilm] = useState<FilmRoll | null>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [error, setError] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getFilmRoll(id), getShotsForFilmRoll(id)]).then(([roll, entries]) => { if (active) { setFilm(roll); setShots(entries); setError(!roll); } }, () => { if (active) setError(true); });
    return () => { active = false; };
  }, [id]));
  if (error) return <Text>Unable to load film.</Text>;
  if (!film) return null;
  const full = shots.length >= film.total_frames;
  return <View style={{ flex: 1, padding: 20, gap: 12 }}>
    <Stack.Screen options={{ title: film.name }} />
    <Text>{film.name}</Text><Text>ISO {film.iso}</Text><Text>{shots.length} / {film.total_frames} frames used</Text><Text>{Math.max(0, film.total_frames - shots.length)} frames remaining</Text>
    {shots.length === 0 && <Text>No shots recorded yet.</Text>}
    {full ? <><Text>Film completed – all frames have been used.</Text><Button title="Add Shot" disabled /></> : <Link href={{ pathname: "/film/[id]/shot/new" as never, params: { id } }} asChild><Button title="Add Shot" /></Link>}
  </View>;
}
