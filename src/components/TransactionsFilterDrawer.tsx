import React, { memo } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Category, TransactionFilters, TransactionType } from "../types";
import { PrimaryButton } from "./PrimaryButton";
import { useAppTheme } from "../theme/ThemeProvider";

const transactionTypes: TransactionType[] = ["expense", "income"];

interface TransactionsFilterDrawerProps {
  visible: boolean;
  filters: TransactionFilters;
  selectedTypes: TransactionType[];
  selectedCategoryIds: number[];
  availableFilterCategories: Category[];
  onClose: () => void;
  onReset: () => void;
  onToggleType: (type: TransactionType) => void;
  onToggleCategory: (categoryId: number) => void;
}

export const TransactionsFilterDrawer = memo(
  ({
    visible,
    filters,
    selectedTypes,
    selectedCategoryIds,
    availableFilterCategories,
    onClose,
    onReset,
    onToggleType,
    onToggleCategory,
  }: TransactionsFilterDrawerProps) => {
    const { theme } = useAppTheme();

    return (
      <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.modalWrap}>
          <Pressable style={styles.backdrop} onPress={onClose} />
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
                <Pressable onPress={onClose}>
                  <Ionicons name="close-outline" size={24} color={theme.colors.text} />
                </Pressable>
              </View>
              <Text style={[styles.drawerSectionTitle, { color: theme.colors.subtext }]}>Transaction Type</Text>
              <Text style={[styles.drawerCaption, { color: theme.colors.subtext }]}>
                Choose which transaction types should appear in the list.
              </Text>

              {transactionTypes.map((type) => {
                const checked = selectedTypes.includes(type);
                return (
                  <CheckboxRow
                    key={type}
                    label={type === "expense" ? "Expense" : "Income"}
                    checked={checked}
                    onPress={() => onToggleType(type)}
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
                      onPress={() => onToggleCategory(category.id)}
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
                onPress={onReset}
              />
              <PrimaryButton title="Done" onPress={onClose} />
            </View>
          </View>
        </View>
      </Modal>
    );
  },
);

const FilterPill = memo(
  ({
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
  },
);

const CheckboxRow = memo(
  ({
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
  },
);

const styles = StyleSheet.create({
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
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
});
