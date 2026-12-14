import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Button, Text, TextInput, View } from "react-native";
import { createFilmRoll } from "../../database/database";

const ISO_VALUES = [50, 100, 200, 400, 800, 1600, 3200];
const EXPOSURE_COUNTS = [24, 36];

export default function NewFilm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [iso, setIso] = useState(200);
  const [frames, setFrames] = useState(36);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  async function save() {
    if (!name.trim() || saving) return;
    setSaving(true); setError(false);
    try {
      await createFilmRoll({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, name: name.trim(), iso, total_frames: frames, created_at: new Date().toISOString() });
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch { setError(true); setSaving(false); }
  }
  return <View style={{ flex: 1, padding: 20, gap: 12 }}>
    <Stack.Screen options={{ title: "Add Film" }} />
    <Text>Film name</Text><TextInput accessibilityLabel="Film name" value={name} onChangeText={setName} placeholder="Kodak Gold 200" style={{ borderWidth: 1, padding: 10 }} />
    <Text>ISO: {iso}</Text><View style={{ flexDirection: "row", flexWrap: "wrap" }}>{ISO_VALUES.map(value => <Button key={value} title={`${value}${value === iso ? " ✓" : ""}`} onPress={() => setIso(value)} />)}</View>
    <Text>Number of exposures: {frames}</Text><View style={{ flexDirection: "row" }}>{EXPOSURE_COUNTS.map(value => <Button key={value} title={`${value}${value === frames ? " ✓" : ""}`} onPress={() => setFrames(value)} />)}</View>
    {error && <Text>Unable to save film. Please try again.</Text>}
    <Button title="Create Film" disabled={!name.trim() || saving} onPress={save} />
  </View>;
}
