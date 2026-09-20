import React, { memo, useMemo } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { EmptyState } from "./EmptyState";
import { TransactionGroupHeader } from "./TransactionGroupHeader";
import { TransactionRow } from "./TransactionRow";
import { buildTransactionListItems } from "../screens/transactionsScreenHelpers";
import { useAppSelector } from "../store/hooks";
import { selectIsReadOnlyMode, selectSelectedMonth } from "../store/settingsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { Category, Transaction } from "../types";
import { getMonthKey } from "../utils/date";

interface BudgetCategoryTransactionsModalProps {
  visible: boolean;
  categoryId: number | null;
  categoryName: string;
  onClose: () => void;
  onPressTransaction: (transaction: Transaction) => void;
}

export const BudgetCategoryTransactionsModal = memo(
  ({ visible, categoryId, categoryName, onClose, onPressTransaction }: BudgetCategoryTransactionsModalProps) => {
    const { theme } = useAppTheme();
    const transactions = useAppSelector((state) => state.transactions.items);
    const categories = useAppSelector((state) => state.categories.items);
    const month = useAppSelector(selectSelectedMonth);
    const isReadOnly = useAppSelector(selectIsReadOnlyMode);

    const categoryById = useMemo(
      () => Object.fromEntries(categories.map((category) => [category.id, category])) as Record<number, Category>,
      [categories],
    );

    const filteredTransactions = useMemo(
      () =>
        transactions.filter((transaction) => {
          const matchesMonth = getMonthKey(transaction.date) === month;
          const matchesCategory = categoryId === null || transaction.categoryId === categoryId;
          return matchesMonth && matchesCategory;
        }),
      [categoryId, month, transactions],
    );

    const transactionItems = useMemo(() => buildTransactionListItems(filteredTransactions), [filteredTransactions]);

    return (
      <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.modalWrap}>
          <Pressable style={styles.backdrop} onPress={onClose} />
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>{categoryName}</Text>
              <Pressable onPress={onClose}>
                <Ionicons name="close-outline" size={24} color={theme.colors.text} />
              </Pressable>
            </View>

            {transactionItems.length > 0 ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
                {transactionItems.map((item) => {
                  if (item.type === "header") {
                    return <TransactionGroupHeader key={item.id} title={item.title} amount={item.amount} />;
                  }

                  return (
                    <View key={item.id} style={styles.rowWrap}>
                      <TransactionRow
                        transaction={item.transaction}
                        category={categoryById[item.transaction.categoryId]}
                        disabled={isReadOnly}
                        onPress={() => {
                          if (isReadOnly) {
                            return;
                          }
                          onPressTransaction(item.transaction);
                        }}
                      />
                    </View>
                  );
                })}
              </ScrollView>
            ) : (
              <EmptyState title="No Transaction" description="There are no transactions for this category yet." />
            )}
          </View>
        </View>
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  modalWrap: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  modalCard: {
    maxHeight: "85%",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    flex: 1,
    paddingRight: 12,
  },
  listContent: {
    paddingBottom: 12,
  },
  rowWrap: {
    marginBottom: 12,
  },
});
