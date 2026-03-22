import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../theme/ThemeProvider";

export const SummaryCard = ({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) => {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Text style={[styles.label, { color: theme.colors.subtext }]}>{label}</Text>
      <Text style={[styles.value, { color: accent ?? theme.colors.text }]}>{value}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 8,
  },
  label: {
    fontSize: 13,
  },
  value: {
    fontSize: 22,
    fontWeight: "700",
  },
});
