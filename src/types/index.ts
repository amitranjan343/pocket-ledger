export type TransactionType = "income" | "expense";

export type ThemePreference = "system" | "light" | "dark";

export interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  isDefault: number;
}

export interface Transaction {
  id: number;
  amount: number;
  categoryId: number;
  date: string;
  notes: string;
  type: TransactionType;
}

export interface Budget {
  id: number;
  categoryId: number | null;
  month: string;
  limitAmount: number;
  warningThreshold: number;
  notes: string;
}

export interface Settings {
  biometricEnabled: boolean;
  themePreference: ThemePreference;
}

export interface TransactionFilters {
  type: "all" | TransactionType;
  categoryIds: number[];
}

export interface TransactionFormValues {
  id?: number;
  amount: string;
  categoryId: number | null;
  date: string;
  notes: string;
  type: TransactionType;
}

export interface TransactionEntryFormValues {
  amount: string;
  categoryId: number | null;
  date: string;
  notes: string;
}

export interface TransactionBatchFormValues {
  type: TransactionType;
  entries: TransactionEntryFormValues[];
}
