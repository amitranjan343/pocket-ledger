import React, { memo } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeProvider";
import { getCurrentMonthKey, getMonthLabel } from "../../utils/date";

interface SettingsMonthPickerModalProps {
  visible: boolean;
  availableMonths: string[];
  selectedMonth: string;
  onClose: () => void;
  onSelectMonth: (month: string) => void;
}

export const SettingsMonthPickerModal = memo(
  ({ visible, availableMonths, selectedMonth, onClose, onSelectMonth }: SettingsMonthPickerModalProps) => {
    const { theme } = useAppTheme();

    return (
      <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.modalWrap}>
          <Pressable style={styles.backdrop} onPress={onClose} />
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Choose month</Text>
              <Pressable onPress={onClose}>
                <Ionicons name="close-outline" size={24} color={theme.colors.text} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {availableMonths.map((month) => {
                const active = selectedMonth === month;
                const isCurrent = month === getCurrentMonthKey();

                return (
                  <Pressable
                    key={month}
                    onPress={() => onSelectMonth(month)}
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
  monthOptionText: {
    flex: 1,
    gap: 2,
  },
  optionText: {
    fontSize: 15,
    fontWeight: "600",
  },
  optionMeta: {
    fontSize: 12,
  },
});
