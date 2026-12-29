import { Stack, useFocusEffect, usePreventRemove, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Button, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createFilmRoll } from "../../database/database";

import { ISO_VALUES, EXPOSURE_COUNTS } from "../../constants/cameraSettings";

export default function NewFilm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [iso, setIso] = useState(200);
  const [frames, setFrames] = useState(36);
  const [saving, setSaving] = useState(false);
  const focused = useRef(false);
  const focusGeneration = useRef(0);
  useFocusEffect(useCallback(() => { focused.current = true; return () => { focused.current = false; focusGeneration.current++; }; }, []));
  const savingRef = useRef(false);
  const committedRef = useRef(false);
  const [preventRemove, setPreventRemove] = useState(true);
  const disablePrevention = usePreventRemove(preventRemove, ({ repeat }) => {
    if (!savingRef.current) { setPreventRemove(false); repeat(); }
  });
  useEffect(() => { const subscription = BackHandler.addEventListener("hardwareBackPress", () => savingRef.current); return () => subscription.remove(); }, []);
  const [error, setError] = useState(false);
  async function save() {
    if (!name.trim() || savingRef.current) return;
    const generation = focusGeneration.current;
    savingRef.current = true;
    setSaving(true); setError(false);
    try {
      if (!committedRef.current) await createFilmRoll({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, name: name.trim(), iso, total_frames: frames, created_at: new Date().toISOString() });
      committedRef.current = true;
      savingRef.current = false;
      setSaving(false);
      if (!focused.current || generation !== focusGeneration.current) { savingRef.current = false; setSaving(false); return; }
      disablePrevention();
      setPreventRemove(false);
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch { setPreventRemove(true); savingRef.current = false; setError(true); setSaving(false); }
  }
  return <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20, gap: 12 }}>
    <Stack.Screen options={{ title: "Add Film", gestureEnabled: false, headerBackVisible: !saving }} />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 20 }}><Text>Film name</Text><TextInput accessibilityLabel="Film name" value={name} onChangeText={setName} placeholder="Kodak Gold 200" style={{ borderWidth: 1, borderColor: "#888", borderRadius: 4, padding: 12, minHeight: 48 }} />
    <Text>ISO: {iso}</Text><View style={{ flexDirection: "row", flexWrap: "wrap" }}>{ISO_VALUES.map(value => <Button key={value} title={`${value}${value === iso ? " ✓" : ""}`} onPress={() => setIso(value)} />)}</View>
    <Text>Number of exposures: {frames}</Text><View style={{ flexDirection: "row" }}>{EXPOSURE_COUNTS.map(value => <Button key={value} title={`${value}${value === frames ? " ✓" : ""}`} onPress={() => setFrames(value)} />)}</View>
    {error && <Text>{committedRef.current ? "Film saved. Please try returning to the film list." : "Unable to save film. Please try again."}</Text>}
    <Button title={committedRef.current ? "Return to Film List" : "Create Film"} disabled={!name.trim() || saving} onPress={save} />
  </ScrollView></SafeAreaView>;
}
