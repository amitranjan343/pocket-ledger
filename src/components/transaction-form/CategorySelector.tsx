import React, { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Category } from "../../types";
import { useAppTheme } from "../../theme/ThemeProvider";

const DEFAULT_CATEGORY_ICON: keyof typeof Ionicons.glyphMap = "pricetag-outline";

interface CategorySelectorProps {
  categories: Category[];
  selectedCategoryId: number | null;
  themeTextColor: string;
  onSelectCategory: (categoryId: number) => void;
}

export const CategorySelector = memo(
  ({ categories, selectedCategoryId, themeTextColor, onSelectCategory }: CategorySelectorProps) => {
    const { theme } = useAppTheme();

    return (
      <View style={styles.categoriesWrap}>
        {categories.map((category) => {
          const active = selectedCategoryId === category.id;

          return (
            <Pressable
              key={category.id}
              onPress={() => onSelectCategory(category.id)}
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
    );
  },
);

const styles = StyleSheet.create({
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
