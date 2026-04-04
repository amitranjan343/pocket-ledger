import * as SQLite from "expo-sqlite";
import {  seedCategories, seedSettings } from "../utils/seed";
import { seedBudgets, seedTransactions } from "../utils/dummy_data";

let database: SQLite.SQLiteDatabase | null = null;

export const getDatabase = async () => {
  if (!database) {
    database = await SQLite.openDatabaseAsync("pocketledger.db");
  }

  return database;
};

export const initializeDatabase = async (add_dummy:boolean = false) => {
  const db = await getDatabase();

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      isDefault INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      categoryId INTEGER NOT NULL,
      date TEXT NOT NULL,
      notes TEXT,
      type TEXT NOT NULL,
      FOREIGN KEY (categoryId) REFERENCES categories(id)
    );
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      categoryId INTEGER,
      month TEXT NOT NULL,
      limitAmount REAL NOT NULL,
      warningThreshold REAL NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (categoryId) REFERENCES categories(id)
    );
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      biometricEnabled INTEGER NOT NULL DEFAULT 0,
      themePreference TEXT NOT NULL DEFAULT 'system',
      selectedMonth TEXT NOT NULL DEFAULT ''
    );
  `);

  const budgetColumns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(budgets)");
  const hasNotesColumn = budgetColumns.some((column) => column.name === "notes");
  if (!hasNotesColumn) {
    await db.execAsync("ALTER TABLE budgets ADD COLUMN notes TEXT NOT NULL DEFAULT ''");
  }

  const settingsColumns = await db.getAllAsync<{ name: string }>("PRAGMA table_info(settings)");
  const hasSelectedMonthColumn = settingsColumns.some((column) => column.name === "selectedMonth");
  if (!hasSelectedMonthColumn) {
    await db.execAsync("ALTER TABLE settings ADD COLUMN selectedMonth TEXT NOT NULL DEFAULT ''");
  }

  const existingCategories = await db.getFirstAsync<{ count: number }>("SELECT COUNT(*) as count FROM categories");

  if ((existingCategories?.count ?? 0) > 0) {
    return;
  }

  // Seed a first-run dataset so the charts, reports, and budgets are immediately usable.
  for (const category of seedCategories) {
    await db.runAsync(
      "INSERT INTO categories (name, icon, color, isDefault) VALUES (?, ?, ?, ?)",
      [category.name, category.icon, category.color, category.isDefault],
    );
  }

  const categoryRows = await db.getAllAsync<{ id: number; name: string }>("SELECT id, name FROM categories");
  const categoryMap = categoryRows.reduce<Record<string, number>>((accumulator, category) => {
    accumulator[category.name] = category.id;
    return accumulator;
  }, {});

  if (add_dummy) {
    // Insert dummy transactions and budgets to make the app feel more alive for demo launch.
    for (const transaction of seedTransactions(categoryMap)) {
      await db.runAsync(
        "INSERT INTO transactions (amount, categoryId, date, notes, type) VALUES (?, ?, ?, ?, ?)",
        [transaction.amount, transaction.categoryId, transaction.date, transaction.notes, transaction.type],
      );
    }
    for (const budget of seedBudgets(categoryMap)) {
      await db.runAsync(
        "INSERT INTO budgets (categoryId, month, limitAmount, warningThreshold, notes) VALUES (?, ?, ?, ?, ?)",
        [budget.categoryId, budget.month, budget.limitAmount, budget.warningThreshold, budget.notes],
      );
    }
  }

  await db.runAsync(
    "INSERT INTO settings (id, biometricEnabled, themePreference, selectedMonth) VALUES (1, ?, ?, ?)",
    [Number(seedSettings.biometricEnabled), seedSettings.themePreference, seedSettings.selectedMonth],
  );
};
