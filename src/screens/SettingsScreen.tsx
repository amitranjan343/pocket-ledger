import React, { useCallback, useEffect, useState } from "react";
import { DevSettings, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { AppBanner } from "../components/AppBanner";
import { AppDialog } from "../components/AppDialog";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { PrimaryButton } from "../components/PrimaryButton";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addCategory, updateCategory } from "../store/categoriesSlice";
import { loadDataSourceMode, saveSettings, selectAvailableMonths, selectDataSourceMode, setSelectedMonth } from "../store/settingsSlice";
import type { Category, ThemePreference } from "../types";
import { useAppTheme } from "../theme/ThemeProvider";
import { saveMonthlyExportCsv } from "../utils/csv";
import { getCurrentMonthKey, getMonthLabel } from "../utils/date";
import { resetDummyDatabase, switchDataSourceMode } from "../services/database";

const iconOptions = [
  "restaurant-outline",
  "car-outline",
  "train-outline",
  "home-outline",
  "flash-outline",
  "water-outline",
  "bag-handle-outline",
  "cart-outline",
  "film-outline",
  "game-controller-outline",
  "medical-outline",
  "fitness-outline",
  "school-outline",
  "book-outline",
  "shirt-outline",
  "paw-outline",
  "phone-portrait-outline",
  "gift-outline",
  "airplane-outline",
  "receipt-outline",
  "wallet-outline",
];
const colorOptions = [
  "#D96C54",
  "#E76F51",
  "#F4A261",
  "#E9C46A",
  "#2A9D8F",
  "#16A34A",
  "#3B82F6",
  "#2563EB",
  "#06B6D4",
  "#6366F1",
  "#8B5CF6",
  "#EC4899",
  "#EF4444",
  "#6B7280",
];

