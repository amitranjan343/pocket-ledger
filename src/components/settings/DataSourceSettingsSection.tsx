import React, { memo } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { PrimaryButton } from "../PrimaryButton";
import { useAppTheme } from "../../theme/ThemeProvider";

interface DataSourceSettingsSectionProps {
  isDummyMode: boolean;
  isSwitchingDataSource: boolean;
  dataSourceMessage: { text: string; tone: "success" | "error" } | null;
  onToggleDummyData: (value: boolean) => void;
  onResetDummyData: () => void;
}

export const DataSourceSettingsSection = memo(
  ({
    isDummyMode,
    isSwitchingDataSource,
    dataSourceMessage,
    onToggleDummyData,
    onResetDummyData,
  }: DataSourceSettingsSectionProps) => {
    const { theme } = useAppTheme();

    return (
      <>
        <View style={styles.row}>
          <View style={styles.rowTextWrap}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Use Dummy Data</Text>
            <Text style={[styles.rowMeta, { color: theme.colors.subtext }]}>
              {isDummyMode ? "Dummy database active" : "Real database active"}
            </Text>
          </View>
          <Switch
            value={isDummyMode}
            onValueChange={onToggleDummyData}
            disabled={isSwitchingDataSource}
            trackColor={{ true: theme.colors.primary }}
          />
        </View>

        {isDummyMode ? (
          <PrimaryButton
            title={isSwitchingDataSource ? "Working..." : "Reset Dummy Data"}
            variant="secondary"
            onPress={onResetDummyData}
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
      </>
    );
  },
);

const styles = StyleSheet.create({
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
  inlineMessage: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    textAlign: "center",
    alignSelf: "center",
    marginTop: 4,
  },
});
