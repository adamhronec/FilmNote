import { Camera, CameraView } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { usePreventRemove } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, BackHandler, Image, Linking, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton, colors, SettingPicker, ui } from "../../../../components/ui";
import { createShot, getFilmRoll, getShotsForFilmRoll } from "../../../../database/database";
import { APERTURE_VALUES as apertures, SHUTTER_SPEED_VALUES as speeds } from "../../../../constants/cameraSettings";
import { validateImage } from "../../../../services/validateImage";
import type { FilmRoll } from "../../../../types/FilmRoll";

export default function AddShot() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const camera = useRef<CameraView>(null);
  const cameraOperation = useRef(0);
  const cameraBusy = useRef(false);
  const [loadError, setLoadError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [film, setFilm] = useState<FilmRoll | null>(null);
  const [frame, setFrame] = useState(0);
  const [image, setImage] = useState<string | null>(null);
  const imageRef = useRef<string | null>(null);
  const [previewReady, setPreviewReady] = useState(false);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const pendingRef = useRef<string | null>(null);
  const mounted = useRef(true);
  const generation = useRef(0);
  const focusGeneration = useRef(0);
  const queryGeneration = useRef(0);
  const focused = useRef(false);
  useFocusEffect(useCallback(() => { focused.current = true; return () => { focused.current = false; focusGeneration.current++; queryGeneration.current++; cameraOperation.current++; cameraBusy.current = false; if (!saving.current) setBusy(false); }; }, []));
  const saving = useRef(false);
  const committedRef = useRef(false);
  const [preventRemove, setPreventRemove] = useState(true);
  const disablePrevention = usePreventRemove(preventRemove, ({ repeat }) => {
    if (!saving.current) {
      setPreventRemove(false);
      repeat();
    }
  });
  useEffect(() => { const subscription = BackHandler.addEventListener("hardwareBackPress", () => saving.current); return () => subscription.remove(); }, []);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; generation.current++; if (!saving.current && imageRef.current) void FileSystem.deleteAsync(imageRef.current, { idempotent: true }); if (pendingRef.current) void FileSystem.deleteAsync(pendingRef.current, { idempotent: true }); }; }, []);
  const [cameraReady, setCameraReady] = useState(false);
  const [taking, setTaking] = useState(false);
  const [aperture, setAperture] = useState("");
  const [speed, setSpeed] = useState("");
  const [note, setNote] = useState("");
  const [capturing, setCapturing] = useState(false);
  const [busy, setBusy] = useState(false);
  const refreshFilm = useCallback(async () => {
    const focus = focusGeneration.current;
    const query = ++queryGeneration.current;
    let roll: FilmRoll | null;
    let shots: Awaited<ReturnType<typeof getShotsForFilmRoll>>;
    try {
      [roll, shots] = await Promise.all([getFilmRoll(id), getShotsForFilmRoll(id)]);
    } catch (error) {
      if (mounted.current && focused.current && focus === focusGeneration.current && query === queryGeneration.current) { setLoadError(true); setLoaded(true); }
      throw error;
    }
    if (mounted.current && focused.current && focus === focusGeneration.current && query === queryGeneration.current) { setFilm(roll); setFrame(Math.max(0, ...shots.map(s => s.frame_number)) + 1); setLoadError(!roll); setLoaded(true); }
    return { roll, next: Math.max(0, ...shots.map(s => s.frame_number)) + 1 };
  }, [id]);
  useFocusEffect(useCallback(() => { refreshFilm().catch(() => {}); }, [refreshFilm]));
  async function openCamera() {
    if (saving.current || !film || !frame || busy || cameraBusy.current || !mounted.current || !focused.current) return;
    const operation = ++cameraOperation.current;
    cameraBusy.current = true;
    const token = focusGeneration.current;
    const active = () => mounted.current && focused.current && token === focusGeneration.current;
    setBusy(true);
    try {
      const { roll, next } = await refreshFilm();
      if (!active() || !roll || next > roll.total_frames) return;
      const permission = await Camera.getCameraPermissionsAsync();
      if (!active()) return;
      if (!permission.granted) {
        const current = await refreshFilm();
        if (!active() || !current.roll || current.next > current.roll.total_frames) return;
      }
      const result = permission.granted ? permission : await Camera.requestCameraPermissionsAsync();
      if (!active()) return;
      const { roll: latestFilm, next: latestNext } = await refreshFilm();
      if (!active()) return;
      if (!latestFilm || latestNext > latestFilm.total_frames) return;
      if (!result.granted) { Alert.alert("Camera access required", "Allow camera access to capture a reference image. You can try again or open Settings.", [{ text: "OK" }, ...(!result.canAskAgain ? [{ text: "Open Settings", onPress: () => { void Linking.openSettings(); } }] : [])]); return; }
      setCameraReady(false);
      setCapturing(true);
    } catch { if (active()) Alert.alert("Camera is not available on this device."); }
    finally { if (active()) void refreshFilm().catch(() => {}); if (cameraOperation.current === operation) { cameraBusy.current = false; if (active()) setBusy(false); } }
  }
  async function capture() {
    const token = generation.current;
    const focusToken = focusGeneration.current;
    if (saving.current || taking || !cameraReady) return;
    setTaking(true);
    let candidate: string | null = null;
    try { const photo = await camera.current?.takePictureAsync({ quality: 0.6 }); if (photo) {
      if (!FileSystem.documentDirectory) throw new Error("Storage unavailable");
      const uri = `${FileSystem.documentDirectory}${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
      candidate = uri;
      await FileSystem.copyAsync({ from: photo.uri, to: uri });
      await validateImage(uri);
      if (!mounted.current || !focused.current || focusToken !== focusGeneration.current || token !== generation.current) { await FileSystem.deleteAsync(uri, { idempotent: true }); return; }
      pendingRef.current = uri;
      setPendingImage(uri);
      candidate = null;
      setCapturing(false);
    } else { throw new Error("Capture failed"); } } catch { if (candidate) void FileSystem.deleteAsync(candidate, { idempotent: true }); if (mounted.current && focused.current && focusToken === focusGeneration.current && token === generation.current) Alert.alert("Camera is not available on this device."); } finally { if (mounted.current) { setTaking(false); if (focused.current && focusToken === focusGeneration.current) void refreshFilm().catch(() => {}); } }
  }
  async function save() {
    if (!film || !image || !previewReady || pendingRef.current || !apertures.includes(aperture) || !speeds.includes(speed) || !focused.current || saving.current || committedRef.current || cameraBusy.current || taking || capturing) return;
    setBusy(true);
    saving.current = true;
    let committed = false;
    try {
      const info = await FileSystem.getInfoAsync(image);
      if (!info.exists || info.isDirectory) {
        imageRef.current = null;
        setImage(null);
        Alert.alert("Reference photo is unavailable. Please take another photo.");
        return;
      }
      await validateImage(image);
      const { roll, next } = await refreshFilm();
      if (!roll || next > roll.total_frames || !focused.current) return;
      const shotId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await createShot({ id: shotId, film_roll_id: id, frame_number: next, aperture, shutter_speed: speed, note: note.trim() || null, created_at: new Date().toISOString(), reference_image_uri: image });
      committed = true;
      committedRef.current = true;
      imageRef.current = null;
      saving.current = false;
      if (mounted.current) { setBusy(false); }
      if (mounted.current) {
        try {
          disablePrevention();
          setPreventRemove(false);
          router.dismissTo({ pathname: "/film/[id]", params: { id } });
        } catch {
          saving.current = false;
          setBusy(false);
          Alert.alert("Shot saved, but unable to return to the film. Please go back.");
        }
      }
    } catch { if (mounted.current) { try { const shots = await getShotsForFilmRoll(id); const next = Math.max(0, ...shots.map(s => s.frame_number)) + 1; if (film && next > film.total_frames) setFrame(next); else Alert.alert("Unable to save shot."); } catch { Alert.alert("Unable to save shot."); } } } finally { if (!committed) saving.current = false; if (!mounted.current && imageRef.current) { void FileSystem.deleteAsync(imageRef.current, { idempotent: true }); imageRef.current = null; } if (mounted.current && !committed) setBusy(false); }
  }
  function confirmPreview() {
    if (pendingImage && pendingRef.current === pendingImage) {
      const previous = imageRef.current;
      imageRef.current = pendingImage;
      pendingRef.current = null;
      setImage(pendingImage);
      setPendingImage(null);
      setPreviewReady(true);
      if (previous) void FileSystem.deleteAsync(previous, { idempotent: true });
    } else if (imageRef.current === image) {
      setPreviewReady(true);
    }
  }

  function rejectPreview() {
    if (pendingImage && pendingRef.current === pendingImage) {
      pendingRef.current = null;
      setPendingImage(null);
      void FileSystem.deleteAsync(pendingImage, { idempotent: true });
      Alert.alert("Unable to load the new photo. Please try again.");
    } else if (image && imageRef.current === image) {
      imageRef.current = null;
      setPreviewReady(false);
      setImage(null);
      void FileSystem.deleteAsync(image, { idempotent: true });
      Alert.alert("Reference photo unavailable. Please take another photo.");
    }
  }

  function returnToFilm() {
    if (saving.current) return;
    disablePrevention();
    setPreventRemove(false);
    if (committedRef.current) router.replace({ pathname: "/film/[id]", params: { id } });
    else router.dismissTo({ pathname: "/film/[id]", params: { id } });
  }

  const heading = <Stack.Screen options={{ title: "Add Shot", gestureEnabled: false, headerBackVisible: !busy }} />;
  if (loadError || !loaded || !film || frame > film.total_frames) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={[ui.screen, ui.content]}>
        {heading}
        {loadError ? (
          <>
            <Text style={ui.error}>Film not found or unable to load.</Text>
            <ActionButton title="Back to Film List" disabled={busy} onPress={() => {
              if (!saving.current) router.replace("/");
            }} />
          </>
        ) : !loaded || !film ? (
          <Text style={ui.muted}>Loading film...</Text>
        ) : (
          <>
            <Text style={ui.sectionTitle}>Film completed</Text>
            <Text style={ui.muted}>All frames have been used.</Text>
            <ActionButton title="Back to Film" disabled={busy} onPress={returnToFilm} />
          </>
        )}
      </SafeAreaView>
    );
  }
  if (capturing) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={ui.screen}>
        <Stack.Screen options={{ title: "Camera", gestureEnabled: false }} />
        <CameraView
          ref={camera}
          style={styles.camera}
          onCameraReady={() => setCameraReady(true)}
          onMountError={() => { setCapturing(false); Alert.alert("Camera is not available on this device."); }}
        />
        <View style={[ui.content, ui.row]}>
          <View style={ui.grow}>
            <ActionButton variant="outline" title="Cancel" onPress={() => {
              generation.current++;
              setCameraReady(false);
              setCapturing(false);
              void refreshFilm().catch(() => {});
            }} />
          </View>
          <View style={ui.grow}><ActionButton title="Capture" disabled={!cameraReady || taking} onPress={capture} /></View>
        </View>
      </SafeAreaView>
    );
  }

  const preview = pendingImage ?? image;
  const formLocked = busy || taking || committedRef.current;
  const photoAction = (
    <ActionButton
      variant={preview ? "text" : "outline"}
      title={preview ? "Retake Photo" : "Take Reference Photo"}
      disabled={formLocked || !!pendingImage || !frame}
      onPress={openCamera}
    />
  );
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={ui.screen}>
      {heading}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[ui.content, ui.form]}
      >
        <Text accessibilityRole="header" style={ui.title}>Frame {frame || "…"}</Text>
        {preview ? (
          <View>
            <Image
              key={preview}
              source={{ uri: preview }}
              onLoad={confirmPreview}
              onError={rejectPreview}
              accessible
              accessibilityLabel="Reference photo preview"
              style={[ui.photo, styles.preview]}
            />
            {photoAction}
          </View>
        ) : (
          <View style={[ui.card, ui.placeholder, styles.photoPrompt]}>{photoAction}</View>
        )}
        <SettingPicker label="Aperture" options={apertures} value={aperture} onChange={setAperture} disabled={formLocked} />
        <SettingPicker label="Shutter Speed" options={speeds} value={speed} onChange={setSpeed} disabled={formLocked} />
        <View style={ui.field}>
          <Text style={ui.label}>Note (optional)</Text>
          <TextInput
            accessibilityLabel="Note (optional)"
            placeholder="Optional note"
            placeholderTextColor={colors.muted}
            value={note}
            onChangeText={setNote}
            editable={!formLocked}
            multiline
            style={[ui.input, styles.note]}
          />
        </View>
        <View style={ui.footer}>
          {committedRef.current ? (
            <ActionButton title="Return to Film" onPress={returnToFilm} />
          ) : (
            <ActionButton title="Save Shot"
              disabled={formLocked || !image || !previewReady || !!pendingImage || !aperture || !speed}
              onPress={save}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  camera: { flex: 1, backgroundColor: colors.ink },
  preview: { aspectRatio: 3 / 2 },
  photoPrompt: { minHeight: 150 },
  note: { minHeight: 76, textAlignVertical: "top" },
});
