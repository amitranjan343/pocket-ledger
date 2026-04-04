import { Budget, Category, Settings, Transaction } from "../types";
import { getCurrentMonthKey } from "./date";

export const currentMonth = getCurrentMonthKey();

export const seedCategories: Omit<Category, "id">[] = [
  { name: "Food", icon: "restaurant-outline", color: "#D96C54", isDefault: 1 },
  { name: "Travel", icon: "airplane-outline", color: "#3B82F6", isDefault: 1 },
  { name: "Bills", icon: "receipt-outline", color: "#F59E0B", isDefault: 1 },
  { name: "Shopping", icon: "bag-handle-outline", color: "#8B5CF6", isDefault: 1 },
  { name: "Health", icon: "medkit-outline", color: "#EF4444", isDefault: 1 },
  {name: "Misc", icon: "ellipsis-horizontal-outline", color: "#6B7280", isDefault: 1},
];

export const seedSettings: Settings = {
  biometricEnabled: false,
  themePreference: "system",
  selectedMonth: currentMonth,
};
