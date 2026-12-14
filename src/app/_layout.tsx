import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Text } from "react-native";
import { initializeDatabase } from "../database/database";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    initializeDatabase().then(
      () => { if (active) setReady(true); },
      () => { if (active) setError(true); },
    );
    return () => { active = false; };
  }, []);

  if (error) return <Text>Unable to initialize the database.</Text>;
  if (!ready) return null;
  return <Stack />;
}
