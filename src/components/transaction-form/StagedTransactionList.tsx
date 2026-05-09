import React, { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Category, TransactionEntryFormValues } from "../../types";
import { useAppTheme } from "../../theme/ThemeProvider";

interface StagedTransactionListProps {
  entries: TransactionEntryFormValues[];
  categoryById: Record<number, Category>;
  onRemoveEntry: (index: number) => void;
}

export const StagedTransactionList = memo(({ entries, categoryById, onRemoveEntry }: StagedTransactionListProps) => {
  const { theme } = useAppTheme();

  if (entries.length === 0) {
    return null;
  }

  return (
    <View style={styles.stagedWrap}>
      <Text style={[styles.stagedTitle, { color: theme.colors.text }]}>Staged transactions ({entries.length})</Text>
      <View style={styles.stagedList}>
        {entries.map((entry, index) => {
          const category = entry.categoryId ? categoryById[entry.categoryId] : undefined;

          return (
            <View
              key={`transaction-entry-${index}`}
              style={[
                styles.stagedChip,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.stagedChipAccentWrap}>
                <View
                  style={[
                    styles.stagedChipAccent,
                    { backgroundColor: category?.color ?? theme.colors.primary },
                  ]}
                />
              </View>
              <View style={styles.stagedChipContent}>
                <Text style={[styles.stagedChipLine, { color: theme.colors.text }]}>
                  {entry.date}  |  {category?.name ?? "Category"}  |  Rs. {entry.amount}
                </Text>
                {entry.notes ? (
                  <Text numberOfLines={1} style={[styles.stagedChipNotes, { color: theme.colors.subtext }]}>
                    {entry.notes}
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => onRemoveEntry(index)} style={styles.stagedChipRemove}>
                <Ionicons name="close-circle" size={20} color={theme.colors.danger} />
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  stagedWrap: {
    gap: 10,
  },
  stagedTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  stagedList: {
    gap: 10,
  },
  stagedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  stagedChipAccentWrap: {
    justifyContent: "center",
  },
  stagedChipAccent: {
    width: 6,
    height: 34,
    borderRadius: 999,
  },
  stagedChipContent: {
    flex: 1,
    gap: 2,
  },
  stagedChipLine: {
    fontSize: 13,
    fontWeight: "700",
  },
  stagedChipNotes: {
    fontSize: 13,
    lineHeight: 18,
  },
  stagedChipRemove: {
    alignItems: "center",
    justifyContent: "center",
  },
});
