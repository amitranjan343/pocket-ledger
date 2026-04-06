import { Budget, Category, Transaction } from "../types";
import { formatDateInputValue, getCurrentMonthKey, getLast7Dates, getMonthKey, parseTransactionDate } from "./date";

const getMonthlyTransactions = (transactions: Transaction[], month: string) =>
  transactions.filter((transaction) => getMonthKey(transaction.date) === month);

const getMonthlyExpenseTransactions = (transactions: Transaction[], month: string) =>
  transactions.filter((transaction) => transaction.type === "expense" && getMonthKey(transaction.date) === month);

export const calculateExpenses = (transactions: Transaction[], month = getCurrentMonthKey()) => {
  const isCurrentMonth = month === getCurrentMonthKey();
  const anchorDate = isCurrentMonth ? new Date() : new Date(`${month}-01T00:00:00`);
  if (!isCurrentMonth) {
    anchorDate.setMonth(anchorDate.getMonth() + 1, 0);
    anchorDate.setHours(23, 59, 59, 999);
  }

  const startOfWindow = new Date(anchorDate);
  startOfWindow.setHours(0, 0, 0, 0);
  startOfWindow.setDate(startOfWindow.getDate() - 6);
  const endOfWindow = new Date(anchorDate);
  endOfWindow.setHours(23, 59, 59, 999);

  const monthlyExpenses = getMonthlyTransactions(transactions, month);

  const expenses = monthlyExpenses.reduce((sum, transaction) => {
    if (transaction.type === "expense") 
      return sum + transaction.amount;
    return sum - transaction.amount; 
  }, 0);
  const currentWeekExpenses = monthlyExpenses
    .filter((transaction) => {
      const transactionDate = parseTransactionDate(transaction.date);
      return transactionDate >= startOfWindow && transactionDate <= endOfWindow;
    })
    .reduce((sum, transaction) => {
      if (transaction.type === "expense")
        return sum + transaction.amount;
      return sum - transaction.amount; 
    }, 0);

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
  const expenseTransactions = getMonthlyTransactions(transactions, month);

  return categories
    .map((category) => {
      const total = expenseTransactions
        .filter((transaction) => transaction.categoryId === category.id)
        .reduce((sum, transaction) => {
          if (transaction.type === "expense") {
            return sum + transaction.amount;
          }
          return sum - transaction.amount;
        }, 0);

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
    .sort(
      (left, right) =>
        right.amount - left.amount || parseTransactionDate(right.date).getTime() - parseTransactionDate(left.date).getTime(),
    )[0];

  return {
    topSpendingCategory: breakdown[0]?.name ?? "None yet",
    minSpendingCategory: breakdown.length > 0 ? breakdown[breakdown.length - 1].name : "None yet",
    maxSpendingDate: highestExpenseTransaction?.date ?? null,
    maxSpendingAmount: highestExpenseTransaction?.amount ?? 0,
  };
};

export const getWeeklyTrend = (transactions: Transaction[], month = getCurrentMonthKey(), isPreviousMonth:Boolean = false) => {
  const last7Dates = month === getCurrentMonthKey()
    ? getLast7Dates()
    : Array.from({ length: 7 }, (_, index) => {
        const monthEnd = new Date(`${month}-01T00:00:00`);
        monthEnd.setMonth(monthEnd.getMonth() + 1, 0);
        monthEnd.setHours(0, 0, 0, 0);
        monthEnd.setDate(monthEnd.getDate() - (6 - index));
        return formatDateInputValue(monthEnd);
      });

  return last7Dates.map((dateString) => {
    const dayKey = dateString.slice(0, 10);
    const total = transactions
      .filter((transaction) => transaction.type === "expense" && transaction.date.slice(0, 10) === dayKey)
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    return {
      label: parseTransactionDate(dateString).toLocaleDateString("en-IN", isPreviousMonth ? { month: "2-digit", day: "numeric" } : { weekday: "short" }),
      total,
    };
  });
};

export const getBudgetProgress = (budgets: Budget[], transactions: Transaction[], categories: Category[], month = getCurrentMonthKey()) => {
  let overallSpent = 0
  let overallLimit = 0
  let transactionByCategory: Record<number, number> = {};
  const monthlytransactions = getMonthlyTransactions(transactions, month)
  monthlytransactions.forEach((transaction) => {
    if (transaction.type === "expense") {
      transactionByCategory[transaction.categoryId] = (transactionByCategory[transaction.categoryId] ?? 0) + transaction.amount;
    } else {
      transactionByCategory[transaction.categoryId] = (transactionByCategory[transaction.categoryId] ?? 0) - transaction.amount;
    }
  });
  const budgetProgress = categories
    .map((category, idx) => {
      let categoryBudget = budgets.find((budget) => budget.categoryId === category.id && budget.month === month);
      if (!categoryBudget)
        categoryBudget = {
          id: -1 * (idx + 1),   // Generate a unique negative ID for unsaved budgets
          categoryId: category.id,
          month,
          limitAmount: 0,
          warningThreshold: 0.8,
          notes: "",
        };
      const spent = transactionByCategory[category.id] ?? 0;

      overallSpent += spent;
      overallLimit += categoryBudget.limitAmount;
      return {
        ...categoryBudget,
        categoryName: category.name,
        spent,
        remaining: categoryBudget.limitAmount - spent,
        progress: categoryBudget.limitAmount === 0 ? 0 : spent / categoryBudget.limitAmount,
      };
    })
    .sort((left, right) => Number(right.progress > 1) - Number(left.progress > 1));
  // const budgetProgress = budgets
  //   .filter((budget) => budget.month === month)
  //   .map((budget) => {
  //     const spent = getMonthlyTransactions(transactions, month)
  //       .filter((transaction) => (budget.categoryId ? transaction.categoryId === budget.categoryId : true))
  //       .reduce((sum, transaction) => { 
  //         if (transaction.type === "expense") {
  //           return sum + transaction.amount;
  //         }
  //         return sum - transaction.amount; 
  //       }, 0);

  //     const categoryName = budget.categoryId
  //       ? categories.find((category) => category.id === budget.categoryId)?.name ?? "Unknown"
  //       : "Misc";

  //     overallSpent += spent;
  //     overallLimit += budget.limitAmount;

  //     return {
  //       ...budget,
  //       categoryName,
  //       spent,
  //       remaining: budget.limitAmount - spent,
  //       progress: budget.limitAmount === 0 ? 0 : spent / budget.limitAmount,
  //     };
  //   })
  //   .sort((left, right) => Number(right.progress > 1) - Number(left.progress > 1))
    if (overallLimit > 0) {
      budgetProgress.unshift({
        id: -1,
        categoryId: null,
        month,
        limitAmount: overallLimit,
        warningThreshold: 0.8,
        notes: "",
        categoryName: "Overall",
        spent: overallSpent,
        remaining: overallLimit - overallSpent,
        progress: overallSpent / overallLimit,
      })
    }
  return budgetProgress;
};
