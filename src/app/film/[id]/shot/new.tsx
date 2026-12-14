import { Stack } from "expo-router";
import { Text, View } from "react-native";

export default function AddShotPlaceholder() {
  return <View style={{ flex: 1, padding: 20 }}>
    <Stack.Screen options={{ title: "Add Shot" }} />
    <Text>Adding shots is not available yet.</Text>
  </View>;
}
