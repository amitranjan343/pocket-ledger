import { createAsyncThunk } from "@reduxjs/toolkit";
import { loadBudgets } from "./budgetsSlice";
import { loadCategories } from "./categoriesSlice";
import { loadAvailableMonths, loadDataSourceMode, loadSettings } from "./settingsSlice";
import { loadTransactions } from "./transactionsSlice";
import { AppDispatch } from ".";
import { getCurrentMonthKey } from "../utils/date";

export const bootstrapApp = createAsyncThunk("bootstrap/load", async (_, { dispatch, getState }) => {
  const typedDispatch = dispatch as AppDispatch;
  await Promise.all([
    typedDispatch(loadDataSourceMode()),
    typedDispatch(loadCategories()),
    typedDispatch(loadSettings()),
    typedDispatch(loadAvailableMonths()),
  ]);

  const selectedMonth = getCurrentMonthKey();

  await Promise.all([typedDispatch(loadTransactions(selectedMonth)), typedDispatch(loadBudgets(selectedMonth))]);
});
