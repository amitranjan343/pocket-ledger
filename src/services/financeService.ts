import { getDatabase } from "./database";
import { Budget, Category, Settings, Transaction } from "../types";

export const financeService = {
  async getCategories() {
    const db = await getDatabase();
    return db.getAllAsync<Category>("SELECT * FROM categories ORDER BY name ASC");
  },

  async addCategory(category: Omit<Category, "id" | "isDefault">) {
    const db = await getDatabase();
    const result = await db.runAsync(
      "INSERT INTO categories (name, icon, color, isDefault) VALUES (?, ?, ?, 0)",
      [category.name, category.icon, category.color],
    );
    return {
      id: result.lastInsertRowId,
      ...category,
      isDefault: 0,
    } as Category;
  },

  async getTransactions() {
    const db = await getDatabase();
    return db.getAllAsync<Transaction>("SELECT * FROM transactions ORDER BY date DESC");
  },

  async saveTransaction(transaction: Omit<Transaction, "id"> & { id?: number }) {
    const db = await getDatabase();

    if (transaction.id) {
      await db.runAsync(
        "UPDATE transactions SET amount = ?, categoryId = ?, date = ?, notes = ?, type = ? WHERE id = ?",
        [transaction.amount, transaction.categoryId, transaction.date, transaction.notes, transaction.type, transaction.id],
      );
      return transaction as Transaction;
    }

    const result = await db.runAsync(
      "INSERT INTO transactions (amount, categoryId, date, notes, type) VALUES (?, ?, ?, ?, ?)",
      [transaction.amount, transaction.categoryId, transaction.date, transaction.notes, transaction.type],
    );

    return {
      ...transaction,
      id: result.lastInsertRowId,
    } as Transaction;
  },

  async deleteTransaction(id: number) {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM transactions WHERE id = ?", [id]);
    return id;
  },

  async getBudgets() {
    const db = await getDatabase();
    return db.getAllAsync<Budget>("SELECT * FROM budgets ORDER BY categoryId ASC");
  },

  async saveBudget(budget: Omit<Budget, "id"> & { id?: number }) {
    const db = await getDatabase();

    if (budget.id) {
      await db.runAsync(
        "UPDATE budgets SET categoryId = ?, month = ?, limitAmount = ?, warningThreshold = ?, notes = ? WHERE id = ?",
        [budget.categoryId, budget.month, budget.limitAmount, budget.warningThreshold, budget.notes, budget.id],
      );
      return budget as Budget;
    }

    const result = await db.runAsync(
      "INSERT INTO budgets (categoryId, month, limitAmount, warningThreshold, notes) VALUES (?, ?, ?, ?, ?)",
      [budget.categoryId, budget.month, budget.limitAmount, budget.warningThreshold, budget.notes],
    );
    return {
      ...budget,
      id: result.lastInsertRowId,
    } as Budget;
  },

  async getSettings() {
    const db = await getDatabase();
    const settings = await db.getFirstAsync<{
      biometricEnabled: number;
      themePreference: Settings["themePreference"];
    }>("SELECT biometricEnabled, themePreference FROM settings WHERE id = 1");

    return {
      biometricEnabled: Boolean(settings?.biometricEnabled),
      themePreference: settings?.themePreference ?? "system",
    } as Settings;
  },

  async saveSettings(settings: Settings) {
    const db = await getDatabase();
    await db.runAsync(
      "INSERT OR REPLACE INTO settings (id, biometricEnabled, themePreference) VALUES (1, ?, ?)",
      [Number(settings.biometricEnabled), settings.themePreference],
    );
    return settings;
  },
};
