import { createAsyncThunk, createSelector, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { financeService } from "../services/financeService";
import type { Transaction, TransactionFilters } from "../types";
import { getMonthKey, isReadOnlyMonth } from "../utils/date";
import type { RootState } from "./index";

interface TransactionsState {
  items: Transaction[];
  filters: TransactionFilters;
}

const initialState: TransactionsState = {
  items: [],
  filters: {
    type: "all",
    categoryIds: [],
  },
};

export const loadTransactions = createAsyncThunk("transactions/load", financeService.getTransactions);

export const saveTransaction = createAsyncThunk(
  "transactions/save",
  async (transaction: Omit<Transaction, "id"> & { id?: number }) => financeService.saveTransaction(transaction),
  {
    condition: (_, { getState }) => !isReadOnlyMonth((getState() as RootState).settings.selectedMonth),
  },
);

export const saveTransactions = createAsyncThunk(
  "transactions/saveMany",
  async (transactions: Omit<Transaction, "id">[]) => financeService.saveTransactions(transactions),
  {
    condition: (_, { getState }) => !isReadOnlyMonth((getState() as RootState).settings.selectedMonth),
  },
);

export const deleteTransaction = createAsyncThunk("transactions/delete", financeService.deleteTransaction, {
  condition: (_, { getState }) => !isReadOnlyMonth((getState() as RootState).settings.selectedMonth),
});

const transactionsSlice = createSlice({
  name: "transactions",
  initialState,
  reducers: {
    setFilters(state, action: PayloadAction<Partial<TransactionFilters>>) {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loadTransactions.fulfilled, (state, action) => {
      state.items = action.payload;
    });
    builder.addCase(saveTransaction.fulfilled, (state, action) => {
      const index = state.items.findIndex((item) => item.id === action.payload.id);
      if (index >= 0) {
        state.items[index] = action.payload;
      } else {
        state.items.unshift(action.payload);
      }
      state.items.sort((left, right) => right.date.localeCompare(left.date));
    });
    builder.addCase(saveTransactions.fulfilled, (state, action) => {
      for (const transaction of action.payload) {
        const index = state.items.findIndex((item) => item.id === transaction.id);
        if (index >= 0) {
          state.items[index] = transaction;
        } else {
          state.items.unshift(transaction);
        }
      }
      state.items.sort((left, right) => right.date.localeCompare(left.date));
    });
    builder.addCase(deleteTransaction.fulfilled, (state, action) => {
      state.items = state.items.filter((item) => item.id !== action.payload);
    });
  },
});

export const { setFilters } = transactionsSlice.actions;

const selectTransactionItems = (state: RootState) => state.transactions.items;
const selectTransactionFilters = (state: RootState) => state.transactions.filters;
const selectTransactionsMonth = (state: RootState) => state.settings.selectedMonth;

export const selectFilteredTransactions = createSelector(
  [selectTransactionItems, selectTransactionFilters, selectTransactionsMonth],
  (items, filters, selectedMonth) =>
    items.filter((transaction) => {
      const { type, categoryIds } = filters;
      const matchesType = type === "all" || transaction.type === type;
      const matchesCategory = categoryIds.length === 0 || categoryIds.includes(transaction.categoryId);
      const matchesMonth = getMonthKey(transaction.date) === selectedMonth;
      return matchesType && matchesCategory && matchesMonth;
    }),
);

export default transactionsSlice.reducer;
