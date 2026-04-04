import React, { useState } from "react";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Ionicons } from "@expo/vector-icons";
import { ReadOnlyBanner } from "../components/ReadOnlyBanner";
import { ScreenContainer } from "../components/ScreenContainer";
import { SectionCard } from "../components/SectionCard";
import { PrimaryButton } from "../components/PrimaryButton";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addCategory } from "../store/categoriesSlice";
import { saveSettings, selectAvailableMonths, selectIsReadOnlyMode, setSelectedMonth } from "../store/settingsSlice";
import { ThemePreference } from "../types";
import { useAppTheme } from "../theme/ThemeProvider";
import { buildMonthlyExportCsv } from "../utils/csv";
import { getCurrentMonthKey, getMonthLabel } from "../utils/date";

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
  const isReadOnly = useAppSelector(selectIsReadOnlyMode);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(iconOptions[0]);
  const [color, setColor] = useState(colorOptions[0]);

  const updateBiometric = async (enabled: boolean) => {
    if (enabled) {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        Alert.alert("Biometrics unavailable", "This device does not support fingerprint or face unlock.");
        return;
      }
    }

    await dispatch(saveSettings({ ...settings, biometricEnabled: enabled }));
  };

  const submitCategory = async () => {
    if (isReadOnly) {
      return;
    }

    if (!name.trim()) {
      Alert.alert("Enter a category name");
      return;
    }

    await dispatch(
      addCategory({
        name: name.trim(),
        icon,
        color,
      }),
    );

    setName("");
  };

  const exportSelectedMonthCsv = async () => {
    const csv = buildMonthlyExportCsv({
      month: settings.selectedMonth,
      transactions,
      budgets,
      categories,
    });

    await Share.share({
      title: `${getMonthLabel(settings.selectedMonth)} export`,
      message: csv,
      url: `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`,
    });
  };

  return (
    <ScreenContainer>
      {isReadOnly ? <ReadOnlyBanner label={`Viewing ${getMonthLabel(settings.selectedMonth)} data in read-only mode.`} /> : null}

      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Settings</Text>
        <Text style={[styles.caption, { color: theme.colors.subtext }]}>
          Personalize the theme, choose the active month, and manage categories.
        </Text>
      </View>

      <SectionCard title="Month view" subtitle="Switch between the current month and historical snapshots">
        <View style={styles.monthList}>
          {availableMonths.map((month) => {
            const active = settings.selectedMonth === month;
            const isCurrent = month === getCurrentMonthKey();
            return (
              <Pressable
                key={month}
                onPress={() => void dispatch(setSelectedMonth(month))}
                style={[styles.monthOption, { backgroundColor: active ? theme.colors.primary : theme.colors.mutedSurface }]}
              >
                <View style={styles.monthOptionText}>
                  <Text style={{ color: active ? "#FFFFFF" : theme.colors.text, fontWeight: "700" }}>{getMonthLabel(month)}</Text>
                  <Text style={{ color: active ? "rgba(255,255,255,0.85)" : theme.colors.subtext, fontSize: 12 }}>
                    {isCurrent ? "Editable current month" : "Read-only historical view"}
                  </Text>
                </View>
                {active ? <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" /> : null}
              </Pressable>
            );
          })}

          {isReadOnly ? <PrimaryButton title="Export CSV" variant="secondary" onPress={() => void exportSelectedMonthCsv()} /> : null}
        </View>
      </SectionCard>

      <SectionCard title="Appearance" subtitle="Choose your preferred theme">
        <View style={styles.segmentWrap}>
          {(["system", "light", "dark"] as ThemePreference[]).map((preference) => {
            const active = settings.themePreference === preference;
            return (
              <Pressable
                key={preference}
                disabled={isReadOnly}
                onPress={() => void dispatch(saveSettings({ ...settings, themePreference: preference }))}
                style={[
                  styles.segment,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.mutedSurface,
                    opacity: isReadOnly ? 0.55 : 1,
                  },
                ]}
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
            disabled={isReadOnly}
            trackColor={{ true: theme.colors.primary }}
          />
        </View>
      </SectionCard>

      <SectionCard title="Custom categories" subtitle={`You currently have ${categories.length} categories`}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Category name"
          placeholderTextColor={theme.colors.subtext}
          editable={!isReadOnly}
          style={[styles.input, { backgroundColor: theme.colors.mutedSurface, color: theme.colors.text }]}
        />
        <Text style={[styles.pickerLabel, { color: theme.colors.subtext }]}>Choose an icon</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollOptionsWrap}>
          {iconOptions.map((option) => (
            <Pressable
              key={option}
              disabled={isReadOnly}
              onPress={() => setIcon(option)}
              style={[
                styles.iconChip,
                { backgroundColor: icon === option ? theme.colors.primary : theme.colors.mutedSurface, opacity: isReadOnly ? 0.55 : 1 },
              ]}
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
              disabled={isReadOnly}
              onPress={() => setColor(option)}
              style={[
                styles.colorChip,
                {
                  backgroundColor: option,
                  borderColor: color === option ? theme.colors.text : "transparent",
                  opacity: isReadOnly ? 0.55 : 1,
                },
              ]}
            />
          ))}
        </ScrollView>
        <PrimaryButton title="Add Category" onPress={() => void submitCategory()} disabled={isReadOnly} />
      </SectionCard>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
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
  monthList: {
    gap: 10,
  },
  monthOption: {
    borderRadius: 18,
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
});
