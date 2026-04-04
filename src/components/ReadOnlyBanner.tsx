import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeProvider";

export const ReadOnlyBanner = ({ label }: { label: string }) => {
  const { theme } = useAppTheme();

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.colors.warning + "1A",
          borderColor: theme.colors.warning + "55",
        },
      ]}
    >
      <Ionicons name="eye-outline" size={18} color={theme.colors.warning} />
      <Text style={[styles.text, { color: theme.colors.text }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  text: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
});
