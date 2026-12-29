import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton, ui } from "../../components/ui";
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
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={ui.screen}>
      <Stack.Screen options={{ title: shot ? `Frame ${shot.frame_number}` : "Shot" }} />
      <ScrollView contentContainerStyle={ui.content}>
        {error ? (
          <>
            <Text style={ui.error}>Shot not found or unable to load.</Text>
            <ActionButton title="Back to Film List" onPress={() => router.replace("/")} />
          </>
        ) : !shot || !film ? (
          <Text style={ui.muted}>Loading shot...</Text>
        ) : (
          <>
            {imageError ? (
              <View style={[ui.photo, ui.placeholder]}><Text style={ui.muted}>Reference photo unavailable.</Text></View>
            ) : (
              <Image
                source={{ uri: shot.reference_image_uri }}
                onError={() => setImageError(true)}
                accessible
                accessibilityLabel={`Frame ${shot.frame_number} reference photo`}
                resizeMode="contain"
                style={ui.photo}
              />
            )}
            <View style={ui.field}>
              <Text accessibilityRole="header" style={ui.title}>Frame {shot.frame_number}</Text>
              <Text style={ui.label}>{film.name}</Text>
              <Text style={ui.muted}>ISO {film.iso}</Text>
            </View>
            <View style={[ui.card, styles.settings]}>
              <View style={[ui.field, styles.setting]}>
                <Text style={ui.muted}>Aperture</Text>
                <Text style={ui.sectionTitle}>{shot.aperture}</Text>
              </View>
              <View style={[ui.field, styles.setting]}>
                <Text style={ui.muted}>Shutter Speed</Text>
                <Text style={ui.sectionTitle}>{shot.shutter_speed}</Text>
              </View>
            </View>
            {shot.note && (
              <View style={ui.field}>
                <Text style={ui.label}>Note</Text>
                <Text style={ui.body}>{shot.note}</Text>
              </View>
            )}
            <Text style={ui.muted}>{new Date(shot.created_at).toLocaleString()}</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  settings: { flexDirection: "row", flexWrap: "wrap", gap: 12, padding: 16 },
  setting: { flexGrow: 1, flexBasis: 110 },
});
