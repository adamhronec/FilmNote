import { Camera, CameraView } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { usePreventRemove } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, BackHandler, Button, Image, ScrollView, Text, TextInput, View } from "react-native";
import { createShot, getFilmRoll, getShotsForFilmRoll } from "../../../../database/database";
import type { FilmRoll } from "../../../../types/FilmRoll";

const apertures = ["f/1.4", "f/2", "f/2.8", "f/4", "f/5.6", "f/8", "f/11", "f/16", "f/22"];
const speeds = ["1s", "1/2", "1/4", "1/8", "1/15", "1/30", "1/60", "1/125", "1/250", "1/500", "1/1000"];
export default function AddShot() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const camera = useRef<CameraView>(null);
  const cameraOperation = useRef(0);
  const cameraBusy = useRef(false);
  const [film, setFilm] = useState<FilmRoll | null>(null);
  const [frame, setFrame] = useState(0);
  const [image, setImage] = useState<string | null>(null);
  const imageRef = useRef<string | null>(null);
  const mounted = useRef(true);
  const generation = useRef(0);
  const focusGeneration = useRef(0);
  const focused = useRef(false);
  useFocusEffect(useCallback(() => { focused.current = true; return () => { focused.current = false; focusGeneration.current++; cameraOperation.current++; cameraBusy.current = false; if (!saving.current) setBusy(false); }; }, []));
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
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; generation.current++; if (!saving.current && imageRef.current) void FileSystem.deleteAsync(imageRef.current, { idempotent: true }); }; }, []);
  const [cameraReady, setCameraReady] = useState(false);
  const [taking, setTaking] = useState(false);
  const [aperture, setAperture] = useState("");
  const [speed, setSpeed] = useState("");
  const [note, setNote] = useState("");
  const [capturing, setCapturing] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { Promise.all([getFilmRoll(id), getShotsForFilmRoll(id)]).then(([roll, shots]) => { setFilm(roll); setFrame(Math.max(0, ...shots.map(s => s.frame_number)) + 1); }).catch(() => Alert.alert("Unable to load film.")); }, [id]);
  async function openCamera() {
    if (saving.current || !film || !frame || busy || cameraBusy.current || !mounted.current || !focused.current) return;
    const operation = ++cameraOperation.current;
    cameraBusy.current = true;
    const token = focusGeneration.current;
    const active = () => mounted.current && focused.current && token === focusGeneration.current;
    setBusy(true);
    try {
      const shots = await getShotsForFilmRoll(id);
      if (!active()) return;
      const next = Math.max(0, ...shots.map(s => s.frame_number)) + 1;
      setFrame(next);
      if (next > film.total_frames || !active()) return;
      const permission = await Camera.getCameraPermissionsAsync();
      if (!active()) return;
      const result = permission.granted ? permission : await Camera.requestCameraPermissionsAsync();
      if (!active()) return;
      const [latestFilm, latestShots] = await Promise.all([getFilmRoll(id), getShotsForFilmRoll(id)]);
      if (!active()) return;
      const latestNext = Math.max(0, ...latestShots.map(s => s.frame_number)) + 1;
      setFilm(latestFilm);
      setFrame(latestNext);
      if (!latestFilm || latestNext > latestFilm.total_frames) return;
      if (!result.granted) { Alert.alert("Camera access is required to capture a reference image."); return; }
      setCameraReady(false);
      setCapturing(true);
    } catch { if (active()) Alert.alert("Camera is not available on this device."); }
    finally { if (cameraOperation.current === operation) { cameraBusy.current = false; if (active()) setBusy(false); } }
  }
  async function capture() {
    const token = generation.current;
    if (saving.current || taking || !cameraReady) return;
    setTaking(true);
    try { const photo = await camera.current?.takePictureAsync({ quality: 0.6 }); if (photo) {
      if (!FileSystem.documentDirectory) throw new Error("Storage unavailable");
      const uri = `${FileSystem.documentDirectory}${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
      await FileSystem.copyAsync({ from: photo.uri, to: uri });
      if (!mounted.current || token !== generation.current) { await FileSystem.deleteAsync(uri, { idempotent: true }); return; }
      const previous = imageRef.current;
      imageRef.current = uri;
      setImage(uri);
      setCapturing(false);
      if (previous) void FileSystem.deleteAsync(previous, { idempotent: true });
    } } catch { if (mounted.current && token === generation.current) Alert.alert("Camera is not available on this device."); } finally { if (mounted.current) setTaking(false); }
  }
  async function save() {
    if (!film || !image || !aperture || !speed || saving.current || committedRef.current || cameraBusy.current || taking || capturing) return;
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
      const shots = await getShotsForFilmRoll(id);
      const next = Math.max(0, ...shots.map(s => s.frame_number)) + 1;
      if (next > film.total_frames) { setFrame(next); return; }
      const shotId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await createShot({ id: shotId, film_roll_id: id, frame_number: next, aperture, shutter_speed: speed, note: note.trim() || null, created_at: new Date().toISOString(), reference_image_uri: image });
      committed = true;
      committedRef.current = true;
      imageRef.current = null;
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
  if (film && frame > film.total_frames) return <View style={{ padding: 20, gap: 12 }}><Stack.Screen options={{ title: "Add Shot", gestureEnabled: false, headerBackVisible: !busy }} /><Text>Film completed – all frames have been used.</Text><Button title="Back to Film" onPress={() => { disablePrevention(); setPreventRemove(false); router.dismissTo({ pathname: "/film/[id]", params: { id } }); }} /></View>;
  if (capturing) return <View style={{ flex: 1 }}><Stack.Screen options={{ title: "Camera", gestureEnabled: false }} /><CameraView ref={camera} style={{ flex: 1 }} onCameraReady={() => setCameraReady(true)} onMountError={() => { setCapturing(false); Alert.alert("Camera is not available on this device."); }} /><Button title="Capture" disabled={!cameraReady || taking} onPress={capture} /><Button title="Cancel" onPress={() => { generation.current++; setCameraReady(false); setCapturing(false); }} /></View>;
  return <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}><Stack.Screen options={{ title: "Add Shot", gestureEnabled: false, headerBackVisible: !busy }} /><Text style={{ fontSize: 22, fontWeight: "600" }}>Frame {frame || "…"}</Text>{image && <Image source={{ uri: image }} accessibilityLabel="Reference photo preview" style={{ width: "100%", height: 240 }} />}<Button title={image ? "Retake Photo" : "Take Reference Photo"} disabled={busy || !film || !frame} onPress={openCamera} /><Text>Aperture: {aperture || "Select"}</Text><View style={{ flexDirection: "row", flexWrap: "wrap" }}>{apertures.map(v => <Button key={v} title={v === aperture ? `✓ ${v}` : v} onPress={() => setAperture(v)} />)}</View><Text>Shutter Speed: {speed || "Select"}</Text><View style={{ flexDirection: "row", flexWrap: "wrap" }}>{speeds.map(v => <Button key={v} title={v === speed ? `✓ ${v}` : v} onPress={() => setSpeed(v)} />)}</View><Text>Note (optional)</Text><TextInput accessibilityLabel="Note (optional)" placeholder="Optional note" value={note} onChangeText={setNote} multiline style={{ borderWidth: 1, borderColor: "#888", borderRadius: 4, padding: 12, minHeight: 80, textAlignVertical: "top" }} /><Button title="Save Shot" disabled={!image || !aperture || !speed || !film || frame > film.total_frames || busy || committedRef.current} onPress={save} /></ScrollView>;
}
