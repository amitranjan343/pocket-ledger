import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, ListRenderItem, Pressable, StyleSheet, Text, View } from "react-native";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { CompositeScreenProps } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { EmptyState } from "../components/EmptyState";
import { AppBanner } from "../components/AppBanner";
import { PrimaryButton } from "../components/PrimaryButton";
import { ScreenContainer } from "../components/ScreenContainer";
import { TransactionRow } from "../components/TransactionRow";
import { TransactionsFilterDrawer } from "../components/TransactionsFilterDrawer";
import { RootStackParamList, TabParamList } from "../navigation/AppNavigator";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { selectFilteredTransactions, setFilters } from "../store/transactionsSlice";
import { selectIsDummyMode, selectIsReadOnlyMode, selectSelectedMonth } from "../store/settingsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { Category, TransactionType } from "../types";
import { formatCurrency, getMonthLabel } from "../utils/date";
import {
  buildTransactionListItems,
  deriveAvailableFilterCategories,
  getSelectedTransactionTypes,
  toggleCategoryFilter,
  toggleTypeFilter,
  TransactionListItem,
} from "./transactionsScreenHelpers";

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "Transactions">,
  NativeStackScreenProps<RootStackParamList>
>;

export const TransactionsScreen = ({ navigation }: Props) => {
  const dispatch = useAppDispatch();
  const { theme } = useAppTheme();
  const transactions = useAppSelector(selectFilteredTransactions);
  const allTransactions = useAppSelector((state) => state.transactions.items);
  const categories = useAppSelector((state) => state.categories.items);
  const filters = useAppSelector((state) => state.transactions.filters);
  const month = useAppSelector(selectSelectedMonth);
  const isReadOnly = useAppSelector(selectIsReadOnlyMode);
  const isDummyMode = useAppSelector(selectIsDummyMode);
  const [drawerVisible, setDrawerVisible] = useState(false);

  const categoryById = useMemo(
    () => Object.fromEntries(categories.map((category) => [category.id, category])) as Record<number, Category>,
    [categories],
  );
  const selectedTypes = useMemo(() => getSelectedTransactionTypes(filters.type), [filters.type]);
  const selectedCategoryIds = filters.categoryIds;
  const availableFilterCategories = useMemo(
    () =>
      deriveAvailableFilterCategories({
        allTransactions,
        categories,
        month,
        typeFilter: filters.type,
      }),
    [allTransactions, categories, filters.type, month],
  );
  const transactionItems = useMemo(() => buildTransactionListItems(transactions), [transactions]);
  const availableCategoryIds = useMemo(
    () => availableFilterCategories.map((category) => category.id),
    [availableFilterCategories],
  );

  useEffect(() => {
    if (selectedCategoryIds.length === 0) {
      return;
    }

    const availableCategoryIdSet = new Set(availableCategoryIds);
    const nextCategoryIds = selectedCategoryIds.filter((categoryId) => availableCategoryIdSet.has(categoryId));

    if (nextCategoryIds.length !== selectedCategoryIds.length) {
      dispatch(setFilters({ categoryIds: nextCategoryIds }));
    }
  }, [availableCategoryIds, dispatch, selectedCategoryIds]);

  const openDrawer = useCallback(() => setDrawerVisible(true), []);
  const closeDrawer = useCallback(() => setDrawerVisible(false), []);
  const handleAdd = useCallback(() => navigation.navigate("TransactionEditor"), [navigation]);
  const handleOpenTransaction = useCallback(
    (transactionItem: TransactionListItem & { type: "transaction" }) => {
      if (isReadOnly) {
        return;
      }

      navigation.navigate("TransactionEditor", { transaction: transactionItem.transaction });
    },
    [isReadOnly, navigation],
  );
  const handleResetFilters = useCallback(() => dispatch(setFilters({ type: "all", categoryIds: [] })), [dispatch]);
  const handleToggleType = useCallback(
    (type: TransactionType) => dispatch(setFilters({ type: toggleTypeFilter(selectedTypes, type) })),
    [dispatch, selectedTypes],
  );
  const handleToggleCategory = useCallback(
    (categoryId: number) =>
      dispatch(
        setFilters({
          categoryIds: toggleCategoryFilter(selectedCategoryIds, categoryId, availableCategoryIds),
        }),
      ),
    [availableCategoryIds, dispatch, selectedCategoryIds],
  );

  const renderListItem = useCallback<ListRenderItem<TransactionListItem>>(
    ({ item }) => {
      if (item.type === "header") {
        return <TransactionGroupHeader title={item.title} amount={item.amount} />;
      }

      return (
        <View style={styles.rowWrap}>
          <MemoizedTransactionRow
            transaction={item.transaction}
            category={categoryById[item.transaction.categoryId]}
            disabled={isReadOnly}
            onPress={() => handleOpenTransaction(item)}
          />
        </View>
      );
    },
    [categoryById, handleOpenTransaction, isReadOnly],
  );

  return (
    <>
      <ScreenContainer scrollable={false}>
        {isDummyMode ? <AppBanner label="Using Dummy Data. Changes stay inside the synthetic test database." /> : null}
        {isReadOnly ? <AppBanner label={`Viewing ${getMonthLabel(month)} transactions in read-only mode.`} /> : null}

        <View style={styles.headerRow}>
          <View style={styles.titleWrap}>
            <Text style={[styles.title, { color: theme.colors.text }]}>Transactions</Text>
            <Text style={[styles.caption, { color: theme.colors.subtext }]}>
              {isReadOnly
                ? "Browse past transactions here. Editing, adding, and deleting are disabled for historical months."
                : "Track, filter, edit, and remove income or expenses."}
            </Text>
          </View>
          {isReadOnly ? null : (
            <View style={styles.headerActions}>
              <PrimaryButton title="Add" onPress={handleAdd} disabled={isReadOnly} />
            </View>
          )}
        </View>

        <View style={styles.filterSection}>
          <Text style={[styles.filterLabel, { color: theme.colors.subtext }]}>Filters</Text>
          <View style={styles.filters}>
            <Pressable onPress={openDrawer} style={[styles.iconButton, { backgroundColor: theme.colors.mutedSurface }]}>
              <Ionicons name="options-outline" size={20} color={theme.colors.text} />
            </Pressable>
            <DisabledFilterPill label={getMonthLabel(month)} />
          </View>
        </View>

        <View style={styles.listWrap}>
          {transactionItems.length > 0 ? (
            <FlatList
              data={transactionItems}
              renderItem={renderListItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              removeClippedSubviews
            />
          ) : (
            <EmptyState
              title="No matching transactions"
              description={
                isReadOnly ? "There is no data for this historical month yet." : "Try adjusting the filters or add a new entry."
              }
            />
          )}
        </View>
      </ScreenContainer>

      <TransactionsFilterDrawer
        visible={drawerVisible}
        filters={filters}
        selectedTypes={selectedTypes}
        selectedCategoryIds={selectedCategoryIds}
        availableFilterCategories={availableFilterCategories}
        onClose={closeDrawer}
        onReset={handleResetFilters}
        onToggleType={handleToggleType}
        onToggleCategory={handleToggleCategory}
      />
    </>
  );
};

const DisabledFilterPill = memo(({ label }: { label: string }) => {
  const { theme } = useAppTheme();

  return (
    <View style={[styles.filterPill, { backgroundColor: theme.colors.mutedSurface, opacity: 0.7 }]}>
      <Text style={{ color: theme.colors.text, fontWeight: "600" }}>{label}</Text>
    </View>
  );
});

const TransactionGroupHeader = memo(({ title, amount }: { title: string; amount: number }) => {
  const { theme } = useAppTheme();

  return (
    <View style={styles.groupHeader}>
      <Text style={[styles.groupTitle, { color: theme.colors.subtext }]}>{title}</Text>
      <Text style={[styles.groupTitle, { color: theme.colors.primary }]}>{formatCurrency(amount)}</Text>
    </View>
  );
});

const MemoizedTransactionRow = memo(TransactionRow);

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
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
  },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  filterSection: {
    gap: 8,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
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
  listWrap: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 12,
  },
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
  rowWrap: {
    marginBottom: 12,
  },
});
