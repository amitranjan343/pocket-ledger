import React, { useMemo, useState } from "react";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Category, Transaction, TransactionBatchFormValues, TransactionEntryFormValues, TransactionFormValues, TransactionType } from "../types";
import { useAppTheme } from "../theme/ThemeProvider";
import { formatDateInputValue, parseTransactionDate } from "../utils/date";
import { PrimaryButton } from "./PrimaryButton";

const today = new Date();
const DEFAULT_CATEGORY_ICON: keyof typeof Ionicons.glyphMap = "pricetag-outline";

const categoryKeywordMap: Record<string, string[]> = {
  food: ["food", "meal", "breakfast", "lunch", "dinner", "snack", "snacks", "grocery", "groceries", "cafe", "coffee", "restaurant", "bakery"],
  travel: ["travel", "trip", "taxi", "cab", "uber", "ola", "metro", "bus", "train", "flight", "ticket", "parking", "fuel", "petrol"],
  bills: ["bill", "bills", "rent", "electricity", "water", "gas", "internet", "wifi", "phone", "recharge", "subscription", "insurance", "utility"],
  shopping: ["shopping", "shop", "clothes", "clothing", "shoe", "shoes", "book", "books", "furniture", "electronics", "gifts", "gift", "appliance"],
  health: ["health", "medical", "medicine", "medicines", "pharmacy", "doctor", "clinic", "hospital", "dental", "dentist", "therapy", "vitamin", "vitamins", "gym"],
  misc: ["misc", "miscellaneous", "other", "general", "entertainment", "party", "hobby", "donation"],
};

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

const normalizeText = (value: string) => value.trim().toLowerCase();

const stopWords = new Set([
  "a",
  "an",
  "and",
  "at",
  "for",
  "from",
  "in",
  "of",
  "on",
  "the",
  "to",
  "with",
  "by",
  "my",
  "our",
  "your",
  "is",
  "was",
]);

const getKeywordsFromText = (value: string) =>
  normalizeText(value)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2 && !stopWords.has(token));

const getLearnedCategoryKeywords = (transactions: Transaction[]) => {
  const keywordsByCategory = new Map<number, string[]>();

  for (const transaction of transactions) {
    const noteKeywords = getKeywordsFromText(transaction.notes);
    if (noteKeywords.length === 0) {
      continue;
    }

    const currentKeywords = keywordsByCategory.get(transaction.categoryId) ?? [];
    keywordsByCategory.set(transaction.categoryId, [...currentKeywords, ...noteKeywords]);
  }

  const rankedKeywords = new Map<number, string[]>();

  for (const [categoryId, keywords] of keywordsByCategory.entries()) {
    const counts = keywords.reduce<Record<string, number>>((accumulator, keyword) => {
      accumulator[keyword] = (accumulator[keyword] ?? 0) + 1;
      return accumulator;
    }, {});

    rankedKeywords.set(
      categoryId,
      Object.entries(counts)
        .sort((left, right) => right[1] - left[1])
        .slice(0, 8)
        .map(([keyword]) => keyword),
    );
  }

  return rankedKeywords;
};