export const SettingsScreen = () => {
  const dispatch = useAppDispatch();
  const { theme } = useAppTheme();
  const settings = useAppSelector((state) => state.settings);
  const categories = useAppSelector((state) => state.categories.items);
  const transactions = useAppSelector((state) => state.transactions.items);
  const budgets = useAppSelector((state) => state.budgets.items);
  const availableMonths = useAppSelector(selectAvailableMonths);
  const dataSourceMode = useAppSelector(selectDataSourceMode);
  const isDummyMode = dataSourceMode === "dummy";
  const defaultCategories = categories.filter((category) => category.isDefault === 1);
  const customCategories = categories.filter((category) => category.isDefault === 0);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(iconOptions[0]);
  const [color, setColor] = useState(colorOptions[0]);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [isCategoryEditorVisible, setIsCategoryEditorVisible] = useState(false);
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [confirmDataSourceMode, setConfirmDataSourceMode] = useState<"real" | "dummy" | null>(null);
  const [resetDummyDialogVisible, setResetDummyDialogVisible] = useState(false);
  const [biometricInfoVisible, setBiometricInfoVisible] = useState(false);
  const [downloadMessage, setDownloadMessage] = useState<{ text: string; tone: "success" | "error" } | null>(null);
  const [categoryMessage, setCategoryMessage] = useState<{ text: string; tone: "success" | "error" } | null>(null);
  const [dataSourceMessage, setDataSourceMessage] = useState<{ text: string; tone: "success" | "error" } | null>(null);
  const [isSwitchingDataSource, setIsSwitchingDataSource] = useState(false);

  useEffect(() => {
    if (!downloadMessage) {
      return;
    }

    const timeout = setTimeout(() => setDownloadMessage(null), 2800);
    return () => clearTimeout(timeout);
  }, [downloadMessage]);

  useEffect(() => {
    if (!categoryMessage) {
      return;
    }

    const timeout = setTimeout(() => setCategoryMessage(null), 2800);
    return () => clearTimeout(timeout);
  }, [categoryMessage]);

  useEffect(() => {
    if (!dataSourceMessage) {
      return;
    }

    const timeout = setTimeout(() => setDataSourceMessage(null), 3200);
    return () => clearTimeout(timeout);
  }, [dataSourceMessage]);

  const updateBiometric = async (enabled: boolean) => {
    if (enabled) {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        setBiometricInfoVisible(true);
        return;
      }
    }

    await dispatch(saveSettings({ ...settings, biometricEnabled: enabled }));
  };

  const resetCategoryEditor = () => {
    setName("");
    setIcon(iconOptions[0]);
    setColor(colorOptions[0]);
    setEditingCategoryId(null);
    setIsCategoryEditorVisible(false);
  };

  useFocusEffect(
    useCallback(() => {
      return () => {
        setCategoryMessage(null);
        resetCategoryEditor();
      };
    }, []),
  );

  const openCreateCategory = () => {
    setCategoryMessage(null);
    setName("");
    setIcon(iconOptions[0]);
    setColor(colorOptions[0]);
    setEditingCategoryId(null);
    setIsCategoryEditorVisible(true);
  };

  const openEditCategory = (category: Category) => {
    setCategoryMessage(null);
    setName(category.name);
    setIcon(category.icon);
    setColor(category.color);
    setEditingCategoryId(category.id);
    setIsCategoryEditorVisible(true);
  };

  const submitCategory = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setCategoryMessage({ text: "Enter a category name", tone: "error" });
      return;
    }

    const duplicateCategory = categories.some(
      (category) => category.id !== editingCategoryId && category.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
    if (duplicateCategory) {
      setCategoryMessage({ text: "Category already exists", tone: "error" });
      return;
    }

    if (editingCategoryId !== null) {
      await dispatch(
        updateCategory({
          id: editingCategoryId,
          name: trimmedName,
          icon,
          color,
        }),
      );
      setCategoryMessage({ text: `${trimmedName} updated`, tone: "success" });
      resetCategoryEditor();
      return;
    }

    await dispatch(
      addCategory({
        name: trimmedName,
        icon,
        color,
      }),
    );

    setCategoryMessage({ text: `${trimmedName} added`, tone: "success" });
    resetCategoryEditor();
  };

  const exportSelectedMonthCsv = async () => {
    try {
      const { fileName } = await saveMonthlyExportCsv({
        month: settings.selectedMonth,
        transactions,
        budgets,
        categories,
      });

      setDownloadMessage({ text: `${fileName} downloaded`, tone: "success" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save the CSV file.";
      setDownloadMessage({ text: message, tone: "error" });
    }
  };

  const reloadApp = () => {
    DevSettings.reload("PocketLedger data source changed");
  };

  const executeDataSourceSwitch = async (nextMode: "real" | "dummy") => {
    setIsSwitchingDataSource(true);
    setDataSourceMessage(null);

    try {
      await switchDataSourceMode(nextMode);
      await dispatch(loadDataSourceMode());
      reloadApp();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to switch data source.";
      setDataSourceMessage({ text: message, tone: "error" });
      setIsSwitchingDataSource(false);
    }
  };

  const onToggleDummyData = (value: boolean) => {
    const nextMode = value ? "dummy" : "real";
    if (nextMode === dataSourceMode) {
      return;
    }

    if (settings.biometricEnabled) {
      void (async () => {
        try {
          const compatible = await LocalAuthentication.hasHardwareAsync();
          const enrolled = await LocalAuthentication.isEnrolledAsync();

          if (!compatible || !enrolled) {
            setDataSourceMessage({ text: "Biometric confirmation is unavailable on this device.", tone: "error" });
            return;
          }

          const result = await LocalAuthentication.authenticateAsync({
            promptMessage: "Confirm data source switch",
            cancelLabel: "Cancel",
          });

          if (result.success) {
            await executeDataSourceSwitch(nextMode);
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unable to verify biometrics.";
          setDataSourceMessage({ text: message, tone: "error" });
        }
      })();
      return;
    }

    setConfirmDataSourceMode(nextMode);
  };

  const onResetDummyData = () => {
    setResetDummyDialogVisible(true);
  };

  const handleDummyDataReset = async (loadDummyData: boolean = false) => {
    setResetDummyDialogVisible(false);
    void (async () => {
      setIsSwitchingDataSource(true);
      setDataSourceMessage(null);

      try {
        await resetDummyDatabase(loadDummyData);
        reloadApp();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unable to reset dummy data.";
        setDataSourceMessage({ text: message, tone: "error" });
        setIsSwitchingDataSource(false);
      }
    })();
  }

  return (
    <View style={styles.screen}>
      <ScreenContainer>
        {isDummyMode ? <AppBanner label="Using Dummy Data. Changes stay isolated from your real database." /> : null}

        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Settings</Text>
          <Text style={[styles.caption, { color: theme.colors.subtext }]}>
            Personalize the theme, choose the active month, and manage categories.
          </Text>
        </View>

        <SectionCard title="Month view" subtitle="Switch between the current month and historical snapshots">
          <View style={styles.monthPickerWrap}>
            <Text style={[styles.pickerLabel, { color: theme.colors.subtext }]}>Selected month</Text>
            <Pressable
              onPress={() => setMonthPickerVisible(true)}
              style={[styles.monthSelector, { backgroundColor: theme.colors.mutedSurface, borderColor: theme.colors.border }]}
            >
              <View style={styles.monthOptionText}>
                <Text style={[styles.monthSelectorTitle, { color: theme.colors.text }]}>{getMonthLabel(settings.selectedMonth)}</Text>
                <Text style={[styles.monthSelectorMeta, { color: theme.colors.subtext }]}>
                  {settings.selectedMonth === getCurrentMonthKey() ? "Current month view" : "Historical month view"}
                </Text>
              </View>
              <Ionicons name="chevron-down-outline" size={18} color={theme.colors.subtext} />
            </Pressable>
            <PrimaryButton title="Export CSV" variant="secondary" onPress={() => void exportSelectedMonthCsv()} />
            {downloadMessage ? (
              <Text
                style={[
                  styles.inlineMessage,
                  { color: downloadMessage.tone === "error" ? theme.colors.danger : theme.colors.success },
                ]}
              >
                {downloadMessage.text}
              </Text>
            ) : null}
          </View>
        </SectionCard>

        <SectionCard title="Data source" subtitle="Switch between isolated real and dummy databases">
          <View style={styles.row}>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Use Dummy Data</Text>
              <Text style={[styles.rowMeta, { color: theme.colors.subtext }]}>
                {isDummyMode ? "Dummy database active" : "Real database active"}
              </Text>
            </View>
            <Switch value={isDummyMode} onValueChange={onToggleDummyData} disabled={isSwitchingDataSource} trackColor={{ true: theme.colors.primary }} />
          </View>
          {isDummyMode ? (
            <PrimaryButton
              title={isSwitchingDataSource ? "Working..." : "Reset Dummy Data"}
              variant="secondary"
              onPress={() => onResetDummyData()}
              disabled={isSwitchingDataSource}
            />
          ) : null}
          {dataSourceMessage ? (
            <Text
              style={[
                styles.inlineMessage,
                { color: dataSourceMessage.tone === "error" ? theme.colors.danger : theme.colors.subtext },
              ]}
            >
              {dataSourceMessage.text}
            </Text>
          ) : null}
        </SectionCard>

        <SectionCard title="Appearance" subtitle="Choose your preferred theme">
          <View style={styles.segmentWrap}>
            {(["system", "light", "dark"] as ThemePreference[]).map((preference) => {
              const active = settings.themePreference === preference;
              return (
                <Pressable
                  key={preference}
                  onPress={() => void dispatch(saveSettings({ ...settings, themePreference: preference }))}
                  style={[styles.segment, { backgroundColor: active ? theme.colors.primary : theme.colors.mutedSurface }]}
                >
                  <Text style={{ color: active ? "#FFFFFF" : theme.colors.text, fontWeight: "700" }}>{preference}</Text>
                </Pressable>
              );
            })}
          </View>
        </SectionCard>

        <SectionCard title="Security" subtitle="Optional device authentication">
          <View style={styles.row}>
            <View style={styles.rowTextWrap}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Biometric lock</Text>
              <Text style={[styles.rowMeta, { color: theme.colors.subtext }]}>Prompt on app launch when enabled</Text>
            </View>
            <Switch
              value={settings.biometricEnabled}
              onValueChange={(value) => void updateBiometric(value)}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
        </SectionCard>

        <SectionCard title="Custom categories" subtitle={`You currently have ${customCategories.length} custom categories`}>
          <View style={styles.categoryList}>
            {defaultCategories.map((category) => (
              <View
                key={category.id}
                style={[
                  styles.categoryPreview,
                  styles.disabledCategoryPreview,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <View style={[styles.categoryPreviewIcon, { backgroundColor: theme.colors.border }]}>
                  <Ionicons
                    name={(category.icon as keyof typeof Ionicons.glyphMap) ?? "pricetag-outline"}
                    size={16}
                    color={theme.colors.surface}
                  />
                </View>
                <Text style={[styles.categoryPreviewText, { color: theme.colors.subtext }]}>{category.name}</Text>
              </View>
            ))}
            {customCategories.map((category) => (
              <Pressable
                key={category.id}
                onPress={() => openEditCategory(category)}
                style={[
                  styles.categoryPreview,
                  {
                    backgroundColor: theme.colors.mutedSurface,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <View style={[styles.categoryPreviewIcon, { backgroundColor: category.color }]}>
                  <Ionicons
                    name={(category.icon as keyof typeof Ionicons.glyphMap) ?? "pricetag-outline"}
                    size={16}
                    color="#FFFFFF"
                  />
                </View>
                <Text style={[styles.categoryPreviewText, { color: theme.colors.text }]}>{category.name}</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={openCreateCategory}
              style={[
                styles.categoryPreview,
                styles.addCategoryChip,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={[styles.categoryPreviewIcon, { backgroundColor: theme.colors.primary }]}>
                <Ionicons name="add-outline" size={18} color="#FFFFFF" />
              </View>
              <Text style={[styles.categoryPreviewText, { color: theme.colors.text }]}>Add category</Text>
            </Pressable>
          </View>

          {isCategoryEditorVisible ? (
            <View style={styles.categoryEditor}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Category name"
                placeholderTextColor={theme.colors.subtext}
                style={[styles.input, { backgroundColor: theme.colors.mutedSurface, color: theme.colors.text }]}
              />
              <Text style={[styles.pickerLabel, { color: theme.colors.subtext }]}>Choose an icon</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollOptionsWrap}>
                {iconOptions.map((option) => (
                  <Pressable
                    key={option}
                    onPress={() => setIcon(option)}
                    style={[styles.iconChip, { backgroundColor: icon === option ? theme.colors.primary : theme.colors.mutedSurface }]}
                  >
                    <Ionicons name={option as keyof typeof Ionicons.glyphMap} size={18} color={icon === option ? "#FFFFFF" : theme.colors.text} />
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={[styles.pickerLabel, { color: theme.colors.subtext }]}>Choose a color</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollOptionsWrap}>
                {colorOptions.map((option) => (
                  <Pressable
                    key={option}
                    onPress={() => setColor(option)}
                    style={[
                      styles.colorChip,
                      {
                        backgroundColor: option,
                        borderColor: color === option ? theme.colors.text : "transparent",
                      },
                    ]}
                  />
                ))}
              </ScrollView>
              <View style={styles.categoryActionRow}>
                <View style={styles.categoryActionButton}>
                  <PrimaryButton title="Cancel" variant="secondary" onPress={resetCategoryEditor} />
                </View>
                <View style={styles.categoryActionButton}>
                  <PrimaryButton
                    title={editingCategoryId !== null ? "Update Category" : "Add Category"}
                    onPress={() => void submitCategory()}
                    disabled={!name.trim()}
                  />
                </View>
              </View>
            </View>
          ) : null}
          {categoryMessage ? (
            <Text
              style={[
                styles.inlineMessage,
                { color: categoryMessage.tone === "error" ? theme.colors.danger : theme.colors.success },
              ]}
            >
              {categoryMessage.text}
            </Text>
          ) : null}
        </SectionCard>

        <Modal transparent visible={monthPickerVisible} animationType="slide" onRequestClose={() => setMonthPickerVisible(false)}>
          <View style={styles.modalWrap}>
            <Pressable style={styles.backdrop} onPress={() => setMonthPickerVisible(false)} />
            <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Choose month</Text>
                <Pressable onPress={() => setMonthPickerVisible(false)}>
                  <Ionicons name="close-outline" size={24} color={theme.colors.text} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {availableMonths.map((month) => {
                  const active = settings.selectedMonth === month;
                  const isCurrent = month === getCurrentMonthKey();

                  return (
                    <Pressable
                      key={month}
                      onPress={() => {
                        void dispatch(setSelectedMonth(month));
                        setMonthPickerVisible(false);
                      }}
                      style={[styles.optionRow, { borderBottomColor: theme.colors.border }]}
                    >
                      <View style={styles.monthOptionText}>
                        <Text style={[styles.optionText, { color: theme.colors.text }]}>{getMonthLabel(month)}</Text>
                        <Text style={[styles.optionMeta, { color: theme.colors.subtext }]}>
                          {isCurrent ? "Current month view" : "Historical month view"}
                        </Text>
                      </View>
                      {active ? <Ionicons name="checkmark-outline" size={18} color={theme.colors.primary} /> : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>

        <AppDialog
          visible={confirmDataSourceMode !== null}
          title="Switch data source?"
          message="Switching data source will restart the app and may affect your session. Continue?"
          onClose={() => setConfirmDataSourceMode(null)}
          actions={[
            {
              label: "Cancel",
              variant: "secondary",
              onPress: () => setConfirmDataSourceMode(null),
            },
            {
              label: "Continue",
              onPress: () => {
                if (!confirmDataSourceMode) {
                  return;
                }
                const nextMode = confirmDataSourceMode;
                setConfirmDataSourceMode(null);
                void executeDataSourceSwitch(nextMode);
              },
            },
          ]}
        />

        <AppDialog
          visible={resetDummyDialogVisible}
          title="Reset dummy data?"
          message="This will rebuild the dummy database and restart the app."
          onClose={() => setResetDummyDialogVisible(false)}
          actions={[
            {
              label: "Cancel",
              variant: "secondary",
              onPress: () => setResetDummyDialogVisible(false),
            },
            {
              label: "Reload",
              variant: "danger",
              onPress: () => handleDummyDataReset(true),
            },
            {
              label: "Delete",
              variant: "danger",
              onPress: () => handleDummyDataReset(false),
            },
          ]}
        />

        <AppDialog
          visible={biometricInfoVisible}
          title="Biometrics unavailable"
          message="This device does not support fingerprint or face unlock."
          onClose={() => setBiometricInfoVisible(false)}
          actions={[
            {
              label: "OK",
              onPress: () => setBiometricInfoVisible(false),
            },
          ]}
        />
      </ScreenContainer>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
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
  segmentWrap: {
    flexDirection: "row",
    gap: 10,
  },
  segment: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowTextWrap: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  rowMeta: {
    fontSize: 13,
  },
  input: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
  },
  categoryEditor: {
    gap: 12,
  },
  categoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  categoryPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  disabledCategoryPreview: {
    opacity: 0.72,
  },
  addCategoryChip: {
    borderStyle: "dashed",
  },
  categoryPreviewIcon: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryPreviewText: {
    fontSize: 13,
    fontWeight: "700",
  },
  pickerLabel: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  optionsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  scrollOptionsWrap: {
    flexDirection: "row",
    gap: 10,
    paddingRight: 6,
  },
  monthPickerWrap: {
    gap: 10,
  },
  monthSelector: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  monthOptionText: {
    flex: 1,
    gap: 2,
  },
  monthSelectorTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  monthSelectorMeta: {
    fontSize: 12,
  },
  iconChip: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  colorChip: {
    width: 30,
    height: 30,
    borderRadius: 999,
    borderWidth: 2,
  },
  categoryActionRow: {
    flexDirection: "row",
    gap: 10,
  },
  categoryActionButton: {
    flex: 1,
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
    gap: 12,
  },
  optionText: {
    fontSize: 15,
    fontWeight: "600",
  },
  optionMeta: {
    fontSize: 12,
  },
  inlineMessage: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    textAlign: "center",
    alignSelf: "center",
    marginTop: 4,
  },
});
