import { Link, Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton, colors, FrameProgress, ui } from "../../../components/ui";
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
  const heading = <Stack.Screen options={{ title: "Film Roll" }} />;
  if (error || !film) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={[ui.screen, ui.content]}>
        {heading}
        <Text style={error ? ui.error : ui.muted}>{error ? "Film not found or unable to load." : "Loading film..."}</Text>
        {error && <ActionButton title="Back to Film List" onPress={() => router.replace("/")} />}
      </SafeAreaView>
    );
  }
  const remaining = Math.max(0, film.total_frames - shots.length);
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={ui.screen}>
      {heading}
      <FlatList
        data={shots}
        keyExtractor={shot => shot.id}
        renderItem={({ item }) => <ShotRow shot={item} />}
        contentContainerStyle={ui.content}
        ListHeaderComponent={
          <View style={styles.summary}>
            <View style={ui.field}>
              <Text accessibilityRole="header" style={ui.title}>{film.name}</Text>
              <Text style={ui.muted}>ISO {film.iso}</Text>
            </View>
            <View style={ui.field}>
              <View style={[ui.row, styles.counts]}>
                <Text style={ui.label}>{shots.length} / {film.total_frames} frames</Text>
                <Text style={ui.muted}>{remaining} remaining</Text>
              </View>
              <FrameProgress used={shots.length} total={film.total_frames} />
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={ui.muted}>No shots recorded yet.</Text>}
      />
      <View style={[ui.content, styles.actions]}>
        {remaining === 0 ? (
          <>
            <Text style={ui.body}>Film completed – all frames have been used.</Text>
            <ActionButton title="Add Shot" disabled />
          </>
        ) : (
          <Link href={{ pathname: "/film/[id]/shot/new", params: { id } }} asChild>
            <ActionButton title="Add Shot" />
          </Link>
        )}
      </View>
    </SafeAreaView>
  );
}

function ShotRow({ shot }: { shot: Shot }) {
  const [imageError, setImageError] = useState(false);
  return (
    <Link href={{ pathname: "/shot/[id]", params: { id: shot.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Frame ${shot.frame_number}, ${shot.aperture}, ${shot.shutter_speed}${imageError ? ", photo unavailable" : ""}`}
        style={({ pressed }) => [ui.card, ui.row, styles.shot, pressed && ui.pressed]}
      >
        {imageError ? (
          <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}><Text style={styles.thumbnailLabel}>No photo</Text></View>
        ) : (
          <Image source={{ uri: shot.reference_image_uri }} onError={() => setImageError(true)} style={styles.thumbnail} />
        )}
        <View style={[ui.grow, ui.field]}>
          <Text style={ui.label}>Frame {shot.frame_number}</Text>
          <Text style={ui.muted}>{shot.aperture} · {shot.shutter_speed}</Text>
        </View>
        <Text accessible={false} style={ui.chevron}>›</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 20 },
  counts: { justifyContent: "space-between", flexWrap: "wrap" },
  actions: { paddingTop: 8, gap: 8 },
  shot: { padding: 10 },
  thumbnail: { width: 84, height: 66, borderRadius: 9, backgroundColor: colors.disabled },
  thumbnailPlaceholder: { alignItems: "center", justifyContent: "center" },
  thumbnailLabel: { color: colors.muted, fontSize: 13 },
});
