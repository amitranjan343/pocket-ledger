import React from "react";
import { Alert } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AppBanner } from "../components/AppBanner";
import { ScreenContainer } from "../components/ScreenContainer";
import { TransactionForm } from "../components/TransactionForm";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { selectIsReadOnlyMode, selectSelectedMonth } from "../store/settingsSlice";
import { deleteTransaction, saveTransaction, saveTransactions } from "../store/transactionsSlice";
import { formatDateInputValue, getMonthLabel } from "../utils/date";

type Props = NativeStackScreenProps<RootStackParamList, "TransactionEditor">;

export const TransactionEditorScreen = ({ navigation, route }: Props) => {
  const dispatch = useAppDispatch();
  const categories = useAppSelector((state) => state.categories.items);
  const transactions = useAppSelector((state) => state.transactions.items);
  const selectedMonth = useAppSelector(selectSelectedMonth);
  const isReadOnly = useAppSelector(selectIsReadOnlyMode);
  const transaction = route.params?.transaction;

  if (isReadOnly) {
    return (
      <ScreenContainer includeTopInset={false} includeBottomInset>
        <AppBanner label={`Viewing ${getMonthLabel(selectedMonth)} in read-only mode. Switch back to the current month to make changes.`} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer includeTopInset={false} includeBottomInset>
      {transaction ? (
        <TransactionForm
          categories={categories}
          transactions={transactions}
          initialValues={{
            id: transaction.id,
            amount: String(transaction.amount),
            categoryId: transaction.categoryId,
            date: transaction.date,
            notes: transaction.notes,
            type: transaction.type,
          }}
          onSubmitEdit={async (values) => {
            await dispatch(
              saveTransaction({
                id: values.id,
                amount: Number(values.amount),
                categoryId: values.categoryId as number,
                date: formatDateInputValue(values.date),
                notes: values.notes.trim(),
                type: values.type,
              }),
            );
            navigation.goBack();
          }}
          onDelete={async () => {
            Alert.alert("Delete transaction?", "This action cannot be undone.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () => {
                  void dispatch(deleteTransaction(transaction.id));
                  navigation.goBack();
                },
              },
            ]);
          }}
        />
      ) : (
        <TransactionForm
          categories={categories}
          transactions={transactions}
          onSubmitCreate={async (values) => {
            await dispatch(
              saveTransactions(
                values.entries.map((entry) => ({
                  amount: Number(entry.amount),
                  categoryId: entry.categoryId as number,
                  date: formatDateInputValue(entry.date),
                  notes: entry.notes.trim(),
                  type: values.type,
                })),
              ),
            );
            navigation.goBack();
          }}
        />
      )}
    </ScreenContainer>
  );
};
