import { Link, Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Button, Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getFilmRoll, getShotsForFilmRoll } from "../../../database/database";
import type { FilmRoll } from "../../../types/FilmRoll";
import type { Shot } from "../../../types/Shot";

export default function FilmDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [film, setFilm] = useState<FilmRoll | null>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [error, setError] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    Promise.all([getFilmRoll(id), getShotsForFilmRoll(id)]).then(([roll, entries]) => { if (active) { setFilm(roll); setShots(entries); setError(!roll); } }, () => { if (active) setError(true); });
    return () => { active = false; };
  }, [id]));
  if (error) return <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20 }}><Text>Film not found or unable to load.</Text><Button title="Back to Film List" onPress={() => router.replace("/")} /></SafeAreaView>;
  if (!film) return <Text>Loading film...</Text>;
  const full = shots.length >= film.total_frames;
  return <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20, gap: 12 }}>
    <Stack.Screen options={{ title: film.name }} />
    <Text style={{ fontSize: 22, fontWeight: "600" }}>{film.name}</Text><Text>ISO {film.iso}</Text><Text>{shots.length} / {film.total_frames} frames used</Text><Text>{Math.max(0, film.total_frames - shots.length)} frames remaining</Text>
    {shots.length === 0 && <Text>No shots recorded yet.</Text>}
    <ScrollView>{shots.map(shot => <ShotRow key={shot.id} shot={shot} />)}</ScrollView>
    {full ? <><Text>Film completed – all frames have been used.</Text><Button title="Add Shot" disabled /></> : <Link href={{ pathname: "/film/[id]/shot/new" as never, params: { id } }} asChild><Button title="Add Shot" /></Link>}
  </SafeAreaView>;
}

function ShotRow({ shot }: { shot: Shot }) {
  const [imageError, setImageError] = useState(false);
  return <Link href={{ pathname: "/shot/[id]" as never, params: { id: shot.id } }} asChild><Pressable accessibilityRole="button" accessibilityLabel={`Frame ${shot.frame_number}, ${shot.aperture}, ${shot.shutter_speed}`} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#ddd" }}>{imageError ? <Text style={{ width: 72 }}>Photo unavailable</Text> : <Image source={{ uri: shot.reference_image_uri }} onError={() => setImageError(true)} accessibilityLabel={`Frame ${shot.frame_number} reference`} style={{ width: 72, height: 72 }} />}<View><Text>Frame {shot.frame_number}</Text><Text>{shot.aperture} · {shot.shutter_speed}</Text></View></Pressable></Link>;
}
