import { Category, Transaction, TransactionFilters, TransactionType } from "../types";
import { formatDisplayDate, getMonthKey, parseTransactionDate } from "../utils/date";

export type TransactionListItem =
  | {
      id: string;
      type: "header";
      title: string;
      amount: number;
    }
  | {
      id: string;
      type: "transaction";
      groupTitle: string;
      transaction: Transaction;
    };

const getSelectedTypes = (typeFilter: "all" | TransactionType) =>
  typeFilter === "all" ? (["expense", "income"] as TransactionType[]) : [typeFilter];

export const deriveAvailableFilterCategories = ({
  allTransactions,
  categories,
  month,
  typeFilter,
}: {
  allTransactions: Transaction[];
  categories: Category[];
  month: string;
  typeFilter: TransactionFilters["type"];
}) => {
  const selectedTypes = getSelectedTypes(typeFilter);
  const categoryIds = new Set(
    allTransactions
      .filter((transaction) => selectedTypes.includes(transaction.type) && getMonthKey(transaction.date) === month)
      .map((transaction) => transaction.categoryId),
  );

  return categories.filter((category) => categoryIds.has(category.id));
};

export const getDateGroupTitle = (date: string) => {
  const source = parseTransactionDate(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sourceKey = source.toDateString();
  if (sourceKey === today.toDateString()) {
    return "Today";
  }
  if (sourceKey === yesterday.toDateString()) {
    return "Yesterday";
  }

  return formatDisplayDate(date);
};

export const buildTransactionListItems = (transactions: Transaction[]): TransactionListItem[] => {
  const items: TransactionListItem[] = [];
  let currentGroupTitle: string | null = null;
  let currentGroupAmount = 0;
  let currentGroupItems: TransactionListItem[] = [];

  const flushGroup = () => {
    if (!currentGroupTitle) {
      return;
    }

    items.push({
      id: `header-${currentGroupTitle}`,
      type: "header",
      title: currentGroupTitle,
      amount: currentGroupAmount,
    });
    items.push(...currentGroupItems);
  };

  for (const transaction of transactions) {
    const groupTitle = getDateGroupTitle(transaction.date);

    if (groupTitle !== currentGroupTitle) {
      flushGroup();
      currentGroupTitle = groupTitle;
      currentGroupAmount = 0;
      currentGroupItems = [];
    }

    currentGroupAmount += transaction.type === "expense" ? transaction.amount : -transaction.amount;
    currentGroupItems.push({
      id: `transaction-${transaction.id}`,
      type: "transaction",
      groupTitle,
      transaction,
    });
  }

  flushGroup();
  return items;
};

export const toggleTypeFilter = (selectedTypes: TransactionType[], nextType: TransactionType): "all" | TransactionType => {
  const hasType = selectedTypes.includes(nextType);
  const nextSelection = hasType
    ? selectedTypes.filter((type) => type !== nextType)
    : [...selectedTypes, nextType];

  if (nextSelection.length === 0 || nextSelection.length === 2) {
    return "all";
  }

  return nextSelection[0];
};

export const toggleCategoryFilter = (selectedCategoryIds: number[], categoryId: number, allCategoryIds: number[]) => {
  if (selectedCategoryIds.length === 0) {
    return allCategoryIds.filter((id) => id !== categoryId);
  }

  const hasCategory = selectedCategoryIds.includes(categoryId);
  if (hasCategory) {
    const nextSelection = selectedCategoryIds.filter((id) => id !== categoryId);
    return nextSelection.length === 0 ? [] : nextSelection;
  }

  const nextSelection = [...selectedCategoryIds, categoryId];
  return nextSelection.length === allCategoryIds.length ? [] : nextSelection;
};

export const getSelectedTransactionTypes = getSelectedTypes;
