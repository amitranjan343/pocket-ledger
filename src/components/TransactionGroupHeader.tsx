import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../theme/ThemeProvider";
import { formatCurrency } from "../utils/date";

export const TransactionGroupHeader = memo(({ title, amount }: { title: string; amount: number }) => {
  const { theme } = useAppTheme();

  return (
    <View style={styles.groupHeader}>
      <Text style={[styles.groupTitle, { color: theme.colors.subtext }]}>{title}</Text>
      <Text style={[styles.groupTitle, { color: theme.colors.primary }]}>{formatCurrency(amount)}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
});
