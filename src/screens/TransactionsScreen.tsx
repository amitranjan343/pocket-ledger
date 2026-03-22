import React from "react";
import { StyleSheet, Text, Pressable, View } from "react-native";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { ScreenContainer } from "../components/ScreenContainer";
import { PrimaryButton } from "../components/PrimaryButton";
import { TransactionRow } from "../components/TransactionRow";
import { EmptyState } from "../components/EmptyState";
import { RootStackParamList, TabParamList } from "../navigation/AppNavigator";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { selectFilteredTransactions, setFilters } from "../store/transactionsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { getCurrentMonthKey } from "../utils/date";
import { CompositeScreenProps } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "Transactions">,
  NativeStackScreenProps<RootStackParamList>
>;

export const TransactionsScreen = ({ navigation }: Props) => {
  const dispatch = useAppDispatch();
  const { theme } = useAppTheme();
  const transactions = useAppSelector(selectFilteredTransactions);
  const categories = useAppSelector((state) => state.categories.items);
  const filters = useAppSelector((state) => state.transactions.filters);

  const months = ["all", getCurrentMonthKey()];

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Transactions</Text>
          <Text style={[styles.caption, { color: theme.colors.subtext }]}>Track, filter, edit, and remove income or expenses.</Text>
        </View>
        <PrimaryButton title="Add" onPress={() => navigation.navigate("TransactionEditor")} />
      </View>

      <View style={styles.filters}>
        <FilterPill
          label={filters.type === "all" ? "All types" : filters.type}
          onPress={() =>
            dispatch(setFilters({ type: filters.type === "all" ? "expense" : filters.type === "expense" ? "income" : "all" }))
          }
        />
        <FilterPill
          label={
            filters.categoryId === "all"
              ? "All categories"
              : categories.find((category) => category.id === filters.categoryId)?.name ?? "Category"
          }
          onPress={() => {
            const currentIndex = categories.findIndex((category) => category.id === filters.categoryId);
            const nextCategory = filters.categoryId === "all" ? categories[0] : categories[currentIndex + 1];
            dispatch(setFilters({ categoryId: nextCategory?.id ?? "all" }));
          }}
        />
        <FilterPill
          label={filters.month === "all" ? "All months" : "This month"}
          onPress={() => dispatch(setFilters({ month: months[(months.indexOf(filters.month) + 1) % months.length] }))}
        />
      </View>

      <View style={styles.list}>
        {transactions.length > 0 ? (
          transactions.map((transaction) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              category={categories.find((category) => category.id === transaction.categoryId)}
              onPress={() => navigation.navigate("TransactionEditor", { transaction })}
            />
          ))
        ) : (
          <EmptyState title="No matching transactions" description="Try adjusting the filters or add a new entry." />
        )}
      </View>
    </ScreenContainer>
  );
};

const FilterPill = ({ label, onPress }: { label: string; onPress: () => void }) => {
  const { theme } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={[styles.filterPill, { backgroundColor: theme.colors.mutedSurface }]}>
      <Text style={{ color: theme.colors.text, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  titleWrap: {
    flex: 1,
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
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  list: {
    gap: 12,
  },
});
