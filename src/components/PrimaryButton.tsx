import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useAppTheme } from "../theme/ThemeProvider";

export const PrimaryButton = ({
  title,
  onPress,
  variant = "primary",
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
}) => {
  const { theme } = useAppTheme();
  const backgroundColor =
    variant === "secondary"
      ? theme.colors.mutedSurface
      : variant === "danger"
        ? theme.colors.danger
        : theme.colors.primary;
  const textColor = variant === "secondary" ? theme.colors.text : "#FFFFFF";

  return (
    <Pressable disabled={disabled} onPress={onPress} style={[styles.button, { backgroundColor, opacity: disabled ? 0.5 : 1 }]}>
      <Text style={[styles.text, { color: textColor }]}>{title}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
  },
  text: {
    fontSize: 15,
    fontWeight: "700",
  },
});
