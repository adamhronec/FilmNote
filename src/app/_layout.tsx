import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Button, Text, View } from "react-native";
import { initializeDatabase } from "../database/database";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    initializeDatabase().then(
      () => { if (active) setReady(true); },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, [attempt]);

  if (error) return <View style={{ padding: 24, gap: 12 }}><Text>Unable to initialize the database.</Text><Button title="Retry" onPress={() => { setError(false); setAttempt(value => value + 1); }} /></View>;
  if (!ready) return <Text>Loading FilmNote...</Text>;
  return <Stack />;
}
