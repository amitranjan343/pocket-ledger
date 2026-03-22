import { createAsyncThunk } from "@reduxjs/toolkit";
import { loadBudgets } from "./budgetsSlice";
import { loadCategories } from "./categoriesSlice";
import { loadSettings } from "./settingsSlice";
import { loadTransactions } from "./transactionsSlice";
import { AppDispatch } from ".";

export const bootstrapApp = createAsyncThunk("bootstrap/load", async (_, { dispatch }) => {
  const typedDispatch = dispatch as AppDispatch;
  await Promise.all([
    typedDispatch(loadCategories()),
    typedDispatch(loadTransactions()),
    typedDispatch(loadBudgets()),
    typedDispatch(loadSettings()),
  ]);
});
