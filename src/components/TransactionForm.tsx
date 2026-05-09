import React, { memo, useCallback, useMemo, useState } from "react";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  Category,
  Transaction,
  TransactionBatchFormValues,
  TransactionEntryFormValues,
  TransactionFormValues,
  TransactionType,
} from "../types";
import { useAppTheme } from "../theme/ThemeProvider";
import { formatDateInputValue, parseTransactionDate } from "../utils/date";
import { buildLearnedCategoryKeywords, suggestCategoryIdFromNotes } from "../utils/transactionCategorySuggestions";
import { PrimaryButton } from "./PrimaryButton";
import { CategorySelector } from "./transaction-form/CategorySelector";
import { StagedTransactionList } from "./transaction-form/StagedTransactionList";

const today = new Date();

type TransactionFormProps =
  | {
      categories: Category[];
      transactions: Transaction[];
      initialValues: Partial<TransactionFormValues>;
      onSubmitEdit: (values: TransactionFormValues) => Promise<void>;
      onDelete?: () => Promise<void>;
    }
  | {
      categories: Category[];
      transactions: Transaction[];
      initialValues?: undefined;
      onSubmitCreate: (values: TransactionBatchFormValues) => Promise<void>;
      onDelete?: undefined;
    };

const createEntry = (categoryId: number | null): TransactionEntryFormValues => ({
  amount: "",
  categoryId,
  date: formatDateInputValue(today),
  notes: "",
});

const getEntryError = (entry: TransactionEntryFormValues) => {
  if (!entry.amount || Number(entry.amount) <= 0) {
    return "Enter a valid amount";
  }
  if (!entry.categoryId) {
    return "Choose a category";
  }
  if (!entry.date) {
    return "Enter a date";
  }

  return null;
};

