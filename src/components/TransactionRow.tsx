import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Category, Transaction } from "../types";
import { useAppTheme } from "../theme/ThemeProvider";
import { formatCurrency, formatDisplayDate } from "../utils/date";

export const TransactionRow = ({
  transaction,
  category,
  onPress,
  disabled = false,
}: {
  transaction: Transaction;
  category?: Category;
  onPress: () => void;
  disabled?: boolean;
}) => {
  const { theme } = useAppTheme();
  const amountColor = transaction.type === "income" ? theme.colors.success : theme.colors.text;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.row,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          opacity: disabled ? 0.65 : 1,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: category?.color ?? theme.colors.mutedSurface }]}>
        <Ionicons name={(category?.icon as keyof typeof Ionicons.glyphMap) ?? "pricetag-outline"} size={18} color="#FFFFFF" />
      </View>
      <View style={styles.meta}>
        <Text style={[styles.category, { color: theme.colors.text }]}>{category?.name ?? "Category"}</Text>
        <Text style={[styles.notes, { color: theme.colors.subtext }]}>
          {transaction.notes || `${formatDisplayDate(transaction.date)} • ${transaction.type}`}
        </Text>
      </View>
      <View style={styles.amountWrap}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {transaction.type === "income" ? "+" : "-"}
          {formatCurrency(transaction.amount)}
        </Text>
        {/* <Text style={[styles.date, { color: theme.colors.subtext }]}>{formatDisplayDate(transaction.date)}</Text> */}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  meta: {
    flex: 1,
    gap: 4,
  },
  amountWrap: {
    alignItems: "flex-end",
    gap: 4,
  },
  category: {
    fontSize: 15,
    fontWeight: "700",
  },
  notes: {
    fontSize: 13,
  },
  amount: {
    fontSize: 15,
    fontWeight: "700",
  },
  date: {
    fontSize: 12,
  },
});
