import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionButton, colors, ui } from "../components/ui";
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

  if (!ready) {
    return (
      <SafeAreaView style={[ui.screen, ui.content, { justifyContent: "center" }]}>
        {error ? (
          <>
            <Text style={ui.error}>Unable to initialize the database.</Text>
            <ActionButton title="Retry" onPress={() => { setError(false); setAttempt(value => value + 1); }} />
          </>
        ) : <ActivityIndicator accessibilityLabel="Loading FilmNote" color={colors.brand} />}
      </SafeAreaView>
    );
  }
  return <Stack screenOptions={{
    contentStyle: { backgroundColor: colors.background },
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.brand,
    headerTitleStyle: { color: colors.ink },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: "minimal",
  }} />;
}
