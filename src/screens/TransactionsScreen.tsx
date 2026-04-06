import React, { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { ScreenContainer } from "../components/ScreenContainer";
import { PrimaryButton } from "../components/PrimaryButton";
import { AppBanner } from "../components/AppBanner";
import { TransactionRow } from "../components/TransactionRow";
import { EmptyState } from "../components/EmptyState";
import { RootStackParamList, TabParamList } from "../navigation/AppNavigator";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { selectFilteredTransactions, setFilters } from "../store/transactionsSlice";
import { selectIsDummyMode, selectIsReadOnlyMode, selectSelectedMonth } from "../store/settingsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { formatDisplayDate, formatCurrency, getMonthKey, getMonthLabel, parseTransactionDate } from "../utils/date";
import { CompositeScreenProps } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { TransactionType } from "../types";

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
  const groupedTransactions = useMemo(() => groupTransactionsByDate(transactions), [transactions]);
  const selectedTypes = getSelectedTypes(filters.type);
  const selectedCategoryIds = filters.categoryIds;
  const availableFilterCategories = useMemo(() => {
    const categoryIds = new Set(
      allTransactions
        .filter((transaction) => getSelectedTypes(filters.type).includes(transaction.type) && getMonthKey(transaction.date) === month)
        .map((transaction) => transaction.categoryId),
    );

    return categories.filter((category) => categoryIds.has(category.id));
  }, [allTransactions, categories, filters.type, month]);

  useEffect(() => {
    if (selectedCategoryIds.length === 0) {
      return;
    }

    const availableCategoryIds = new Set(availableFilterCategories.map((category) => category.id));
    const nextCategoryIds = selectedCategoryIds.filter((categoryId) => availableCategoryIds.has(categoryId));

    if (nextCategoryIds.length !== selectedCategoryIds.length) {
      dispatch(setFilters({ categoryIds: nextCategoryIds }));
    }
  }, [availableFilterCategories, dispatch, selectedCategoryIds]);

  return (
    <>
      <ScreenContainer>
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
            <PrimaryButton title="Add" onPress={() => navigation.navigate("TransactionEditor")} disabled={isReadOnly} />
          </View>
        )}
      </View>

      <View style={styles.filterSection}>
        <Text style={[styles.filterLabel, { color: theme.colors.subtext }]}>Filters</Text>
        <View style={styles.filters}>
        <Pressable
          onPress={() => setDrawerVisible(true)}
          style={[styles.iconButton, { backgroundColor: theme.colors.mutedSurface }]}
        >
          <Ionicons name="options-outline" size={20} color={theme.colors.text} />
        </Pressable>
        <FilterPill label={getMonthLabel(month)} onPress={() => {}} disabled />
      </View>
      </View>

      <View style={styles.list}>
        {groupedTransactions.length > 0 ? (
          groupedTransactions.map((group) => (
            <View key={group.title} style={styles.group}>
              <View style={styles.drawerHeader}>
                <Text style={[styles.groupTitle, { color: theme.colors.subtext }]}>{group.title}</Text>
                <Text style={[styles.groupTitle, { color: theme.colors.primary }]}>{formatCurrency(group.amount)}</Text>
              </View> 
              <View style={styles.groupItems}>
                {group.items.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    category={categories.find((category) => category.id === transaction.categoryId)}
                    onPress={() => {
                      if (!isReadOnly) {
                        navigation.navigate("TransactionEditor", { transaction });
                      }
                    }}
                    disabled={isReadOnly}
                  />
                ))}
              </View>
            </View>
          ))
        ) : (
          <EmptyState
            title="No matching transactions"
            description={isReadOnly ? "There is no data for this historical month yet." : "Try adjusting the filters or add a new entry."}
          />
        )}
      </View>
      </ScreenContainer>

      <Modal transparent visible={drawerVisible} animationType="slide" onRequestClose={() => setDrawerVisible(false)}>
        <View style={styles.modalWrap}>
          <Pressable style={styles.backdrop} onPress={() => setDrawerVisible(false)} />
          <View style={[styles.drawer, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
            <View style={styles.drawerHandleWrap}>
              <View style={[styles.drawerHandle, { backgroundColor: theme.colors.border }]} />
            </View>
            <ScrollView
              style={styles.drawerScroll}
              contentContainerStyle={styles.drawerScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.drawerHeader}>
                <Text style={[styles.drawerTitle, { color: theme.colors.text }]}>Filters</Text>
                <Pressable onPress={() => setDrawerVisible(false)}>
                  <Ionicons name="close-outline" size={24} color={theme.colors.text} />
                </Pressable>
              </View>
              <Text style={[styles.drawerSectionTitle, { color: theme.colors.subtext }]}>Transaction Type</Text>
              <Text style={[styles.drawerCaption, { color: theme.colors.subtext }]}>
                Choose which transaction types should appear in the list.
              </Text>

              {(["expense", "income"] as TransactionType[]).map((type) => {
                const checked = selectedTypes.includes(type);
                return (
                  <CheckboxRow
                    key={type}
                    label={type === "expense" ? "Expense" : "Income"}
                    checked={checked}
                    onPress={() => dispatch(setFilters({ type: toggleTypeFilter(selectedTypes, type) }))}
                  />
                );
              })}

              <Text style={[styles.drawerSectionTitle, { color: theme.colors.subtext }]}>Categories</Text>
              <Text style={[styles.drawerCaption, { color: theme.colors.subtext }]}>
                Check the categories you want to include.
              </Text>

              {availableFilterCategories.length > 0 ? (
                availableFilterCategories.map((category) => {
                  const checked = selectedCategoryIds.length === 0 || selectedCategoryIds.includes(category.id);
                  return (
                    <CheckboxRow
                      key={category.id}
                      label={category.name}
                      checked={checked}
                      onPress={() =>
                        dispatch(
                          setFilters({
                            categoryIds: toggleCategoryFilter(
                              selectedCategoryIds,
                              category.id,
                              availableFilterCategories.map((item) => item.id),
                            ),
                          }),
                        )
                      }
                    />
                  );
                })
              ) : (
                <Text style={[styles.emptyFilterState, { color: theme.colors.subtext }]}>
                  No categories have transactions for this month and type selection.
                </Text>
              )}
            </ScrollView>

            <View style={styles.drawerActions}>
              <FilterPill
                label="Reset all"
                active={filters.type === "all" && selectedCategoryIds.length === 0}
                onPress={() => dispatch(setFilters({ type: "all", categoryIds: [] }))}
              />
              <PrimaryButton title="Done" onPress={() => setDrawerVisible(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const FilterPill = ({
  label,
  onPress,
  active = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
}) => {
  const { theme } = useAppTheme();
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.filterPill,
        {
          backgroundColor: active ? theme.colors.primary : theme.colors.mutedSurface,
          opacity: disabled ? 0.7 : 1,
        },
      ]}
    >
      <Text style={{ color: active ? "#FFFFFF" : theme.colors.text, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
};

const groupTransactionsByDate = (transactions: ReturnType<typeof selectFilteredTransactions>) => {
  const groups = new Map<string, ReturnType<typeof selectFilteredTransactions>>();
  const groupTransactions = new Map<string, number>();

  for (const transaction of transactions) {
    const title = getDateGroupTitle(transaction.date);
    const current = groups.get(title) ?? [];
    groups.set(title, [...current, transaction]);

    // Amount
    let currentAmount = groupTransactions.get(title) ?? 0;
    currentAmount = transaction.type === "expense" ? currentAmount + transaction.amount : currentAmount - transaction.amount;
    groupTransactions.set(title, currentAmount);
  }

  return Array.from(groups.entries()).map(([title, items]) => ({
    title,
    items,
    amount: groupTransactions.get(title) || 0,
  }));
};

const getDateGroupTitle = (date: string) => {
  const source = parseTransactionDate(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sourceKey = source.toDateString();
  if (sourceKey === today.toDateString()) {
    return "Today";
  }
  if (sourceKey === yesterday.toDateString()) {
    return "Yesterday";
  }

  return formatDisplayDate(date);
};

const getSelectedTypes = (typeFilter: "all" | TransactionType) =>
  typeFilter === "all" ? (["expense", "income"] as TransactionType[]) : [typeFilter];

const toggleTypeFilter = (selectedTypes: TransactionType[], nextType: TransactionType): "all" | TransactionType => {
  const hasType = selectedTypes.includes(nextType);
  const nextSelection = hasType
    ? selectedTypes.filter((type) => type !== nextType)
    : [...selectedTypes, nextType];

  if (nextSelection.length === 0 || nextSelection.length === 2) {
    return "all";
  }

  return nextSelection[0];
};

const toggleCategoryFilter = (selectedCategoryIds: number[], categoryId: number, allCategoryIds: number[]) => {
  if (selectedCategoryIds.length === 0) {
    return allCategoryIds.filter((id) => id !== categoryId);
  }

  const hasCategory = selectedCategoryIds.includes(categoryId);
  if (hasCategory) {
    const nextSelection = selectedCategoryIds.filter((id) => id !== categoryId);
    return nextSelection.length === 0 ? [] : nextSelection;
  }

  const nextSelection = [...selectedCategoryIds, categoryId];
  return nextSelection.length === allCategoryIds.length ? [] : nextSelection;
};

const CheckboxRow = ({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) => {
  const { theme } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={[styles.checkboxRow, { borderBottomColor: theme.colors.border }]}>
      <Text style={[styles.checkboxLabel, { color: theme.colors.text }]}>{label}</Text>
      <View
        style={[
          styles.checkbox,
          {
            backgroundColor: checked ? theme.colors.primary : "transparent",
            borderColor: checked ? theme.colors.primary : theme.colors.border,
          },
        ]}
      >
        {checked ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
      </View>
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
  list: {
    gap: 12,
  },
  group: {
    gap: 10,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  groupItems: {
    gap: 12,
  },
  modalWrap: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  drawer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 14,
    maxHeight: "85%",
  },
  drawerScroll: {
    flexGrow: 0,
  },
  drawerScrollContent: {
    gap: 14,
  },
  drawerHandleWrap: {
    alignItems: "center",
  },
  drawerHandle: {
    width: 44,
    height: 5,
    borderRadius: 999,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  drawerCaption: {
    fontSize: 14,
    lineHeight: 20,
  },
  drawerSectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginTop: 4,
  },
  emptyFilterState: {
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 8,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  checkboxLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  drawerActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 8,
  },
});
