import React, { useMemo, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "../components/EmptyState";
import { PrimaryButton } from "../components/PrimaryButton";
import { AppBanner } from "../components/AppBanner";
import { ScreenContainer } from "../components/ScreenContainer";
import { RootStackParamList } from "../navigation/AppNavigator";
import { saveBudget } from "../store/budgetsSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { selectIsReadOnlyMode, selectSelectedMonth } from "../store/settingsSlice";
import { useAppTheme } from "../theme/ThemeProvider";
import { Category } from "../types";
import { formatCurrency, getMonthLabel } from "../utils/date";

type Props = NativeStackScreenProps<RootStackParamList, "BudgetEditor">;

type BudgetDraft = {
  id?: number;
  categoryId: number | null;
  amount: string;
  notes: string;
  originalAmount: number;
};

const createEmptyRow = (): BudgetDraft => ({
  categoryId: null,
  amount: "",
  notes: "",
  originalAmount: 0,
});

export const BudgetEditorScreen = ({ navigation, route }: Props) => {
  const dispatch = useAppDispatch();
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const month = useAppSelector(selectSelectedMonth);
  const isReadOnly = useAppSelector(selectIsReadOnlyMode);
  const categories = useAppSelector((state) => state.categories.items);
  const budgets = useAppSelector((state) => state.budgets.items);
  const mode = route.params.mode;
  const monthlyBudgets = budgets
    .filter((budget) => budget.month === month && budget.categoryId !== null)
    .sort((left, right) => left.categoryId! - right.categoryId!);
  const isModifyMode = mode === "modify";
  const [rows, setRows] = useState<BudgetDraft[]>(
    isModifyMode
      ? monthlyBudgets.map((budget) => ({
          id: budget.id,
          categoryId: budget.categoryId,
          amount: String(budget.limitAmount),
          notes: budget.notes,
          originalAmount: budget.limitAmount,
        }))
      : [],
  );
  const [pickerRowIndex, setPickerRowIndex] = useState<number | null>(null);

  const selectedCategoryIds = rows
    .map((row) => row.categoryId)
    .filter((value): value is number => value !== null);

  const totalAmount = rows.reduce((sum, row) => sum + (row.amount.trim() ? Number(row.amount) || 0 : 0), 0);

  const rowErrors = useMemo(
    () =>
      rows.map((row, rowIndex) => {
        const errors: { category?: string; amount?: string } = {};
        const isExistingRow = isModifyMode && Boolean(row.id);
        const trimmedAmount = row.amount.trim();
        const numericAmount = Number(trimmedAmount);

        if (!row.categoryId) {
          errors.category = "Choose a category";
        }

        if (!trimmedAmount.length) {
          errors.amount = "Enter an amount";
        } else if (Number.isNaN(numericAmount)) {
          errors.amount = "Amount must be numeric";
        } else if (numericAmount < 0) {
          errors.amount = "Amount must be 0 or more";
        }

        if (row.categoryId && selectedCategoryIds.filter((id) => id === row.categoryId).length > 1) {
          errors.category = "Category already selected";
        }

        if (isExistingRow && monthlyBudgets[rowIndex]?.categoryId !== row.categoryId) {
          errors.category = "Category cannot be changed";
        }

        return errors;
      }),
    [isModifyMode, monthlyBudgets, rows, selectedCategoryIds],
  );

  const isFormValid = rows.length > 0 && rowErrors.every((errors) => Object.keys(errors).length === 0);
  const canAddCategory = rows.length < categories.length;

  if (isReadOnly) {
    return (
      <ScreenContainer scrollable={false} includeTopInset={false}>
        <AppBanner label={`Viewing ${getMonthLabel(month)} in read-only mode. Budget changes are disabled for historical months.`} />
      </ScreenContainer>
    );
  }

  const updateRow = (rowIndex: number, updates: Partial<BudgetDraft>) => {
    setRows((current) => current.map((row, index) => (index === rowIndex ? { ...row, ...updates } : row)));
  };

  const removeRow = (rowIndex: number) => {
    setRows((current) => current.filter((_, index) => index !== rowIndex));
  };

  const handleSave = async () => {
    if (!isModifyMode && monthlyBudgets.length > 0) {
      Alert.alert("Budget already exists", "This month already has a budget. Use Modify Budget instead.");
      navigation.goBack();
      return;
    }

    if (isModifyMode && monthlyBudgets.length === 0) {
      Alert.alert("No budget found", "There is no saved budget for this month yet.");
      navigation.goBack();
      return;
    }

    if (rows.length === 0) {
      Alert.alert("Add at least one category", "A budget needs at least one category entry before you save.");
      return;
    }

    const firstError = rowErrors.find((errors) => Object.keys(errors).length > 0);
    if (firstError) {
      Alert.alert("Check budget details", firstError.category ?? firstError.amount ?? "Review the highlighted fields.");
      return;
    }

    await Promise.all(
      rows.map((row, index) =>
        dispatch(
          saveBudget({
            id: isModifyMode ? monthlyBudgets[index]?.id : undefined,
            categoryId: row.categoryId,
            month,
            limitAmount: Number(row.amount),
            warningThreshold: monthlyBudgets[index]?.warningThreshold ?? 0.8,
            notes: row.notes.trim(),
          }),
        ),
      ),
    );

    navigation.goBack();
  };

  return (
    <>
      <ScreenContainer scrollable={false} includeTopInset={false} includeBottomInset>
        <KeyboardAvoidingView
          style={styles.screen}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? 24 : 0}
          enabled={Platform.OS === "ios"}
        >
          <View style={styles.screen}>
            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={[styles.scrollContent, { paddingBottom: 40 + insets.bottom }]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
            >
              <View style={styles.header}>
                <Text style={[styles.caption, { color: theme.colors.subtext }]}>
                  {isModifyMode
                    ? `Update the category limits for ${getMonthLabel(month)}.`
                    : `Plan ${getMonthLabel(month)} by assigning category-wise limits.`}
                </Text>
              </View>

              {rows.length === 0 ? (
                <EmptyState title="No budget rows yet" description="Tap Add Category to start creating this month's budget." />
              ) : (
                rows.map((row, index) => (
                  <BudgetEntryRow
                    key={`${row.id ?? "new"}-${index}`}
                    row={row}
                    rowIndex={index}
                    categories={categories}
                    selectedCategoryIds={selectedCategoryIds}
                    isModifyMode={isModifyMode}
                    error={rowErrors[index]}
                    onOpenPicker={() => setPickerRowIndex(index)}
                    onAmountChange={(amount) => updateRow(index, { amount })}
                    onNotesChange={(notes) => updateRow(index, { notes })}
                    onRemove={() => removeRow(index)}
                  />
                ))
              )}

              {canAddCategory ? (
                <View style={styles.addCategoryRow}>
                  <Pressable
                    onPress={() => setRows((current) => [...current, createEmptyRow()])}
                    style={[
                      styles.outlineButton,
                      {
                        borderColor: theme.colors.border,
                        backgroundColor: theme.colors.background,
                      },
                    ]}
                  >
                    <Ionicons name="add-outline" size={16} color={theme.colors.text} />
                    <Text style={[styles.outlineButtonText, { color: theme.colors.text }]}>Add Category</Text>
                  </Pressable>
                </View>
              ) : null}
            </ScrollView>
            <View
              style={[
                styles.footerCard,
                {
                  backgroundColor: theme.colors.mutedSurface,
                },
              ]}
            >
              <Text style={[styles.footerLabel, { color: theme.colors.subtext }]}>Aggregate Total Budget Amount</Text>
              <Text style={[styles.footerValue, { color: theme.colors.text }]}>{formatCurrency(totalAmount)}</Text>
              <View style={styles.footerActions}>
                <PrimaryButton title="Cancel" variant="secondary" onPress={() => navigation.goBack()} />
                <PrimaryButton title={isModifyMode ? "Modify Budget" : "Save Budget"} onPress={() => void handleSave()} disabled={!isFormValid} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </ScreenContainer>

      <CategoryPickerModal
        visible={pickerRowIndex !== null}
        categories={categories}
        selectedCategoryIds={selectedCategoryIds}
        currentCategoryId={pickerRowIndex !== null ? rows[pickerRowIndex]?.categoryId ?? null : null}
        onClose={() => setPickerRowIndex(null)}
        onSelect={(categoryId) => {
          if (pickerRowIndex === null) {
            return;
          }

          updateRow(pickerRowIndex, { categoryId });
          setPickerRowIndex(null);
        }}
      />
    </>
  );
};

const BudgetEntryRow = ({
  row,
  rowIndex,
  categories,
  selectedCategoryIds,
  isModifyMode,
  error,
  onOpenPicker,
  onAmountChange,
  onNotesChange,
  onRemove,
}: {
  row: BudgetDraft;
  rowIndex: number;
  categories: Category[];
  selectedCategoryIds: number[];
  isModifyMode: boolean;
  error: { category?: string; amount?: string };
  onOpenPicker: () => void;
  onAmountChange: (amount: string) => void;
  onNotesChange: (notes: string) => void;
  onRemove: () => void;
}) => {
  const { theme } = useAppTheme();
  const category = categories.find((item) => item.id === row.categoryId);
  const isExistingRow = isModifyMode && Boolean(row.id);
  const parsedAmount = Number(row.amount);
  const changeValue = row.amount.trim().length === 0 || Number.isNaN(parsedAmount) ? 0 : parsedAmount - row.originalAmount;
  const changeColor = changeValue > 0 ? theme.colors.success : changeValue < 0 ? theme.colors.danger : theme.colors.subtext;
  const isModified = isModifyMode && changeValue !== 0;

  return (
    <View
      style={[
        styles.rowCard,
        {
          backgroundColor: theme.colors.surface,
          borderColor: isModified ? theme.colors.primary : theme.colors.border,
        },
      ]}
    >
      <View style={styles.rowTop}>
        <View style={styles.column}>
          <Text style={[styles.fieldLabel, { color: theme.colors.subtext }]}>Category</Text>
          <Pressable
            disabled={isExistingRow}
            onPress={onOpenPicker}
            style={[
              styles.selector,
              {
                backgroundColor: theme.colors.background,
                borderColor: error.category ? theme.colors.danger : theme.colors.border,
                opacity: isExistingRow ? 0.7 : 1,
              },
            ]}
          >
            <Text style={[styles.selectorText, { color: category ? theme.colors.text : theme.colors.subtext }]}>
              {category?.name ?? "Select category"}
            </Text>
            {!isExistingRow ? <Ionicons name="chevron-down-outline" size={18} color={theme.colors.subtext} /> : null}
          </Pressable>
          {error.category ? <Text style={[styles.errorText, { color: theme.colors.danger }]}>{error.category}</Text> : null}
        </View>

        <View style={styles.column}>
          <Text style={[styles.fieldLabel, { color: theme.colors.subtext }]}>Amount</Text>
          <TextInput
            value={row.amount}
            onChangeText={onAmountChange}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.colors.subtext}
            style={[
              styles.amountInput,
              {
                backgroundColor: theme.colors.background,
                borderColor: error.amount ? theme.colors.danger : theme.colors.border,
                color: theme.colors.text,
              },
            ]}
          />
          {error.amount ? <Text style={[styles.errorText, { color: theme.colors.danger }]}>{error.amount}</Text> : null}
        </View>

        {isModifyMode && isExistingRow ? (
          <View style={styles.changeColumn}>
            <Text style={[styles.fieldLabel, { color: theme.colors.subtext }]}>Change</Text>
            <View style={[styles.changeChip, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}>
              <Text style={[styles.changeValue, { color: changeColor }]}>
                {changeValue > 0 ? `+${changeValue}` : changeValue}
              </Text>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={onRemove}
            style={[styles.removeButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
            accessibilityLabel={`Remove budget row ${rowIndex + 1}`}
          >
            <Ionicons name="close-outline" size={18} color={theme.colors.text} />
          </Pressable>
        )}
      </View>

      <View style={styles.notesWrap}>
        <Text style={[styles.fieldLabel, { color: theme.colors.subtext }]}>Description / Comments</Text>
        <TextInput
          value={row.notes}
          onChangeText={onNotesChange}
          placeholder="Optional notes"
          placeholderTextColor={theme.colors.subtext}
          style={[
            styles.notesInput,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              color: theme.colors.text,
            },
          ]}
        />
      </View>

      {!isModifyMode && selectedCategoryIds.length === categories.length ? (
        <Text style={[styles.helperText, { color: theme.colors.subtext }]}>All available categories are already in this budget.</Text>
      ) : null}
    </View>
  );
};

const CategoryPickerModal = ({
  visible,
  categories,
  selectedCategoryIds,
  currentCategoryId,
  onClose,
  onSelect,
}: {
  visible: boolean;
  categories: Category[];
  selectedCategoryIds: number[];
  currentCategoryId: number | null;
  onClose: () => void;
  onSelect: (categoryId: number) => void;
}) => {
  const { theme } = useAppTheme();

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalWrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Choose category</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close-outline" size={24} color={theme.colors.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {categories.map((category) => {
              const disabled = selectedCategoryIds.includes(category.id) && category.id !== currentCategoryId;
              const active = category.id === currentCategoryId;

              return (
                <Pressable
                  key={category.id}
                  disabled={disabled}
                  onPress={() => onSelect(category.id)}
                  style={[
                    styles.optionRow,
                    {
                      borderBottomColor: theme.colors.border,
                      opacity: disabled ? 0.45 : 1,
                    },
                  ]}
                >
                  <View style={styles.optionInfo}>
                    <View style={[styles.optionDot, { backgroundColor: category.color }]} />
                    <Text style={[styles.optionText, { color: theme.colors.text }]}>{category.name}</Text>
                  </View>
                  {active ? <Ionicons name="checkmark-outline" size={18} color={theme.colors.primary} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    gap: 16,
    paddingBottom: 16,
  },
  header: {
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
  addCategoryRow: {
    alignItems: "flex-end",
  },
  outlineButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: "flex-end",
  },
  outlineButtonText: {
    fontSize: 13,
    fontWeight: "700",
  },
  rowCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
    gap: 14,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  column: {
    flex: 1,
    gap: 8,
  },
  changeColumn: {
    width: 84,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  selector: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
  },
  amountInput: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
  },
  changeChip: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  changeValue: {
    fontSize: 15,
    fontWeight: "700",
  },
  removeButton: {
    width: 44,
    height: 52,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  notesWrap: {
    gap: 8,
  },
  notesInput: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 16,
  },
  helperText: {
    fontSize: 12,
    lineHeight: 18,
  },
  footerCard: {
    borderRadius: 22,
    padding: 18,
    gap: 8,
    marginTop: 8,
  },
  footerLabel: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  footerValue: {
    fontSize: 26,
    fontWeight: "800",
  },
  footerActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalWrap: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  modalCard: {
    maxHeight: "70%",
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
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  optionInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  optionDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  optionText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
