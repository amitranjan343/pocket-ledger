import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SQLite from "expo-sqlite";
import { seedBudgets as dummyBudgets, seedTransactions as dummyTransactions } from "../utils/dummy_data";
import { seedCategories, seedSettings } from "../utils/seed";

export type DataSourceMode = "real" | "dummy";

const DATA_SOURCE_MODE_KEY = "pocketledger.dataSourceMode";
const BIOMETRIC_ENABLED_KEY = "pocketledger.biometricEnabled";
const THEME_PREFERENCE_KEY = "pocketledger.themePreference";
const REAL_DB_NAME = "pocketledger-real.db";
const DUMMY_DB_NAME = "pocketledger-dummy.db";

let database: SQLite.SQLiteDatabase | null = null;
let activeDatabaseName: string | null = null;

export const initializeAppConfig = async () => {
  const currentMode = await AsyncStorage.getItem(DATA_SOURCE_MODE_KEY);
  if (!currentMode) {
    await AsyncStorage.setItem(DATA_SOURCE_MODE_KEY, "real");
  }

  const biometricEnabled = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
  if (biometricEnabled === null) {
    await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, String(seedSettings.biometricEnabled));
  }

  const themePreference = await AsyncStorage.getItem(THEME_PREFERENCE_KEY);
  if (!themePreference) {
    await AsyncStorage.setItem(THEME_PREFERENCE_KEY, seedSettings.themePreference);
  }
};

export const getDataSourceMode = async (): Promise<DataSourceMode> => {
  await initializeAppConfig();
  const value = await AsyncStorage.getItem(DATA_SOURCE_MODE_KEY);
  return value === "dummy" ? "dummy" : "real";
};

export const setDataSourceMode = async (mode: DataSourceMode) => {
  await initializeAppConfig();
  await AsyncStorage.setItem(DATA_SOURCE_MODE_KEY, mode);
};

export const getGlobalPreferences = async () => {
  await initializeAppConfig();
  const [biometricEnabled, themePreference] = await Promise.all([
    AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY),
    AsyncStorage.getItem(THEME_PREFERENCE_KEY),
  ]);

  return {
    biometricEnabled: biometricEnabled === "true",
    themePreference: themePreference ?? seedSettings.themePreference,
  };
};

export const saveGlobalPreferences = async ({
  biometricEnabled,
  themePreference,
}: {
  biometricEnabled: boolean;
  themePreference: string;
}) => {
  await initializeAppConfig();
  await Promise.all([
    AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, String(biometricEnabled)),
    AsyncStorage.setItem(THEME_PREFERENCE_KEY, themePreference),
  ]);
};

const getDatabaseNameForMode = (mode: DataSourceMode) => (mode === "dummy" ? DUMMY_DB_NAME : REAL_DB_NAME);

export const closeActiveDatabaseConnection = async () => {
  if (database) {
    await database.closeAsync();
    database = null;
    activeDatabaseName = null;
  }
};

export const getDatabase = async () => {
  const mode = await getDataSourceMode();
  const nextDatabaseName = getDatabaseNameForMode(mode);

  if (!database || activeDatabaseName !== nextDatabaseName) {
    if (database) {
      await database.closeAsync();
    }
    database = await SQLite.openDatabaseAsync(nextDatabaseName);
    activeDatabaseName = nextDatabaseName;
  }

  return database;
};

const ensureSchema = async (db: SQLite.SQLiteDatabase) => {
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
  `);
};

const seedBaseData = async (db: SQLite.SQLiteDatabase) => {
  for (const category of seedCategories) {
    await db.runAsync(
      "INSERT INTO categories (name, icon, color, isDefault) VALUES (?, ?, ?, ?)",
      [category.name, category.icon, category.color, category.isDefault],
    );
  }
};

const buildCategoryMap = async (db: SQLite.SQLiteDatabase) => {
  const categoryRows = await db.getAllAsync<{ id: number; name: string }>("SELECT id, name FROM categories");
  return categoryRows.reduce<Record<string, number>>((accumulator, category) => {
    accumulator[category.name] = category.id;
    return accumulator;
  }, {});
};

const seedDummyContent = async (db: SQLite.SQLiteDatabase) => {
  const categoryMap = await buildCategoryMap(db);

  for (const transaction of dummyTransactions(categoryMap)) {
    if (new Date(transaction.date) <= new Date()) {         // Only insert transactions that are dated today or in the past
      await db.runAsync(
        "INSERT INTO transactions (amount, categoryId, date, notes, type) VALUES (?, ?, ?, ?, ?)",
        [transaction.amount, transaction.categoryId, transaction.date, transaction.notes, transaction.type],
      );
    }
  }

  for (const budget of dummyBudgets(categoryMap)) {
    await db.runAsync(
      "INSERT INTO budgets (categoryId, month, limitAmount, warningThreshold, notes) VALUES (?, ?, ?, ?, ?)",
      [budget.categoryId, budget.month, budget.limitAmount, budget.warningThreshold, budget.notes],
    );
  }
};

export const initializeDatabase = async (loadDummyData: boolean = true) => {
  await initializeAppConfig();
  const mode = await getDataSourceMode();
  const db = await getDatabase();
  await ensureSchema(db);

  const existingCategories = await db.getFirstAsync<{ count: number }>("SELECT COUNT(*) as count FROM categories");
  if ((existingCategories?.count ?? 0) > 0) {
    return;
  }

  await seedBaseData(db);

  if (mode === "dummy" && loadDummyData) {
    await seedDummyContent(db);
  }
};

export const resetDummyDatabase = async (loadDummyData: boolean = true) => {
  const previousMode = await getDataSourceMode();

  await closeActiveDatabaseConnection();
  await setDataSourceMode("dummy");

  const db = await SQLite.openDatabaseAsync(DUMMY_DB_NAME);
  await db.execAsync(`
    DROP TABLE IF EXISTS transactions;
    DROP TABLE IF EXISTS budgets;
    DROP TABLE IF EXISTS categories;
  `);
  await db.closeAsync();

  await closeActiveDatabaseConnection();
  await initializeDatabase(loadDummyData);

  if (previousMode !== "dummy") {
    await closeActiveDatabaseConnection();
    await setDataSourceMode(previousMode);
  }
};

export const switchDataSourceMode = async (nextMode: DataSourceMode) => {
  const previousMode = await getDataSourceMode();
  if (previousMode === nextMode) {
    return nextMode;
  }

  await closeActiveDatabaseConnection();

  try {
    await setDataSourceMode(nextMode);
    await initializeDatabase();
    await closeActiveDatabaseConnection();
    return nextMode;
  } catch (error) {
    await closeActiveDatabaseConnection();
    await setDataSourceMode(previousMode);
    throw error;
  }
};
