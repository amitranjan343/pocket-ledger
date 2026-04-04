import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { financeService } from "../services/financeService";
import { RootState } from "./index";
import { Settings } from "../types";
import { getCurrentMonthKey } from "../utils/date";
import { loadBudgets } from "./budgetsSlice";
import { AppDispatch } from ".";
import { loadTransactions } from "./transactionsSlice";
import { DataSourceMode, getDataSourceMode } from "../services/database";

interface SettingsState extends Settings {
  availableMonths: string[];
  dataSourceMode: DataSourceMode;
}

const initialState: SettingsState = {
  biometricEnabled: false,
  themePreference: "system",
  selectedMonth: getCurrentMonthKey(),
  availableMonths: [getCurrentMonthKey()],
  dataSourceMode: "real",
};

export const loadSettings = createAsyncThunk("settings/load", financeService.getSettings);
export const saveSettings = createAsyncThunk("settings/save", financeService.saveSettings);
export const loadAvailableMonths = createAsyncThunk("settings/loadAvailableMonths", financeService.getAvailableMonths);
export const loadDataSourceMode = createAsyncThunk("settings/loadDataSourceMode", getDataSourceMode);
export const setSelectedMonth = createAsyncThunk("settings/setSelectedMonth", async (month: string, { dispatch, getState }) => {
  const typedDispatch = dispatch as AppDispatch;
  const state = getState() as RootState;
  const nextSettings: Settings = {
    biometricEnabled: state.settings.biometricEnabled,
    themePreference: state.settings.themePreference,
    selectedMonth: month,
  };

  await financeService.saveSettings(nextSettings);
  await Promise.all([typedDispatch(loadTransactions(month)), typedDispatch(loadBudgets(month))]);

  return month;
});

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(loadSettings.fulfilled, (state, action) => ({
      ...state,
      ...action.payload,
    }));
    builder.addCase(saveSettings.fulfilled, (state, action) => ({
      ...state,
      ...action.payload,
    }));
    builder.addCase(loadAvailableMonths.fulfilled, (state, action) => {
      state.availableMonths = action.payload;
      if (!action.payload.includes(state.selectedMonth)) {
        state.selectedMonth = getCurrentMonthKey();
      }
    });
    builder.addCase(loadDataSourceMode.fulfilled, (state, action) => {
      state.dataSourceMode = action.payload;
    });
    builder.addCase(setSelectedMonth.fulfilled, (state, action) => {
      state.selectedMonth = action.payload;
    });
  },
});

export const selectThemePreference = (state: RootState) => state.settings.themePreference;
export const selectSelectedMonth = (state: RootState) => state.settings.selectedMonth;
export const selectAvailableMonths = (state: RootState) => state.settings.availableMonths;
export const selectIsReadOnlyMode = (state: RootState) => state.settings.selectedMonth !== getCurrentMonthKey();
export const selectDataSourceMode = (state: RootState) => state.settings.dataSourceMode;
export const selectIsDummyMode = (state: RootState) => state.settings.dataSourceMode === "dummy";

export default settingsSlice.reducer;
