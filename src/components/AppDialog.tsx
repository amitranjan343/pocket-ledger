import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import { useAppTheme } from "../theme/ThemeProvider";
import { PrimaryButton } from "./PrimaryButton";

type AppDialogAction = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
};

export const AppDialog = ({
  visible,
  title,
  message,
  onClose,
  actions,
}: {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
  actions: AppDialogAction[];
}) => {
  const { theme } = useAppTheme();

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose}>
          <BlurView
            intensity={100}
            tint={theme.isDark ? "dark" : "light"}
            style={StyleSheet.absoluteFillObject}
          />
        </Pressable>
        <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.colors.subtext }]}>{message}</Text>
          <View style={styles.actions}>
            {actions.map((action) => (
              <PrimaryButton
                key={action.label}
                title={action.label}
                variant={action.variant}
                onPress={action.onPress}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  card: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 4,
  },
});