const getSuggestedCategoryId = (
  notes: string,
  categories: Category[],
  learnedKeywordsByCategory: Map<number, string[]>,
) => {
  const normalizedNotes = normalizeText(notes);
  if (!normalizedNotes) {
    return null;
  }

  const tokens = getKeywordsFromText(normalizedNotes);
  if (tokens.length === 0) {
    return null;
  }

  let bestMatch: { id: number; score: number } | null = null;

  for (const category of categories) {
    const normalizedName = normalizeText(category.name);
    const nameTokens = getKeywordsFromText(normalizedName);
    const configuredKeywords = categoryKeywordMap[normalizedName] ?? [];
    const learnedKeywords = learnedKeywordsByCategory.get(category.id) ?? [];
    const keywords = new Set([...nameTokens, ...configuredKeywords, ...learnedKeywords]);
    let score = 0;

    for (const keyword of keywords) {
      if (tokens.includes(keyword)) {
        score += learnedKeywords.includes(keyword) ? 3 : 2;
      } else if (normalizedNotes.includes(keyword)) {
        score += 1;
      }
    }

    if (score === 0) {
      continue;
    }

    if (!bestMatch || score > bestMatch.score) {
      bestMatch = { id: category.id, score };
    }
  }

  return bestMatch && bestMatch.score >= 2 ? bestMatch.id : null;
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
  const learnedKeywordsByCategory = useMemo(() => getLearnedCategoryKeywords(transactions), [transactions]);

  const draftError = useMemo(() => {
    if (isEditMode) {
      return getEntryError(singleValues);
    }

    return getEntryError(draftEntry);
  }, [draftEntry, isEditMode, singleValues]);

  const handleTypeChange = (type: TransactionType) => {
    if (isEditMode) {
      setSingleValues((current) => ({ ...current, type }));
      return;
    }

    setBatchValues((current) => ({ ...current, type }));
  };

  const updateDraftEntry = (field: keyof TransactionEntryFormValues, value: string | number | null) => {
    setDraftEntry((current) => {
      const nextEntry = { ...current, [field]: value };

      if (field === "notes" && !isDraftCategoryManual) {
        const suggestedCategoryId = getSuggestedCategoryId(String(value), categories, learnedKeywordsByCategory);
        if (suggestedCategoryId) {
          nextEntry.categoryId = suggestedCategoryId;
        }
      }

      return nextEntry;
    });
  };

  const updateSingleEntry = (field: keyof TransactionFormValues, value: string | number | null) => {
    setSingleValues((current) => {
      const nextEntry = { ...current, [field]: value };

      if (field === "notes" && !isSingleCategoryManual) {
        const suggestedCategoryId = getSuggestedCategoryId(String(value), categories, learnedKeywordsByCategory);
        if (suggestedCategoryId) {
          nextEntry.categoryId = suggestedCategoryId;
        }
      }

      return nextEntry;
    });
  };

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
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
  };

  const addDraftEntry = () => {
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
  };

  const submit = async () => {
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
  };

  const currentType = isEditMode ? singleValues.type : batchValues.type;
  const currentDateValue = isEditMode ? singleValues.date : draftEntry.date;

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
          onCategoryPress={(categoryId) => {
            setIsSingleCategoryManual(true);
            setSingleValues((current) => ({ ...current, categoryId }));
          }}
          onPressDate={() => setShowDatePicker(true)}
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
            onCategoryPress={(categoryId) => {
              setIsDraftCategoryManual(true);
              setDraftEntry((current) => ({ ...current, categoryId }));
            }}
            onPressDate={() => setShowDatePicker(true)}
          />

          <PrimaryButton title="Add" variant="secondary" onPress={() => addDraftEntry()} />

          {batchValues.entries.length > 0 ? (
            <View style={styles.stagedWrap}>
              <Text style={[styles.stagedTitle, { color: theme.colors.text }]}>
                Staged transactions ({batchValues.entries.length})
              </Text>
              <View style={styles.stagedList}>
                {batchValues.entries.map((entry, index) => {
                  const category = categories.find((item) => item.id === entry.categoryId);
                  return (
                    <View
                      key={`transaction-entry-${index}`}
                      style={[
                        styles.stagedChip,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    >
                      <View style={styles.stagedChipAccentWrap}>
                        <View
                          style={[
                            styles.stagedChipAccent,
                            { backgroundColor: category?.color ?? theme.colors.primary },
                          ]}
                        />
                      </View>
                      <View style={styles.stagedChipContent}>
                        <Text style={[styles.stagedChipLine, { color: theme.colors.text }]}>
                          {entry.date}  |  {category?.name ?? "Category"}  |  Rs. {entry.amount}
                        </Text>
                        {entry.notes ? (
                          <Text numberOfLines={1} style={[styles.stagedChipNotes, { color: theme.colors.subtext }]}>
                            {entry.notes}
                          </Text>
                        ) : null}
                      </View>
                      <Pressable
                        onPress={() =>
                          setBatchValues((current) => ({
                            ...current,
                            entries: current.entries.filter((_, entryIndex) => entryIndex !== index),
                          }))
                        }
                        style={styles.stagedChipRemove}
                      >
                        <Ionicons name="close-circle" size={20} color={theme.colors.danger} />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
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

const TransactionEntryCard = ({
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
        <View style={styles.categoriesWrap}>
          {categories.map((category) => {
            const active = entry.categoryId === category.id;
            return (
              <Pressable
                key={category.id}
                onPress={() => onCategoryPress(category.id)}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: active ? category.color : theme.colors.mutedSurface,
                    borderColor: active ? category.color : theme.colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={(category.icon as keyof typeof Ionicons.glyphMap) ?? DEFAULT_CATEGORY_ICON}
                  size={16}
                  color={active ? "#FFFFFF" : themeTextColor}
                />
                <Text style={{ color: active ? "#FFFFFF" : themeTextColor, fontWeight: "600" }}>{category.name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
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
  stagedWrap: {
    gap: 10,
  },
  stagedTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  stagedList: {
    gap: 10,
  },
  stagedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  stagedChipAccentWrap: {
    justifyContent: "center",
  },
  stagedChipAccent: {
    width: 6,
    height: 34,
    borderRadius: 999,
  },
  stagedChipContent: {
    flex: 1,
    gap: 2,
  },
  stagedChipLine: {
    fontSize: 13,
    fontWeight: "700",
  },
  stagedChipNotes: {
    fontSize: 13,
    lineHeight: 18,
  },
  stagedChipRemove: {
    alignItems: "center",
    justifyContent: "center",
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
  categoriesWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
});
