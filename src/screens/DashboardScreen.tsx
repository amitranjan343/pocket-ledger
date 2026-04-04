import React from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { PieChart } from "react-native-chart-kit";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { SummaryCard } from "../components/SummaryCard";
import { AppBanner } from "../components/AppBanner";
import { useAppSelector } from "../store/hooks";
import { selectIsDummyMode, selectIsReadOnlyMode, selectSelectedMonth } from "../store/settingsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { calculateExpenses, getCategoryBreakdown, calculateTotalBudgetLimit, getDashboardHighlights } from "../utils/finance";
import { formatCurrency, formatDisplayDate, getMonthLabel } from "../utils/date";
import { EmptyState } from "../components/EmptyState";

const chartWidth = Dimensions.get("window").width - 68;

export const DashboardScreen = () => {
  const { theme } = useAppTheme();
  const transactions = useAppSelector((state) => state.transactions.items);
  const categories = useAppSelector((state) => state.categories.items);
  const budgets = useAppSelector((state) => state.budgets.items);
  const monthKey = useAppSelector(selectSelectedMonth);
  const isReadOnly = useAppSelector(selectIsReadOnlyMode);
  const isDummyMode = useAppSelector(selectIsDummyMode);
  const totalExpenses = calculateExpenses(transactions, monthKey);
  const totalBudgetLimit = calculateTotalBudgetLimit(budgets, monthKey);
  const breakdown = getCategoryBreakdown(transactions, categories, monthKey);
  const highlights = getDashboardHighlights(transactions, categories, monthKey);
  const balance = totalBudgetLimit - totalExpenses.expenses;
  const highlightItems = [
    { label: "Net balance", value: formatCurrency(balance) },
    // { label: "Top category", value: breakdown[0]?.name ?? "None yet" },
    { label: "Top spending category", value: highlights.topSpendingCategory },
    { label: "Min spending category", value: highlights.minSpendingCategory },
    {
      label: "Max spending date",
      value: highlights.maxSpendingDate ? formatDisplayDate(highlights.maxSpendingDate) : "No expense data",
    },
    {
      label: "Max spending amount",
      value: highlights.maxSpendingAmount > 0 ? formatCurrency(highlights.maxSpendingAmount) : "No expense data",
    },
  ];

  return (
    <ScreenContainer>
      {isDummyMode ? <AppBanner label="Using Dummy Data. This view is backed by the synthetic test database." /> : null}
      {isReadOnly ? <AppBanner label={`Viewing ${getMonthLabel(monthKey)} data in read-only mode.`} /> : null}

      <View style={styles.hero}>
        <Text style={[styles.overline, { color: theme.colors.subtext }]}>Pocket Ledger</Text>
        <Text style={[styles.caption, { color: theme.colors.subtext }]}>
          {getMonthLabel(monthKey)} snapshot with live balance, trends, and category insights.
        </Text>
      </View>

      <View style={styles.summaryGrid}>
        <SummaryCard label="Total balance" value={formatCurrency(balance)} accent={theme.colors.primary} />
        <SummaryCard label="Budget limit" value={formatCurrency(totalBudgetLimit)} accent={theme.colors.success} />
        <SummaryCard label="Expenses" value={formatCurrency(totalExpenses.expenses)} accent={theme.colors.danger} />
        <SummaryCard label="Last 7 days" value={formatCurrency(totalExpenses.currentWeekExpenses)} />
      </View>

      <SectionCard title="Spending mix" subtitle={`${getMonthLabel(monthKey)} category split`}>
        {breakdown.length > 0 ? (
          <PieChart
            data={breakdown.map((item) => ({
              name: item.name,
              amount: item.total,
              color: item.color,
              legendFontColor: theme.colors.text,
              legendFontSize: 12,
            }))}
            width={chartWidth}
            height={220}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="10"
            chartConfig={{
              color: () => theme.colors.text,
              labelColor: () => theme.colors.text,
            }}
            hasLegend
          />
        ) : (
          <EmptyState title="No spending yet" description="Add an expense to see your category chart here." />
        )}
      </SectionCard>

      <SectionCard title="Highlights" subtitle={`Quick read for ${getMonthLabel(monthKey)}`}>
        {highlightItems.map((item) => (
          <View key={item.label} style={styles.highlightRow}>
            <Text style={[styles.highlightLabel, { color: theme.colors.subtext }]}>{item.label}</Text>
            <Text style={[styles.highlightValue, { color: theme.colors.text }]}>{item.value}</Text>
          </View>
        ))}
      </SectionCard>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  hero: {
    gap: 6,
  },
  overline: {
    fontSize: 28,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontWeight: "800",
  },
  heading: {
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 34,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  highlightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  highlightLabel: {
    fontSize: 14,
  },
  highlightValue: {
    fontSize: 15,
    fontWeight: "700",
  },
});
