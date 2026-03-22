import React, { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Category, TransactionFormValues, TransactionType } from "../types";
import { useAppTheme } from "../theme/ThemeProvider";
import { PrimaryButton } from "./PrimaryButton";

const today = new Date().toISOString().slice(0, 10);

export const TransactionForm = ({
  categories,
  initialValues,
  onSubmit,
  onDelete,
}: {
  categories: Category[];
  initialValues?: Partial<TransactionFormValues>;
  onSubmit: (values: TransactionFormValues) => Promise<void>;
  onDelete?: () => Promise<void>;
}) => {
  const { theme } = useAppTheme();
  const [values, setValues] = useState<TransactionFormValues>({
    id: initialValues?.id,
    amount: initialValues?.amount ?? "",
    categoryId: initialValues?.categoryId ?? categories[0]?.id ?? null,
    date: initialValues?.date?.slice(0, 10) ?? today,
    notes: initialValues?.notes ?? "",
    type: initialValues?.type ?? "expense",
  });

  const errors = useMemo(() => {
    const nextErrors: Record<string, string> = {};
    if (!values.amount || Number(values.amount) <= 0) {
      nextErrors.amount = "Enter a valid amount";
    }
    if (!values.categoryId) {
      nextErrors.category = "Choose a category";
    }
    if (!values.date) {
      nextErrors.date = "Enter a date";
    }
    return nextErrors;
  }, [values]);

  const handleTypeChange = (type: TransactionType) => {
    setValues((current) => ({ ...current, type }));
  };

  const submit = async () => {
    if (Object.keys(errors).length > 0) {
      Alert.alert("Check form", Object.values(errors)[0]);
      return;
    }

    await onSubmit(values);
  };

  return (
    <View style={styles.container}>
      <View style={styles.segmented}>
        {(["expense", "income"] as TransactionType[]).map((type) => {
          const active = values.type === type;
          return (
            <Pressable
              key={type}
              onPress={() => handleTypeChange(type)}
              style={[
                styles.segment,
                {
                  backgroundColor: active ? theme.colors.primary : theme.colors.mutedSurface,
                },
              ]}
            >
              <Text style={{ color: active ? "#FFFFFF" : theme.colors.text, fontWeight: "700" }}>
                {type === "expense" ? "Expense" : "Income"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Field
        label="Amount"
        value={values.amount}
        onChangeText={(amount) => setValues((current) => ({ ...current, amount }))}
        keyboardType="numeric"
      />
      <Field label="Date (YYYY-MM-DD)" value={values.date} onChangeText={(date) => setValues((current) => ({ ...current, date }))} />
      <Field label="Notes" value={values.notes} onChangeText={(notes) => setValues((current) => ({ ...current, notes }))} />

      <View style={styles.fieldWrap}>
        <Text style={[styles.label, { color: theme.colors.subtext }]}>Category</Text>
        <View style={styles.categoriesWrap}>
          {categories.map((category) => {
            const active = values.categoryId === category.id;
            return (
              <Pressable
                key={category.id}
                onPress={() => setValues((current) => ({ ...current, categoryId: category.id }))}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: active ? category.color : theme.colors.mutedSurface,
                    borderColor: active ? category.color : theme.colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? "#FFFFFF" : theme.colors.text, fontWeight: "600" }}>{category.name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <PrimaryButton title={values.id ? "Update Transaction" : "Add Transaction"} onPress={() => void submit()} />
      {onDelete ? <PrimaryButton title="Delete Transaction" variant="danger" onPress={() => void onDelete()} /> : null}
    </View>
  );
};

const Field = ({
  label,
  value,
  onChangeText,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: "default" | "numeric";
}) => {
  const { theme } = useAppTheme();
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.label, { color: theme.colors.subtext }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholderTextColor={theme.colors.subtext}
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            color: theme.colors.text,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  segmented: {
    flexDirection: "row",
    gap: 10,
  },
  segment: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
  },
  fieldWrap: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
  },
  categoriesWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
});
