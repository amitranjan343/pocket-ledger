import { Budget, Category, Settings, Transaction } from "../types";
import { getCurrentMonthKey } from "./date";

const currentMonth = getCurrentMonthKey();

export const seedCategories: Omit<Category, "id">[] = [
  { name: "Food", icon: "restaurant-outline", color: "#D96C54", isDefault: 1 },
  { name: "Travel", icon: "airplane-outline", color: "#3B82F6", isDefault: 1 },
  { name: "Bills", icon: "receipt-outline", color: "#F59E0B", isDefault: 1 },
  { name: "Shopping", icon: "bag-handle-outline", color: "#8B5CF6", isDefault: 1 },
  { name: "Salary", icon: "wallet-outline", color: "#16A34A", isDefault: 1 },
  { name: "Health", icon: "medkit-outline", color: "#EF4444", isDefault: 1 },
  {name: "Misc", icon: "ellipsis-horizontal-outline", color: "#6B7280", isDefault: 1},
];

export const seedTransactions = (categoryMap: Record<string, number>): Omit<Transaction, "id">[] => [
  {
    amount: 85000,
    categoryId: categoryMap.Salary,
    date: `${currentMonth}-01T09:00:00.000Z`,
    notes: "Monthly salary",
    type: "income",
  },
  {
    amount: 480,
    categoryId: categoryMap.Food,
    date: `${currentMonth}-03T13:30:00.000Z`,
    notes: "Lunch with team",
    type: "expense",
  },
  {
    amount: 2200,
    categoryId: categoryMap.Bills,
    date: `${currentMonth}-05T07:00:00.000Z`,
    notes: "Electricity bill",
    type: "expense",
  },
  {
    amount: 1500,
    categoryId: categoryMap.Travel,
    date: `${currentMonth}-07T17:45:00.000Z`,
    notes: "Metro recharge and cab",
    type: "expense",
  },
  {
    amount: 3200,
    categoryId: categoryMap.Shopping,
    date: `${currentMonth}-10T12:00:00.000Z`,
    notes: "Home essentials",
    type: "expense",
  },
  {
    amount: 900,
    categoryId: categoryMap.Health,
    date: `${currentMonth}-12T10:15:00.000Z`,
    notes: "Pharmacy",
    type: "expense",
  },
];

export const seedBudgets = (categoryMap: Record<string, number>): Omit<Budget, "id">[] => [
  {
    categoryId: categoryMap.Misc,
    month: currentMonth,
    limitAmount: 25000,
    warningThreshold: 0.8,
    notes: "Flexible spending cushion",
  },
  {
    categoryId: categoryMap.Food,
    month: currentMonth,
    limitAmount: 6000,
    warningThreshold: 0.75,
    notes: "Dining and grocery top-ups",
  },
  {
    categoryId: categoryMap.Travel,
    month: currentMonth,
    limitAmount: 5000,
    warningThreshold: 0.8,
    notes: "Metro, cabs, and recharge",
  },
  {
    categoryId: categoryMap.Bills,
    month: currentMonth,
    limitAmount: 7000,
    warningThreshold: 0.9,
    notes: "Utilities and recurring payments",
  },
];

export const seedSettings: Settings = {
  biometricEnabled: false,
  themePreference: "system",
  selectedMonth: currentMonth,
};
