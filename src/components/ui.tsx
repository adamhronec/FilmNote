import { useState, type ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export const colors = {
  background: "#F7F4ED",
  surface: "#FCFAF5",
  ink: "#22231F",
  muted: "#57594F",
  brand: "#2F513F",
  selected: "#E3EBE0",
  border: "#D8D4CA",
  disabled: "#E6E2D9",
  danger: "#8C382D",
};

type ButtonProps = ComponentProps<typeof Pressable> & {
  title: string;
  variant?: "primary" | "text" | "outline";
};

export function ActionButton({ title, variant = "primary", disabled, ...props }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        controls.button,
        variant === "primary" && controls.primary,
        variant === "outline" && controls.outline,
        disabled && variant !== "text" && controls.disabled,
        pressed && controls.pressed,
      ]}
      {...props}
    >
      <Text style={[
        controls.buttonText,
        variant === "primary" && controls.primaryText,
        disabled && ui.muted,
      ]}>{title}</Text>
    </Pressable>
  );
}

export function FrameProgress({ used, total }: { used: number; total: number }) {
  const percent = total > 0 ? Math.min(100, Math.max(0, used / total * 100)) : 0;
  return (
    <View accessible={false} style={controls.track}>
      <View style={[controls.progress, { width: `${percent}%` }]} />
    </View>
  );
}

export function FilmIcon() {
  return (
    <View accessible={false} style={controls.iconTile}>
      <View style={controls.filmCap} />
      <View style={controls.filmBody}><View style={controls.filmLabel} /></View>
      <View style={controls.filmCap} />
    </View>
  );
}

export function ChoiceGroup<T extends string | number>({
  label, options, value, onChange, disabled,
}: {
  label: string;
  options: readonly T[];
  value: T | "";
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <View style={controls.choices}>
      {options.map(option => {
        const selected = value === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={`${label}: ${option}`}
            accessibilityState={{ checked: selected, disabled: !!disabled }}
            disabled={disabled}
            onPress={() => onChange(option)}
            style={({ pressed }) => [
              controls.choice,
              selected && controls.choiceSelected,
              pressed && controls.pressed,
            ]}
          >
            <Text style={[ui.label, selected && controls.choiceText]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SettingPicker({
  label, options, value, onChange, disabled,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={ui.field}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || "Select"}`}
        accessibilityState={{ expanded, disabled }}
        disabled={disabled}
        onPress={() => setExpanded(current => !current)}
        style={({ pressed }) => [ui.card, controls.setting, pressed && controls.pressed]}
      >
        <Text style={[ui.label, ui.grow]}>{label}</Text>
        <Text style={value ? ui.label : ui.muted}>{value || "Select"}</Text>
        <Text accessible={false} style={ui.chevron}>{expanded ? "⌄" : "›"}</Text>
      </Pressable>
      {expanded && (
        <ChoiceGroup label={label} options={options} value={value} disabled={disabled} onChange={option => {
          onChange(option);
          setExpanded(false);
        }} />
      )}
    </View>
  );
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, gap: 16 },
  form: { flexGrow: 1 },
  footer: { marginTop: "auto", paddingTop: 12 },
  title: { color: colors.ink, fontSize: 34, fontWeight: "800", letterSpacing: -0.8 },
  sectionTitle: { color: colors.ink, fontSize: 22, fontWeight: "700" },
  label: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  body: { color: colors.ink, fontSize: 16 },
  muted: { color: colors.muted, fontSize: 15 },
  error: { color: colors.danger, fontSize: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  field: { gap: 8 },
  input: {
    backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 50,
    color: colors.ink, fontSize: 17,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1, minWidth: 0 },
  chevron: { color: colors.brand, fontSize: 26 },
  pressed: { opacity: 0.75 },
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: 16, backgroundColor: colors.disabled },
  placeholder: { justifyContent: "center", alignItems: "center", padding: 16 },
});

const controls = StyleSheet.create({
  button: {
    minHeight: 50, borderRadius: 14, alignItems: "center", justifyContent: "center",
    paddingVertical: 12, paddingHorizontal: 16,
  },
  primary: { backgroundColor: colors.brand },
  outline: { borderWidth: 1, borderColor: colors.brand, backgroundColor: colors.surface },
  disabled: { backgroundColor: colors.disabled, borderColor: colors.border },
  buttonText: { color: colors.brand, fontSize: 17, fontWeight: "700", textAlign: "center" },
  primaryText: { color: "#FFFFFF" },
  pressed: { opacity: 0.8 },
  track: { height: 7, backgroundColor: colors.disabled, borderRadius: 8, overflow: "hidden" },
  progress: { backgroundColor: colors.brand, height: "100%", borderRadius: 8 },
  iconTile: { width: 48, height: 54, borderRadius: 12, backgroundColor: colors.selected, justifyContent: "center", alignItems: "center" },
  filmCap: { width: 23, height: 4, borderRadius: 2, backgroundColor: colors.brand },
  filmBody: { width: 19, height: 22, backgroundColor: colors.brand, justifyContent: "center", alignItems: "center" },
  filmLabel: { width: 14, height: 12, borderRadius: 2, backgroundColor: colors.surface },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: {
    minWidth: 58, minHeight: 44, alignItems: "center", justifyContent: "center",
    paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surface,
  },
  choiceSelected: { backgroundColor: colors.selected, borderColor: colors.brand },
  choiceText: { color: colors.brand, fontWeight: "800" },
  setting: {
    minHeight: 54, flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 8,
  },
});
