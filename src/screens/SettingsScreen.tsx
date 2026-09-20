import React, { useCallback, useState } from "react";
import { DevSettings, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { AppBanner } from "../components/AppBanner";
import { AppDialog } from "../components/AppDialog";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { PrimaryButton } from "../components/PrimaryButton";
import { DataSourceSettingsSection } from "../components/settings/DataSourceSettingsSection";
import { SettingsCategoryEditor } from "../components/settings/SettingsCategoryEditor";
import { SettingsMonthPickerModal } from "../components/settings/SettingsMonthPickerModal";
import { useTimedMessage } from "../hooks/useTimedMessage";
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
  "cafe-outline",
  "car-outline",
  "train-outline",
  "home-outline",
  "flash-outline",
  "water-outline",
  "card-outline",
  "bag-handle-outline",
  "cart-outline",
  "film-outline",
  "medical-outline",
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

type CategoryDraft = {
  name: string;
  icon: string;
  color: string;
  editingCategoryId: number | null;
};

const createEmptyCategoryDraft = (): CategoryDraft => ({
  name: "",
  icon: iconOptions[0],
  color: colorOptions[0],
  editingCategoryId: null,
});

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
  const [categoryDraft, setCategoryDraft] = useState<CategoryDraft>(createEmptyCategoryDraft);
  const [isCategoryEditorVisible, setIsCategoryEditorVisible] = useState(false);
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [confirmDataSourceMode, setConfirmDataSourceMode] = useState<"real" | "dummy" | null>(null);
  const [resetDummyDialogVisible, setResetDummyDialogVisible] = useState(false);
  const [biometricInfoVisible, setBiometricInfoVisible] = useState(false);
  const [isSwitchingDataSource, setIsSwitchingDataSource] = useState(false);
  const downloadFeedback = useTimedMessage(2800);
  const categoryFeedback = useTimedMessage(2800);
  const dataSourceFeedback = useTimedMessage(3200);

  const resetCategoryEditor = useCallback(() => {
    setIsCategoryEditorVisible(false);
    setCategoryDraft((current) =>
      current.editingCategoryId === null && current.name === "" ? current : createEmptyCategoryDraft(),
    );
  }, []);

  const openCreateCategory = useCallback(() => {
    categoryFeedback.clearMessage();
    setCategoryDraft(createEmptyCategoryDraft());
    setIsCategoryEditorVisible(true);
  }, [categoryFeedback.clearMessage]);

  const openEditCategory = useCallback(
    (category: Category) => {
      categoryFeedback.clearMessage();
      setCategoryDraft({
        name: category.name,
        icon: category.icon,
        color: category.color,
        editingCategoryId: category.id,
      });
      setIsCategoryEditorVisible(true);
    },
    [categoryFeedback.clearMessage],
  );

  const updateCategoryDraft = useCallback((updates: Partial<CategoryDraft>) => {
    setCategoryDraft((current) => ({ ...current, ...updates }));
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        categoryFeedback.clearMessage();
        resetCategoryEditor();
      };
    }, [categoryFeedback.clearMessage, resetCategoryEditor]),
  );

  const updateBiometric = useCallback(async (enabled: boolean) => {
    if (enabled) {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        setBiometricInfoVisible(true);
        return;
      }
    }

    await dispatch(saveSettings({ ...settings, biometricEnabled: enabled }));
  }, [dispatch, settings]);

  const submitCategory = useCallback(async () => {
    const trimmedName = categoryDraft.name.trim();
    if (!trimmedName) {
      categoryFeedback.setMessage({ text: "Enter a category name", tone: "error" });
      return;
    }

    const duplicateCategory = categories.some(
      (category) =>
        category.id !== categoryDraft.editingCategoryId && category.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
    if (duplicateCategory) {
      categoryFeedback.setMessage({ text: "Category already exists", tone: "error" });
      return;
    }

    if (categoryDraft.editingCategoryId !== null) {
      await dispatch(
        updateCategory({
          id: categoryDraft.editingCategoryId,
          name: trimmedName,
          icon: categoryDraft.icon,
          color: categoryDraft.color,
        }),
      );
      categoryFeedback.setMessage({ text: `${trimmedName} updated`, tone: "success" });
      resetCategoryEditor();
      return;
    }

    await dispatch(
      addCategory({
        name: trimmedName,
        icon: categoryDraft.icon,
        color: categoryDraft.color,
      }),
    );

    categoryFeedback.setMessage({ text: `${trimmedName} added`, tone: "success" });
    resetCategoryEditor();
  }, [categories, categoryDraft, categoryFeedback, dispatch, resetCategoryEditor]);

  const exportSelectedMonthCsv = useCallback(async () => {
    try {
      const { fileName } = await saveMonthlyExportCsv({
        month: settings.selectedMonth,
        transactions,
        budgets,
        categories,
      });

      downloadFeedback.setMessage({ text: `${fileName} downloaded`, tone: "success" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save the CSV file.";
      downloadFeedback.setMessage({ text: message, tone: "error" });
    }
  }, [budgets, categories, downloadFeedback, settings.selectedMonth, transactions]);

  const reloadApp = useCallback(() => {
    DevSettings.reload("PocketLedger data source changed");
  }, []);

  const executeDataSourceSwitch = useCallback(async (nextMode: "real" | "dummy") => {
    setIsSwitchingDataSource(true);
    dataSourceFeedback.clearMessage();

    try {
      await switchDataSourceMode(nextMode);
      await dispatch(loadDataSourceMode());
      reloadApp();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to switch data source.";
      dataSourceFeedback.setMessage({ text: message, tone: "error" });
      setIsSwitchingDataSource(false);
    }
  }, [dataSourceFeedback, dispatch, reloadApp]);

  const onToggleDummyData = useCallback((value: boolean) => {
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
            dataSourceFeedback.setMessage({ text: "Biometric confirmation is unavailable on this device.", tone: "error" });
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
          dataSourceFeedback.setMessage({ text: message, tone: "error" });
        }
      })();
      return;
    }

    setConfirmDataSourceMode(nextMode);
  }, [dataSourceFeedback, dataSourceMode, executeDataSourceSwitch, settings.biometricEnabled]);

  const onResetDummyData = useCallback(() => {
    setResetDummyDialogVisible(true);
  }, []);

  const handleDummyDataReset = useCallback(async (loadDummyData: boolean = false) => {
    setResetDummyDialogVisible(false);
    setIsSwitchingDataSource(true);
    dataSourceFeedback.clearMessage();

    try {
      await resetDummyDatabase(loadDummyData);
      reloadApp();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to reset dummy data.";
      dataSourceFeedback.setMessage({ text: message, tone: "error" });
      setIsSwitchingDataSource(false);
    }
  }, [dataSourceFeedback, reloadApp]);

  const handleSelectMonth = useCallback((month: string) => {
    void dispatch(setSelectedMonth(month));
    setMonthPickerVisible(false);
  }, [dispatch]);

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
            {downloadFeedback.message ? (
              <Text
                style={[
                  styles.inlineMessage,
                  { color: downloadFeedback.message.tone === "error" ? theme.colors.danger : theme.colors.success },
                ]}
              >
                {downloadFeedback.message.text}
              </Text>
            ) : null}
          </View>
        </SectionCard>

        <SectionCard title="Data source" subtitle="Switch between isolated real and dummy databases">
          <DataSourceSettingsSection
            isDummyMode={isDummyMode}
            isSwitchingDataSource={isSwitchingDataSource}
            dataSourceMessage={dataSourceFeedback.message}
            onToggleDummyData={onToggleDummyData}
            onResetDummyData={onResetDummyData}
          />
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
          <SettingsCategoryEditor
            defaultCategories={defaultCategories}
            customCategories={customCategories}
            iconOptions={iconOptions}
            colorOptions={colorOptions}
            isCategoryEditorVisible={isCategoryEditorVisible}
            name={categoryDraft.name}
            icon={categoryDraft.icon}
            color={categoryDraft.color}
            editingCategoryId={categoryDraft.editingCategoryId}
            categoryMessage={categoryFeedback.message}
            onNameChange={(value) => updateCategoryDraft({ name: value })}
            onIconChange={(value) => updateCategoryDraft({ icon: value })}
            onColorChange={(value) => updateCategoryDraft({ color: value })}
            onEditCategory={openEditCategory}
            onOpenCreate={openCreateCategory}
            onResetEditor={resetCategoryEditor}
            onSubmitCategory={() => void submitCategory()}
          />
        </SectionCard>

        <SettingsMonthPickerModal
          visible={monthPickerVisible}
          availableMonths={availableMonths}
          selectedMonth={settings.selectedMonth}
          onClose={() => setMonthPickerVisible(false)}
          onSelectMonth={handleSelectMonth}
        />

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
              onPress: () => void handleDummyDataReset(true),
            },
            {
              label: "Delete",
              variant: "danger",
              onPress: () => void handleDummyDataReset(false),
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
  pickerLabel: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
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
