import { Link, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton, colors, FilmIcon, FrameProgress, ui } from "../components/ui";
import { getFilmRolls, getShotsForFilmRoll } from "../database/database";
import type { FilmRoll } from "../types/FilmRoll";

export default function Index() {
  const [rolls, setRolls] = useState<(FilmRoll & { used: number })[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const films = await getFilmRolls();
        const data = await Promise.all(films.map(async film => ({ ...film, used: (await getShotsForFilmRoll(film.id)).length })));
        if (active) { setRolls(data); setError(false); }
      } catch { if (active) setError(true); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []));
  return (
    <SafeAreaView style={ui.screen}>
      <Stack.Screen options={{ title: "FilmNote", headerShown: false }} />
      <View style={[ui.row, styles.header]}>
        <Text accessibilityRole="header" style={[ui.title, ui.grow]}>FilmNote</Text>
        <Link href="/film/new" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel="Add Film"
            style={({ pressed }) => [styles.add, pressed && ui.pressed]}>
            <Text accessible={false} style={styles.plus}>+</Text>
          </Pressable>
        </Link>
      </View>
      {loading || error ? (
        <Text style={[error ? ui.error : ui.muted, ui.content]}>
          {error ? "Unable to load film rolls." : "Loading film rolls..."}
        </Text>
      ) : (
        <FlatList
          data={rolls}
          keyExtractor={item => item.id}
          contentContainerStyle={ui.content}
          ListEmptyComponent={
            <View style={[ui.card, styles.empty]}>
              <FilmIcon />
              <Text style={ui.sectionTitle}>No film rolls yet</Text>
              <Text style={ui.muted}>Create your first film roll to start recording shots.</Text>
              <Link href="/film/new" asChild><ActionButton title="Add Film" /></Link>
            </View>
          }
          renderItem={({ item }) => (
            <Link href={{ pathname: "/film/[id]", params: { id: item.id } }} asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ISO ${item.iso}, ${item.used} of ${item.total_frames} frames`}
                style={({ pressed }) => [ui.card, ui.row, styles.roll, pressed && ui.pressed]}
              >
                <FilmIcon />
                <View style={[ui.grow, ui.field]}>
                  <Text style={ui.sectionTitle}>{item.name}</Text>
                  <Text style={ui.muted}>ISO {item.iso}</Text>
                  <Text style={ui.label}>{item.used} / {item.total_frames} frames</Text>
                  <FrameProgress used={item.used} total={item.total_frames} />
                </View>
                <Text accessible={false} style={ui.chevron}>›</Text>
              </Pressable>
            </Link>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  add: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: colors.brand },
  plus: { color: "#FFFFFF", fontSize: 30, lineHeight: 34 },
  roll: { padding: 14 },
  empty: { padding: 20, gap: 12 },
});
