import React from "react";
import { Alert } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ScreenContainer } from "../components/ScreenContainer";
import { TransactionForm } from "../components/TransactionForm";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { deleteTransaction, saveTransaction } from "../store/transactionsSlice";

type Props = NativeStackScreenProps<RootStackParamList, "TransactionEditor">;

export const TransactionEditorScreen = ({ navigation, route }: Props) => {
  const dispatch = useAppDispatch();
  const categories = useAppSelector((state) => state.categories.items);
  const transaction = route.params?.transaction;

  return (
    <ScreenContainer scrollable={false} includeTopInset={false}>
      <TransactionForm
        categories={categories}
        initialValues={
          transaction
            ? {
                id: transaction.id,
                amount: String(transaction.amount),
                categoryId: transaction.categoryId,
                date: transaction.date,
                notes: transaction.notes,
                type: transaction.type,
              }
            : undefined
        }
        onSubmit={async (values) => {
          await dispatch(
            saveTransaction({
              id: values.id,
              amount: Number(values.amount),
              categoryId: values.categoryId as number,
              date: new Date(values.date).toISOString(),
              notes: values.notes.trim(),
              type: values.type,
            }),
          );
          navigation.goBack();
        }}
        onDelete={
          transaction
            ? async () => {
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
              }
            : undefined
        }
      />
    </ScreenContainer>
  );
};
