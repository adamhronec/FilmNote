import { Link, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Button, FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
  return <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20 }}>
    <Stack.Screen options={{ title: "FilmNote", headerRight: () => <Link href="/film/new" asChild><Button title="Add Film" /></Link> }} />
    {loading ? <Text>Loading film rolls...</Text> : error ? <Text>Unable to load film rolls.</Text> : <FlatList data={rolls} keyExtractor={item => item.id} ListEmptyComponent={<View style={{ gap: 12, paddingVertical: 24 }}><Text style={{ fontSize: 20, fontWeight: "600" }}>No film rolls yet</Text><Text>Create your first film roll to start recording shots.</Text><Link href="/film/new" asChild><Button title="Add Film" /></Link></View>} renderItem={({ item }) => <Link href={{ pathname: "/film/[id]", params: { id: item.id } }} asChild><Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ISO ${item.iso}, ${item.used} of ${item.total_frames} frames`} style={{ paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#ddd", gap: 4 }}><Text style={{ fontSize: 18, fontWeight: "600" }}>{item.name}</Text><Text>ISO {item.iso}</Text><Text>{item.used} / {item.total_frames} frames</Text></Pressable></Link>} />}
  </SafeAreaView>;
}
