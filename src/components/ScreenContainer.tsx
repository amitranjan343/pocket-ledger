import React, { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../theme/ThemeProvider";

export const ScreenContainer = ({
  children,
  scrollable = true,
  includeTopInset = true,
  includeBottomInset = false,
}: {
  children: ReactNode;
  scrollable?: boolean;
  includeTopInset?: boolean;
  includeBottomInset?: boolean;
}) => {
  const { theme } = useAppTheme();
  const edges = [
    "left",
    "right",
    ...(includeTopInset ? (["top"] as const) : []),
    ...(includeBottomInset ? (["bottom"] as const) : []),
  ] as const;

  if (!scrollable) {
    return (
      <SafeAreaView edges={edges} style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.content, { backgroundColor: theme.colors.background }]}>{children}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={edges} style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { backgroundColor: theme.colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    padding: 18,
    gap: 16,
    flexGrow: 1,
  },
});
