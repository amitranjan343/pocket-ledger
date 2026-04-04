import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { financeService } from "../services/financeService";
import { Transaction, TransactionFilters } from "../types";
import { getMonthKey } from "../utils/date";
import { RootState } from "./index";
import { selectIsReadOnlyMode } from "./settingsSlice";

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
    condition: (_, { getState }) => !selectIsReadOnlyMode(getState() as RootState),
  },
);

export const deleteTransaction = createAsyncThunk("transactions/delete", financeService.deleteTransaction, {
  condition: (_, { getState }) => !selectIsReadOnlyMode(getState() as RootState),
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
    builder.addCase(deleteTransaction.fulfilled, (state, action) => {
      state.items = state.items.filter((item) => item.id !== action.payload);
    });
  },
});

export const { setFilters } = transactionsSlice.actions;

export const selectFilteredTransactions = (state: RootState) =>
  state.transactions.items.filter((transaction) => {
    const { type, categoryIds } = state.transactions.filters;
    const matchesType = type === "all" || transaction.type === type;
    const matchesCategory = categoryIds.length === 0 || categoryIds.includes(transaction.categoryId);
    const matchesMonth = getMonthKey(transaction.date) === state.settings.selectedMonth;
    return matchesType && matchesCategory && matchesMonth;
  });

export default transactionsSlice.reducer;
