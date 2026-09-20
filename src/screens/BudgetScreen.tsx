import React, { useCallback, useState } from "react";
import { CompositeScreenProps } from "@react-navigation/native";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BudgetCategoryTransactionsModal } from "../components/BudgetCategoryTransactionsModal";
import { EmptyState } from "../components/EmptyState";
import { PrimaryButton } from "../components/PrimaryButton";
import { AppBanner } from "../components/AppBanner";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { RootStackParamList, TabParamList } from "../navigation/AppNavigator";
import { useAppSelector } from "../store/hooks";
import { selectIsDummyMode, selectIsReadOnlyMode, selectSelectedMonth } from "../store/settingsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { Transaction } from "../types";
import { formatCurrency, getMonthLabel } from "../utils/date";
import { getBudgetProgress } from "../utils/finance";

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "Budgets">,
  NativeStackScreenProps<RootStackParamList>
>;

type SelectedProgress = {
  categoryId: number | null;
  categoryName: string;
};

export const BudgetScreen = ({ navigation }: Props) => {
  const { theme } = useAppTheme();
  const month = useAppSelector(selectSelectedMonth);
  const isReadOnly = useAppSelector(selectIsReadOnlyMode);
  const isDummyMode = useAppSelector(selectIsDummyMode);
  const budgets = useAppSelector((state) => state.budgets.items);
  const transactions = useAppSelector((state) => state.transactions.items);
  const categories = useAppSelector((state) => state.categories.items);
  const progress = getBudgetProgress(budgets, transactions, categories, month);
  const visibleProgress = progress.filter((item) => !(item.limitAmount === 0 && item.spent === 0));
  const monthlyBudgets = budgets.filter((budget) => budget.month === month && budget.categoryId !== null);
  const budgetActionLabel = monthlyBudgets.length > 0 ? "Modify Budget" : "Create Budget";
  const [selectedProgress, setSelectedProgress] = useState<SelectedProgress | null>(null);

  const closeCategoryModal = useCallback(() => setSelectedProgress(null), []);
  const handlePressTransaction = useCallback(
    (transaction: Transaction) => {
      closeCategoryModal();
      navigation.navigate("TransactionEditor", { transaction });
    },
    [closeCategoryModal, navigation],
  );

  return (
    <>
      <ScreenContainer>
        {isDummyMode ? <AppBanner label="Using Dummy Data. Budget edits remain isolated from your real data." /> : null}
        {isReadOnly ? <AppBanner label={`Viewing ${getMonthLabel(month)} budgets in read-only mode.`} /> : null}

        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Budgets</Text>
          <Text style={[styles.caption, { color: theme.colors.subtext }]}>
            Set monthly limits and keep an eye on overspending before it sneaks up.
          </Text>
        </View>

        <SectionCard title="Budget progress" subtitle="Remaining budget and threshold alerts">
          <View style={styles.progressList}>
            {visibleProgress.length === 0 ? (
              <EmptyState
                title="No budget progress yet"
                description="Create this month's budget or start spending in a category to see progress here."
              />
            ) : (
              visibleProgress.map((item) => {
                const alertColor =
                  item.progress >= 1 ? theme.colors.danger : item.progress >= item.warningThreshold ? theme.colors.warning : theme.colors.success;

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setSelectedProgress({ categoryId: item.categoryId, categoryName: item.categoryName })}
                    style={[styles.progressCard, { backgroundColor: theme.colors.mutedSurface }]}
                  >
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
                  </Pressable>
                );
              })
            )}
          </View>
        </SectionCard>

        <SectionCard title="Monthly budget" subtitle={getMonthLabel(month)}>
          <Text style={[styles.actionCopy, { color: theme.colors.subtext }]}>
            {isReadOnly
              ? "Historical budgets stay immutable here. Switch back to the current month in Settings to make changes."
              : monthlyBudgets.length > 0
                ? "You already have a budget for this month. Review and update category amounts in the editor."
                : "Create one monthly budget and split it across categories for the current month."}
          </Text>
          <PrimaryButton
            title={budgetActionLabel}
            onPress={() => navigation.navigate("BudgetEditor", { mode: monthlyBudgets.length > 0 ? "modify" : "create" })}
            disabled={isReadOnly}
          />
        </SectionCard>
      </ScreenContainer>

      {selectedProgress ? (
        <BudgetCategoryTransactionsModal
          visible
          categoryId={selectedProgress.categoryId}
          categoryName={selectedProgress.categoryName}
          onClose={closeCategoryModal}
          onPressTransaction={handlePressTransaction}
        />
      ) : null}
    </>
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
  progressList: {
    gap: 12,
  },
  progressCard: {
    borderRadius: 18,
    padding: 14,
    gap: 12,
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
  actionCopy: {
    fontSize: 14,
    lineHeight: 20,
  },
});
