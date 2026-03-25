import { Budget, Category, Transaction } from "../types";
import { getCurrentMonthKey, getLast7Dates, getMonthKey } from "./date";

const getMonthlyExpenseTransactions = (transactions: Transaction[], month: string) =>
  transactions.filter((transaction) => transaction.type === "expense" && getMonthKey(transaction.date) === month);

export const calculateExpenses = (transactions: Transaction[], month = getCurrentMonthKey()) => {
  const today = new Date();
  const daysSinceSunday = today.getDay();
  const startOfWeek = new Date(today);
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(today.getDate() - daysSinceSunday);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);

  const monthlyExpenses = getMonthlyExpenseTransactions(transactions, month);

  const expenses = monthlyExpenses.reduce((sum, transaction) => sum + transaction.amount, 0);
  const currentWeekExpenses = monthlyExpenses
    .filter((transaction) => {
      const transactionDate = new Date(transaction.date);
      return transactionDate >= startOfWeek && transactionDate < endOfWeek;
    })
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return {
    expenses,
    currentWeekExpenses,
  };
};

export const calculateTotalBudgetLimit = (budgets: Budget[], month = getCurrentMonthKey()) =>
  budgets.filter((budget) => budget.month === month).reduce((sum, budget) => sum + budget.limitAmount, 0);

// export const getMonthlyExpenseTotal = (transactions: Transaction[], month = getCurrentMonthKey()) =>
//   transactions
//     .filter((transaction) => transaction.type === "expense" && getMonthKey(transaction.date) === month)
//     .reduce((sum, transaction) => sum + transaction.amount, 0);

export const getCategoryBreakdown = (transactions: Transaction[], categories: Category[], month = getCurrentMonthKey()) => {
  const expenseTransactions = getMonthlyExpenseTransactions(transactions, month);

  return categories
    .map((category) => {
      const total = expenseTransactions
        .filter((transaction) => transaction.categoryId === category.id)
        .reduce((sum, transaction) => sum + transaction.amount, 0);

      return {
        name: category.name,
        total,
        color: category.color,
      };
    })
    .filter((item) => item.total > 0)
    .sort((left, right) => right.total - left.total);
};

export const getDashboardHighlights = (
  transactions: Transaction[],
  categories: Category[],
  month = getCurrentMonthKey(),
) => {
  const breakdown = getCategoryBreakdown(transactions, categories, month);
  const highestExpenseTransaction = getMonthlyExpenseTransactions(transactions, month)
    .sort((left, right) => right.amount - left.amount || new Date(right.date).getTime() - new Date(left.date).getTime())[0];

  return {
    topSpendingCategory: breakdown[0]?.name ?? "None yet",
    minSpendingCategory: breakdown.length > 0 ? breakdown[breakdown.length - 1].name : "None yet",
    maxSpendingDate: highestExpenseTransaction?.date ?? null,
    maxSpendingAmount: highestExpenseTransaction?.amount ?? 0,
  };
};

export const getWeeklyTrend = (transactions: Transaction[]) => {
  const last7Dates = getLast7Dates();

  return last7Dates.map((dateString) => {
    const dayKey = dateString.slice(0, 10);
    const total = transactions
      .filter((transaction) => transaction.type === "expense" && transaction.date.slice(0, 10) === dayKey)
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    return {
      label: new Date(dateString).toLocaleDateString("en-IN", { weekday: "short" }),
      total,
    };
  });
};

export const getBudgetProgress = (budgets: Budget[], transactions: Transaction[], categories: Category[], month = getCurrentMonthKey()) => {
  let overallSpent = 0
  let overallLimit = 0
  const budgetProgress = budgets
    .filter((budget) => budget.month === month)
    .map((budget) => {
      const spent = transactions
        .filter((transaction) => transaction.type === "expense" && getMonthKey(transaction.date) === month)
        .filter((transaction) => (budget.categoryId ? transaction.categoryId === budget.categoryId : true))
        .reduce((sum, transaction) => sum + transaction.amount, 0);

      const categoryName = budget.categoryId
        ? categories.find((category) => category.id === budget.categoryId)?.name ?? "Unknown"
        : "Misc";

      overallSpent += spent;
      overallLimit += budget.limitAmount;

      return {
        ...budget,
        categoryName,
        spent,
        remaining: budget.limitAmount - spent,
        progress: budget.limitAmount === 0 ? 0 : spent / budget.limitAmount,
      };
    })
    .sort((left, right) => Number(right.progress > 1) - Number(left.progress > 1))
    if (overallLimit > 0) {
      budgetProgress.unshift({
        id: -1,
        categoryId: null,
        month,
        limitAmount: overallLimit,
        warningThreshold: 0.8,
        categoryName: "Overall",
        spent: overallSpent,
        remaining: overallLimit - overallSpent,
        progress: overallSpent / overallLimit,
      })
    }
  return budgetProgress;
};
