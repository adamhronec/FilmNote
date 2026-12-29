import { Stack, useFocusEffect, usePreventRemove, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton, ChoiceGroup, colors, ui } from "../../components/ui";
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
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={ui.screen}>
      <Stack.Screen options={{ title: "Add Film", gestureEnabled: false, headerBackVisible: !saving }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[ui.content, ui.form]}
      >
        <View style={ui.field}>
          <Text style={ui.label}>Film name</Text>
          <TextInput
            accessibilityLabel="Film name"
            value={name}
            onChangeText={setName}
            editable={!saving}
            placeholder="Kodak Gold 200"
            placeholderTextColor={colors.muted}
            style={ui.input}
          />
        </View>
        <View style={ui.field}>
          <Text style={ui.label}>ISO</Text>
          <ChoiceGroup label="ISO" options={ISO_VALUES} value={iso} onChange={setIso} disabled={saving} />
        </View>
        <View style={ui.field}>
          <Text style={ui.label}>Number of exposures</Text>
          <ChoiceGroup label="Number of exposures" options={EXPOSURE_COUNTS} value={frames} onChange={setFrames} disabled={saving} />
        </View>
        {error && <Text accessibilityRole="alert" style={ui.error}>{committedRef.current ? "Film saved. Please try returning to the film list." : "Unable to save film. Please try again."}</Text>}
        <View style={ui.footer}>
          <ActionButton title={committedRef.current ? "Return to Film List" : "Create Film"}
            disabled={!name.trim() || saving} onPress={save} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
