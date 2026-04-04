import * as FileSystem from "expo-file-system/legacy";
import { Budget, Category, Transaction } from "../types";
import { formatDisplayDate, getMonthLabel } from "./date";

const escapeCsvCell = (value: string | number) => {
  const serialized = String(value ?? "");
  if (serialized.includes(",") || serialized.includes('"') || serialized.includes("\n")) {
    return `"${serialized.replace(/"/g, '""')}"`;
  }

  return serialized;
};

export const buildMonthlyExportCsv = ({
  month,
  transactions,
  budgets,
  categories,
}: {
  month: string;
  transactions: Transaction[];
  budgets: Budget[];
  categories: Category[];
}) => {
  const lines = [
    ["recordType", "month", "date", "transactionType", "category", "amount", "notes", "warningThreshold"].join(","),
  ];

  for (const transaction of transactions) {
    const category = categories.find((item) => item.id === transaction.categoryId);
    lines.push(
      [
        "transaction",
        getMonthLabel(month),
        formatDisplayDate(transaction.date),
        transaction.type,
        category?.name ?? "Unknown",
        transaction.amount,
        transaction.notes,
        "",
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  for (const budget of budgets) {
    const category = categories.find((item) => item.id === budget.categoryId);
    lines.push(
      [
        "budget",
        getMonthLabel(month),
        "",
        "",
        category?.name ?? "Overall",
        budget.limitAmount,
        budget.notes,
        budget.warningThreshold,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  return lines.join("\n");
};

export const saveMonthlyExportCsv = async ({
  month,
  transactions,
  budgets,
  categories,
}: {
  month: string;
  transactions: Transaction[];
  budgets: Budget[];
  categories: Category[];
}) => {
  const csv = buildMonthlyExportCsv({
    month,
    transactions,
    budgets,
    categories,
  });

  if (!FileSystem.documentDirectory) {
    throw new Error("Local document storage is unavailable on this device.");
  }

  const fileName = `pocketledger-${month}.csv`;
  const fileUri = `${FileSystem.documentDirectory}${fileName}`;

  await FileSystem.writeAsStringAsync(fileUri, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return {
    fileName,
    fileUri,
  };
};
