import { getDatabase, getGlobalPreferences, saveGlobalPreferences } from "./database";
import { Budget, Category, Settings, Transaction } from "../types";
import { compareMonthKeysDesc, getCurrentMonthKey } from "../utils/date";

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

  async updateCategory(category: Pick<Category, "id" | "name" | "icon" | "color">) {
    const db = await getDatabase();
    await db.runAsync("UPDATE categories SET name = ?, icon = ?, color = ? WHERE id = ? AND isDefault = 0", [
      category.name,
      category.icon,
      category.color,
      category.id,
    ]);

    return {
      ...category,
      isDefault: 0,
    } as Category;
  },

  async getTransactions(month = getCurrentMonthKey()) {
    const db = await getDatabase();
    return db.getAllAsync<Transaction>(
      "SELECT * FROM transactions WHERE substr(date, 1, 7) = ? ORDER BY date DESC",
      [month],
    );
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

  async saveTransactions(transactions: Omit<Transaction, "id">[]) {
    const savedTransactions: Transaction[] = [];

    for (const transaction of transactions) {
      const savedTransaction = await this.saveTransaction(transaction);
      savedTransactions.push(savedTransaction);
    }

    return savedTransactions;
  },

  async deleteTransaction(id: number) {
    const db = await getDatabase();
    await db.runAsync("DELETE FROM transactions WHERE id = ?", [id]);
    return id;
  },

  async getBudgets(month = getCurrentMonthKey()) {
    const db = await getDatabase();
    return db.getAllAsync<Budget>("SELECT * FROM budgets WHERE month = ? ORDER BY categoryId ASC", [month]);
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
    const globalPreferences = await getGlobalPreferences();

    return {
      biometricEnabled: globalPreferences.biometricEnabled,
      themePreference: globalPreferences.themePreference as Settings["themePreference"],
    } as Settings;
  },

  async saveSettings(settings: Settings) {
    await saveGlobalPreferences({
      biometricEnabled: settings.biometricEnabled,
      themePreference: settings.themePreference,
    });
    return settings;
  },

  async getAvailableMonths() {
    const db = await getDatabase();
    const currentMonth = getCurrentMonthKey();
    const rows = await db.getAllAsync<{ month: string }>(
      `
        SELECT DISTINCT month FROM (
          SELECT substr(date, 1, 7) AS month FROM transactions
          UNION
          SELECT month FROM budgets
        )
        WHERE month <= ?
        ORDER BY month DESC
      `,
      [currentMonth],
    );

    return Array.from(new Set([currentMonth, ...rows.map((row) => row.month)])).sort(compareMonthKeysDesc);
  },
};
