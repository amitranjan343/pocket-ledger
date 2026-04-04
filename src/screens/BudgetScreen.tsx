import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { saveBudget } from "../store/budgetsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { formatCurrency, getCurrentMonthKey, getMonthLabel } from "../utils/date";
import { getBudgetProgress } from "../utils/finance";
import { PrimaryButton } from "../components/PrimaryButton";

export const BudgetScreen = () => {
  const dispatch = useAppDispatch();
  const { theme } = useAppTheme();
  const month = getCurrentMonthKey();
  const budgets = useAppSelector((state) => state.budgets.items);
  const transactions = useAppSelector((state) => state.transactions.items);
  const categories = useAppSelector((state) => state.categories.items);
  const progress = getBudgetProgress(budgets, transactions, categories, month);
  const visibleProgress = progress.filter((item) => !(item.limitAmount === 0 && item.spent === 0));
  const [limitAmount, setLimitAmount] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  const upsertBudget = async () => {
    if (!limitAmount || Number(limitAmount) <= 0) {
      Alert.alert("Enter a valid budget amount");
      return;
    }

    const existingBudget = budgets.find((budget) => budget.categoryId === selectedCategory && budget.month === month);

    await dispatch(
      saveBudget({
        id: existingBudget?.id,
        categoryId: selectedCategory,
        month,
        limitAmount: Number(limitAmount),
        warningThreshold: existingBudget?.warningThreshold ?? 0.8,
      }),
    );

    setLimitAmount("");
    setSelectedCategory(null);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Budgets</Text>
        <Text style={[styles.caption, { color: theme.colors.subtext }]}>
          Set monthly limits and keep an eye on overspending before it sneaks up.
        </Text>
      </View>

      <SectionCard title="Set budget" subtitle={getMonthLabel(month)}>
        <TextInput
          value={limitAmount}
          onChangeText={setLimitAmount}
          keyboardType="numeric"
          placeholder="Enter monthly budget"
          placeholderTextColor={theme.colors.subtext}
          style={[styles.input, { backgroundColor: theme.colors.mutedSurface, color: theme.colors.text }]}
        />
        <View style={styles.categoryRow}>
          {categories.map((category) => (
            <BudgetPill
              key={category.id}
              label={category.name}
              active={selectedCategory === category.id}
              onPress={() => setSelectedCategory(category.id)}
            />
          ))}
        </View>
        <PrimaryButton title="Save Budget" onPress={() => void upsertBudget()} />
      </SectionCard>

      <SectionCard title="Budget progress" subtitle="Remaining budget and threshold alerts">
        <View style={styles.progressList}>
          {visibleProgress.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: theme.colors.mutedSurface }]}>
              <Text style={[styles.emptyStateTitle, { color: theme.colors.text }]}>No budget progress yet</Text>
              <Text style={[styles.emptyStateText, { color: theme.colors.subtext }]}>
                Add a budget or start spending in a category to see your progress here.
              </Text>
            </View>
          ) : (
            visibleProgress.map((item) => {
            const alertColor =
              item.progress >= 1 ? theme.colors.danger : item.progress >= item.warningThreshold ? theme.colors.warning : theme.colors.success;

            return (
              <View key={item.id} style={[styles.progressCard, { backgroundColor: theme.colors.mutedSurface }]}>
                <View style={styles.progressHeader}>
                  <Text style={[styles.progressTitle, { color: theme.colors.text }]}>{item.categoryName}</Text>
                  <Text style={[styles.progressTitle, { color: alertColor }]}>{Math.round(item.progress * 100)}%</Text>
                </View>
                <View style={[styles.progressBar, { backgroundColor: theme.colors.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${item.progress > 0 ? Math.min(item.progress * 100, 100) : 0}%`,
                        backgroundColor: alertColor,
                      },
                    ]}
                  />
                </View>
                <View style={styles.progressHeader}>
                  <Text style={[styles.progressMeta, { color: theme.colors.subtext }]}>
                    Spent {formatCurrency(item.spent)} of {formatCurrency(item.limitAmount)}
                  </Text>
                  <Text style={[styles.progressMeta, { color: item.remaining < 0 ? theme.colors.danger : theme.colors.subtext }]}>
                    {item.remaining >= 0 ? `Left ${formatCurrency(item.remaining)}` : `Over ${formatCurrency(Math.abs(item.remaining))}`}
                  </Text>
                </View>
              </View>
            );
            })
          )}
        </View>
      </SectionCard>
    </ScreenContainer>
  );
};

const BudgetPill = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => {
  const { theme } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={[styles.pill, { backgroundColor: active ? theme.colors.primary : theme.colors.mutedSurface }]}>
      <Text style={{ color: active ? "#FFFFFF" : theme.colors.text, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  header: {
    gap: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
  },
  input: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
  },
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  progressList: {
    gap: 12,
  },
  progressCard: {
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  emptyState: {
    borderRadius: 18,
    padding: 18,
    gap: 6,
  },
  emptyStateTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  emptyStateText: {
    fontSize: 13,
    lineHeight: 19,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  progressTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  progressMeta: {
    fontSize: 12,
  },
  progressBar: {
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
});
