import React from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { BarChart } from "react-native-chart-kit";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { EmptyState } from "../components/EmptyState";
import { AppBanner } from "../components/AppBanner";
import { useAppSelector } from "../store/hooks";
import { selectIsDummyMode, selectIsReadOnlyMode, selectSelectedMonth } from "../store/settingsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { formatCurrency, getMonthLabel } from "../utils/date";
import { calculateExpenses, getCategoryBreakdown, getWeeklyTrend, calculateTotalBudgetLimit } from "../utils/finance";

const chartWidth = Dimensions.get("window").width - 68;

export const ReportsScreen = () => {
  const { theme } = useAppTheme();
  const transactions = useAppSelector((state) => state.transactions.items);
  const categories = useAppSelector((state) => state.categories.items);
  const budgets = useAppSelector((state) => state.budgets.items);
  const month = useAppSelector(selectSelectedMonth);
  const isReadOnly = useAppSelector(selectIsReadOnlyMode);
  const isDummyMode = useAppSelector(selectIsDummyMode);
  const weeklyTrend = getWeeklyTrend(transactions, month, isReadOnly);
  const breakdown = getCategoryBreakdown(transactions, categories, month);
  const totalExpenses = calculateExpenses(transactions, month);
  const totalBudgetLimit = calculateTotalBudgetLimit(budgets, month);

  return (
    <ScreenContainer>
      {isDummyMode ? <AppBanner label="Using Dummy Data. These insights are generated from the synthetic test database." /> : null}
      {isReadOnly ? <AppBanner label={`Viewing ${getMonthLabel(month)} data in read-only mode.`} /> : null}

      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Reports & Insights</Text>
        <Text style={[styles.caption, { color: theme.colors.subtext }]}>
          Weekly movement, monthly spending, and category-heavy patterns at a glance.
        </Text>
      </View>

      <SectionCard title="Weekly trend" subtitle={`Last 7 days within ${getMonthLabel(month)}`}>
        {weeklyTrend.some((item) => item.total > 0) ? (
          <BarChart
            data={{
              labels: weeklyTrend.map((item) => item.label),
              datasets: [{ data: weeklyTrend.map((item) => item.total) }],
            }}
            width={chartWidth}
            height={220}
            fromZero
            yAxisLabel=""
            yAxisSuffix=""
            withInnerLines={false}
            showValuesOnTopOfBars
            verticalLabelRotation={isReadOnly ? 290 : 0}
            chartConfig={{
              backgroundGradientFrom: theme.colors.surface,
              backgroundGradientTo: theme.colors.surface,
              fillShadowGradient: theme.colors.secondary,
              fillShadowGradientOpacity: 1,
              decimalPlaces: 0,
              color: () => theme.colors.primary,
              labelColor: () => theme.colors.text,
            }}
            style={styles.chart}
          />
        ) : (
          <EmptyState title="No weekly data" description="Add some recent expenses to unlock the trend chart." />
        )}
      </SectionCard>

      <SectionCard title="Monthly summary" subtitle={getMonthLabel(month)}>
        <InsightRow label="Total budget" value={formatCurrency(totalBudgetLimit)} />
        <InsightRow label="Monthly expenses" value={formatCurrency(totalExpenses.expenses)} />
        <InsightRow label="Last 7 days" value={formatCurrency(totalExpenses.currentWeekExpenses)} />
        <InsightRow label="Total balance" value={formatCurrency(totalBudgetLimit - totalExpenses.expenses)} />
        <InsightRow label="Top category" value={breakdown[0]?.name ?? "No expense data"} />
      </SectionCard>

      <SectionCard title="Category-wise breakdown" subtitle={`Where your money went in ${getMonthLabel(month)}`}>
        {breakdown.length > 0 ? (
          breakdown.map((item) => (
            <View key={item.name} style={styles.categoryRow}>
              <View style={styles.categoryLabelWrap}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <Text style={[styles.categoryLabel, { color: theme.colors.text }]}>{item.name}</Text>
              </View>
              <Text style={[styles.categoryValue, { color: theme.colors.text }]}>{formatCurrency(item.total)}</Text>
            </View>
          ))
        ) : (
          <EmptyState title="Nothing to break down yet" description="Your spending categories will show up here once you log expenses." />
        )}
      </SectionCard>
    </ScreenContainer>
  );
};

const InsightRow = ({ label, value }: { label: string; value: string }) => {
  const { theme } = useAppTheme();
  return (
    <View style={styles.insightRow}>
      <Text style={[styles.insightLabel, { color: theme.colors.subtext }]}>{label}</Text>
      <Text style={[styles.insightValue, { color: theme.colors.text }]}>{value}</Text>
    </View>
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
  chart: {
    borderRadius: 16,
  },
  insightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  insightLabel: {
    fontSize: 14,
  },
  insightValue: {
    fontSize: 15,
    fontWeight: "700",
  },
  categoryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryLabelWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  categoryValue: {
    fontSize: 14,
    fontWeight: "700",
  },
});
