import { Budget, Category, Transaction } from "../types";
import { getCurrentMonthKey, getLast7Dates, getMonthKey } from "./date";

export const calculateTotals = (transactions: Transaction[]) => {
  const income = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const expenses = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return {
    income,
    expenses,
    balance: income - expenses,
  };
};

export const getMonthlyExpenseTotal = (transactions: Transaction[], month = getCurrentMonthKey()) =>
  transactions
    .filter((transaction) => transaction.type === "expense" && getMonthKey(transaction.date) === month)
    .reduce((sum, transaction) => sum + transaction.amount, 0);

export const getCategoryBreakdown = (transactions: Transaction[], categories: Category[], month = getCurrentMonthKey()) => {
  const expenseTransactions = transactions.filter(
    (transaction) => transaction.type === "expense" && getMonthKey(transaction.date) === month,
  );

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