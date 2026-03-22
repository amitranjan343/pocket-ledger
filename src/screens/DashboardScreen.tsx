import React from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { PieChart } from "react-native-chart-kit";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { SummaryCard } from "../components/SummaryCard";
import { useAppSelector } from "../store/hooks";
import { useAppTheme } from "../theme/ThemeProvider";
import { calculateTotals, getCategoryBreakdown, getMonthlyExpenseTotal } from "../utils/finance";
import { formatCurrency, getCurrentMonthKey, getMonthLabel } from "../utils/date";
import { EmptyState } from "../components/EmptyState";

const chartWidth = Dimensions.get("window").width - 68;

export const DashboardScreen = () => {
  const { theme } = useAppTheme();
  const transactions = useAppSelector((state) => state.transactions.items);
  const categories = useAppSelector((state) => state.categories.items);
  const monthKey = getCurrentMonthKey();
  const totals = calculateTotals(transactions);
  const currentMonthExpenses = getMonthlyExpenseTotal(transactions, monthKey);
  const breakdown = getCategoryBreakdown(transactions, categories, monthKey);

  return (
    <ScreenContainer>
      <View style={styles.hero}>
        <Text style={[styles.overline, { color: theme.colors.subtext }]}>PocketLedger</Text>
        <Text style={[styles.heading, { color: theme.colors.text }]}>Your money, clearly organized.</Text>
        <Text style={[styles.caption, { color: theme.colors.subtext }]}>
          {getMonthLabel(monthKey)} snapshot with live balance, trends, and category insights.
        </Text>
      </View>

      <View style={styles.summaryGrid}>
        <SummaryCard label="Total balance" value={formatCurrency(totals.balance)} accent={theme.colors.primary} />
        <SummaryCard label="Income" value={formatCurrency(totals.income)} accent={theme.colors.success} />
        <SummaryCard label="Expenses" value={formatCurrency(totals.expenses)} accent={theme.colors.danger} />
        <SummaryCard label="This month" value={formatCurrency(currentMonthExpenses)} />
      </View>

      <SectionCard title="Spending mix" subtitle="Current month category split">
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

      <SectionCard title="Highlights" subtitle="Quick read on your current position">
        <View style={styles.highlightRow}>
          <Text style={[styles.highlightLabel, { color: theme.colors.subtext }]}>Net balance</Text>
          <Text style={[styles.highlightValue, { color: theme.colors.text }]}>{formatCurrency(totals.balance)}</Text>
        </View>
        <View style={styles.highlightRow}>
          <Text style={[styles.highlightLabel, { color: theme.colors.subtext }]}>Income to expense ratio</Text>
          <Text style={[styles.highlightValue, { color: theme.colors.text }]}>
            {totals.expenses === 0 ? "Healthy" : `${(totals.income / totals.expenses).toFixed(1)}x`}
          </Text>
        </View>
        <View style={styles.highlightRow}>
          <Text style={[styles.highlightLabel, { color: theme.colors.subtext }]}>Top category</Text>
          <Text style={[styles.highlightValue, { color: theme.colors.text }]}>{breakdown[0]?.name ?? "None yet"}</Text>
        </View>
      </SectionCard>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  hero: {
    gap: 6,
  },
  overline: {
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1.2,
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