export const TransactionForm = (props: TransactionFormProps) => {
  const { categories, transactions } = props;
  const { theme } = useAppTheme();
  const isEditMode = Boolean(props.initialValues);
  const defaultCategoryId = categories[0]?.id ?? null;
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [singleValues, setSingleValues] = useState<TransactionFormValues>({
    id: props.initialValues?.id,
    amount: props.initialValues?.amount ?? "",
    categoryId: props.initialValues?.categoryId ?? defaultCategoryId,
    date: props.initialValues?.date ? formatDateInputValue(props.initialValues.date) : formatDateInputValue(today),
    notes: props.initialValues?.notes ?? "",
    type: props.initialValues?.type ?? "expense",
  });
  const [batchValues, setBatchValues] = useState<TransactionBatchFormValues>({
    type: "expense",
    entries: [],
  });
  const [draftEntry, setDraftEntry] = useState<TransactionEntryFormValues>(createEntry(defaultCategoryId));
  const [isSingleCategoryManual, setIsSingleCategoryManual] = useState(Boolean(props.initialValues?.id));
  const [isDraftCategoryManual, setIsDraftCategoryManual] = useState(false);

  const learnedKeywordsByCategory = useMemo(() => buildLearnedCategoryKeywords(transactions), [transactions]);
  const categoryById = useMemo(
    () => Object.fromEntries(categories.map((category) => [category.id, category])) as Record<number, Category>,
    [categories],
  );
  const draftError = useMemo(
    () => (isEditMode ? getEntryError(singleValues) : getEntryError(draftEntry)),
    [draftEntry, isEditMode, singleValues],
  );
  const currentType = isEditMode ? singleValues.type : batchValues.type;
  const currentDateValue = isEditMode ? singleValues.date : draftEntry.date;

  const applyCategorySuggestion = useCallback(
    (
      nextEntry: TransactionEntryFormValues | TransactionFormValues,
      notes: string,
      isCategoryManual: boolean,
    ) => {
      if (isCategoryManual) {
        return nextEntry;
      }

      const suggestedCategoryId = suggestCategoryIdFromNotes(notes, categories, learnedKeywordsByCategory);
      if (!suggestedCategoryId) {
        return nextEntry;
      }

      return {
        ...nextEntry,
        categoryId: suggestedCategoryId,
      };
    },
    [categories, learnedKeywordsByCategory],
  );

  const handleTypeChange = useCallback((type: TransactionType) => {
    if (isEditMode) {
      setSingleValues((current) => ({ ...current, type }));
      return;
    }

    setBatchValues((current) => ({ ...current, type }));
  }, [isEditMode]);

  const updateDraftEntry = useCallback(
    (field: keyof TransactionEntryFormValues, value: string | number | null) => {
      setDraftEntry((current) => {
        const nextEntry = { ...current, [field]: value };
        return field === "notes"
          ? applyCategorySuggestion(nextEntry, String(value), isDraftCategoryManual)
          : nextEntry;
      });
    },
    [applyCategorySuggestion, isDraftCategoryManual],
  );

  const updateSingleEntry = useCallback(
    (field: keyof TransactionFormValues, value: string | number | null) => {
      setSingleValues((current) => {
        const nextEntry = { ...current, [field]: value };
        return field === "notes"
          ? (applyCategorySuggestion(nextEntry, String(value), isSingleCategoryManual) as TransactionFormValues)
          : nextEntry;
      });
    },
    [applyCategorySuggestion, isSingleCategoryManual],
  );

  const handleDateChange = useCallback((event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS !== "ios") {
      setShowDatePicker(false);
    }

    if (event.type === "dismissed" || !selectedDate) {
      return;
    }

    const nextDate = formatDateInputValue(selectedDate);
    if (isEditMode) {
      setSingleValues((current) => ({ ...current, date: nextDate }));
      return;
    }

    setDraftEntry((current) => ({ ...current, date: nextDate }));
  }, [isEditMode]);

  const handleSelectSingleCategory = useCallback((categoryId: number) => {
    setIsSingleCategoryManual(true);
    setSingleValues((current) => ({ ...current, categoryId }));
  }, []);

  const handleSelectDraftCategory = useCallback((categoryId: number) => {
    setIsDraftCategoryManual(true);
    setDraftEntry((current) => ({ ...current, categoryId }));
  }, []);

  const addDraftEntry = useCallback(() => {
    if (draftError) {
      Alert.alert("Check form", draftError);
      return;
    }

    setBatchValues((current) => ({
      ...current,
      entries: [...current.entries, draftEntry],
    }));
    setIsDraftCategoryManual(false);
    setDraftEntry((current) => ({
      amount: "",
      categoryId: defaultCategoryId,
      date: current.date,
      notes: "",
    }));
  }, [defaultCategoryId, draftEntry, draftError]);

  const handleRemoveStagedEntry = useCallback((index: number) => {
    setBatchValues((current) => ({
      ...current,
      entries: current.entries.filter((_, entryIndex) => entryIndex !== index),
    }));
  }, []);

  const submit = useCallback(async () => {
    if (isEditMode && draftError) {
      Alert.alert("Check form", draftError);
      return;
    }

    if ("onSubmitEdit" in props) {
      await props.onSubmitEdit(singleValues);
      return;
    }

    if (batchValues.entries.length === 0) {
      Alert.alert("Add a transaction", "Stage at least one transaction before submitting.");
      return;
    }

    await props.onSubmitCreate(batchValues);
  }, [batchValues, draftError, isEditMode, props, singleValues]);

  const openDatePicker = useCallback(() => setShowDatePicker(true), []);

  return (
    <View style={styles.container}>
      <View style={styles.segmented}>
        {(["expense", "income"] as TransactionType[]).map((type) => {
          const active = currentType === type;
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

      {isEditMode ? (
        <TransactionEntryCard
          categories={categories}
          entry={singleValues}
          themeTextColor={theme.colors.text}
          onChange={updateSingleEntry}
          onCategoryPress={handleSelectSingleCategory}
          onPressDate={openDatePicker}
        />
      ) : (
        <>
          <View style={styles.batchHeader}>
            <View style={styles.batchHeaderCopy}>
              <Text style={[styles.batchTitle, { color: theme.colors.text }]}>Add multiple transactions</Text>
              <Text style={[styles.batchCaption, { color: theme.colors.subtext }]}>
                Add entries one by one, then submit the staged list together.
              </Text>
            </View>
          </View>

          <TransactionEntryCard
            categories={categories}
            entry={draftEntry}
            themeTextColor={theme.colors.text}
            onChange={updateDraftEntry}
            onCategoryPress={handleSelectDraftCategory}
            onPressDate={openDatePicker}
          />

          <PrimaryButton title="Add" variant="secondary" onPress={addDraftEntry} />

          <StagedTransactionList
            entries={batchValues.entries}
            categoryById={categoryById}
            onRemoveEntry={handleRemoveStagedEntry}
          />
        </>
      )}

      <PrimaryButton
        title={isEditMode ? "Update Transaction" : "Submit Transactions"}
        onPress={() => void submit()}
        disabled={!isEditMode && batchValues.entries.length === 0}
      />
      {isEditMode && props.onDelete ? (
        <PrimaryButton title="Delete Transaction" variant="danger" onPress={() => void props.onDelete?.()} />
      ) : null}

      {showDatePicker ? (
        <DateTimePicker
          value={parseTransactionDate(currentDateValue)}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          maximumDate={new Date()}
          onChange={handleDateChange}
          minimumDate={new Date(today.getFullYear(), today.getMonth(), 1)}
        />
      ) : null}
    </View>
  );
};

const TransactionEntryCard = memo(
  ({
    categories,
    entry,
    themeTextColor,
    onChange,
    onCategoryPress,
    onPressDate,
  }: {
    categories: Category[];
    entry: TransactionEntryFormValues;
    themeTextColor: string;
    onChange: (field: keyof TransactionEntryFormValues, value: string | number | null) => void;
    onCategoryPress: (categoryId: number) => void;
    onPressDate: () => void;
  }) => {
    const { theme } = useAppTheme();

    return (
      <View style={styles.entryFields}>
        <Field label="Amount" value={entry.amount} onChangeText={(amount) => onChange("amount", amount)} keyboardType="numeric" />
        <View style={styles.fieldWrap}>
          <Text style={[styles.label, { color: theme.colors.subtext }]}>Date (YYYY-MM-DD)</Text>
          <Pressable
            onPress={onPressDate}
            style={[
              styles.dateField,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.dateValue, { color: theme.colors.text }]}>{entry.date}</Text>
            <Ionicons name="calendar-outline" size={18} color={theme.colors.subtext} />
          </Pressable>
        </View>
        <Field label="Notes" value={entry.notes} onChangeText={(notes) => onChange("notes", notes)} />

        <View style={styles.fieldWrap}>
          <Text style={[styles.label, { color: theme.colors.subtext }]}>Category</Text>
          <CategorySelector
            categories={categories}
            selectedCategoryId={entry.categoryId}
            themeTextColor={themeTextColor}
            onSelectCategory={onCategoryPress}
          />
        </View>
      </View>
    );
  },
);

const Field = memo(
  ({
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
  },
);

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
  batchHeader: {
    gap: 12,
  },
  batchHeaderCopy: {
    gap: 4,
  },
  batchTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  batchCaption: {
    fontSize: 14,
    lineHeight: 20,
  },
  entryFields: {
    gap: 14,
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
  dateField: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateValue: {
    fontSize: 15,
  },
});
