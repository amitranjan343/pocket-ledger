import React, { memo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PrimaryButton } from "../PrimaryButton";
import { useAppTheme } from "../../theme/ThemeProvider";
import { Category } from "../../types";

interface SettingsCategoryEditorProps {
  defaultCategories: Category[];
  customCategories: Category[];
  iconOptions: string[];
  colorOptions: string[];
  isCategoryEditorVisible: boolean;
  name: string;
  icon: string;
  color: string;
  editingCategoryId: number | null;
  categoryMessage: { text: string; tone: "success" | "error" } | null;
  onNameChange: (value: string) => void;
  onIconChange: (value: string) => void;
  onColorChange: (value: string) => void;
  onEditCategory: (category: Category) => void;
  onOpenCreate: () => void;
  onResetEditor: () => void;
  onSubmitCategory: () => void;
}

export const SettingsCategoryEditor = memo(
  ({
    defaultCategories,
    customCategories,
    iconOptions,
    colorOptions,
    isCategoryEditorVisible,
    name,
    icon,
    color,
    editingCategoryId,
    categoryMessage,
    onNameChange,
    onIconChange,
    onColorChange,
    onEditCategory,
    onOpenCreate,
    onResetEditor,
    onSubmitCategory,
  }: SettingsCategoryEditorProps) => {
    const { theme } = useAppTheme();

    return (
      <>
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
              onPress={() => onEditCategory(category)}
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
            onPress={onOpenCreate}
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
              onChangeText={onNameChange}
              placeholder="Category name"
              placeholderTextColor={theme.colors.subtext}
              style={[styles.input, { backgroundColor: theme.colors.mutedSurface, color: theme.colors.text }]}
            />
            <Text style={[styles.pickerLabel, { color: theme.colors.subtext }]}>Choose an icon</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollOptionsWrap}>
              {iconOptions.map((option) => (
                <Pressable
                  key={option}
                  onPress={() => onIconChange(option)}
                  style={[styles.iconChip, { backgroundColor: icon === option ? theme.colors.primary : theme.colors.mutedSurface }]}
                >
                  <Ionicons
                    name={option as keyof typeof Ionicons.glyphMap}
                    size={18}
                    color={icon === option ? "#FFFFFF" : theme.colors.text}
                  />
                </Pressable>
              ))}
            </ScrollView>
            <Text style={[styles.pickerLabel, { color: theme.colors.subtext }]}>Choose a color</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollOptionsWrap}>
              {colorOptions.map((option) => (
                <Pressable
                  key={option}
                  onPress={() => onColorChange(option)}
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
                <PrimaryButton title="Cancel" variant="secondary" onPress={onResetEditor} />
              </View>
              <View style={styles.categoryActionButton}>
                <PrimaryButton
                  title={editingCategoryId !== null ? "Update Category" : "Add Category"}
                  onPress={onSubmitCategory}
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
      </>
    );
  },
);

const styles = StyleSheet.create({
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
  scrollOptionsWrap: {
    flexDirection: "row",
    gap: 10,
    paddingRight: 6,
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
  inlineMessage: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    textAlign: "center",
    alignSelf: "center",
    marginTop: 4,
  },
});
