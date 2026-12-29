import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Button, Image, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getFilmRoll, getShot } from "../../database/database";
import type { FilmRoll } from "../../types/FilmRoll";
import type { Shot } from "../../types/Shot";
export default function ShotDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [shot, setShot] = useState<Shot | null>(null);
  const [film, setFilm] = useState<FilmRoll | null>(null);
  const [error, setError] = useState(false);
  const [imageError, setImageError] = useState(false);
  useEffect(() => { getShot(id).then(async entry => { if (!entry) throw new Error(); const roll = await getFilmRoll(entry.film_roll_id); if (!roll) throw new Error(); setShot(entry); setFilm(roll); }).catch(() => setError(true)); }, [id]);
  if (error) return <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20 }}><Text>Shot not found or unable to load.</Text><Button title="Back to Film List" onPress={() => router.replace("/")} /></SafeAreaView>;
  if (!shot || !film) return <Text>Loading shot...</Text>;
  return <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, paddingTop: 24 }}><ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 12 }}><Stack.Screen options={{ title: `Frame ${shot.frame_number}` }} />{imageError ? <Text>Reference photo unavailable.</Text> : <Image source={{ uri: shot.reference_image_uri }} onError={() => setImageError(true)} accessibilityLabel={`Frame ${shot.frame_number} reference`} style={{ width: "100%", height: 300 }} />}<Text style={{ fontSize: 20, fontWeight: "600" }}>{film.name}</Text><Text>ISO {film.iso}</Text><Text>Aperture: {shot.aperture}</Text><Text>Shutter Speed: {shot.shutter_speed}</Text>{shot.note && <Text>Note: {shot.note}</Text>}<Text>{new Date(shot.created_at).toLocaleString()}</Text></ScrollView></SafeAreaView>;
}
