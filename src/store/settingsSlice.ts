import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { financeService } from "../services/financeService";
import { RootState } from "./index";
import { Settings } from "../types";

interface SettingsState extends Settings {}

const initialState: SettingsState = {
  biometricEnabled: false,
  themePreference: "system",
};

export const loadSettings = createAsyncThunk("settings/load", financeService.getSettings);
export const saveSettings = createAsyncThunk("settings/save", financeService.saveSettings);

const settingsSlice = createSlice({
  name: "settings",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(loadSettings.fulfilled, (_, action) => action.payload);
    builder.addCase(saveSettings.fulfilled, (_, action) => action.payload);
  },
});

export const selectThemePreference = (state: RootState) => state.settings.themePreference;

export default settingsSlice.reducer;
