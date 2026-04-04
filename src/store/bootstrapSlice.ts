import { createAsyncThunk } from "@reduxjs/toolkit";
import { loadBudgets } from "./budgetsSlice";
import { loadCategories } from "./categoriesSlice";
import { loadAvailableMonths, loadDataSourceMode, loadSettings, saveSettings } from "./settingsSlice";
import { loadTransactions } from "./transactionsSlice";
import { AppDispatch, RootState } from ".";
import { getCurrentMonthKey } from "../utils/date";

export const bootstrapApp = createAsyncThunk("bootstrap/load", async (_, { dispatch, getState }) => {
  const typedDispatch = dispatch as AppDispatch;
  await Promise.all([
    typedDispatch(loadDataSourceMode()),
    typedDispatch(loadCategories()),
    typedDispatch(loadSettings()),
    typedDispatch(loadAvailableMonths()),
  ]);

  const state = getState() as RootState;
  const selectedMonth = state.settings.availableMonths.includes(state.settings.selectedMonth)
    ? state.settings.selectedMonth
    : getCurrentMonthKey();

  if (selectedMonth !== state.settings.selectedMonth) {
    await typedDispatch(
      saveSettings({
        biometricEnabled: state.settings.biometricEnabled,
        themePreference: state.settings.themePreference,
        selectedMonth,
      }),
    );
  }

  await Promise.all([typedDispatch(loadTransactions(selectedMonth)), typedDispatch(loadBudgets(selectedMonth))]);
});
