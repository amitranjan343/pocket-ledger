import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { financeService } from "../services/financeService";
import type { Budget } from "../types";
import { isReadOnlyMonth } from "../utils/date";
import type { RootState } from ".";

interface BudgetsState {
  items: Budget[];
}

const initialState: BudgetsState = {
  items: [],
};

export const loadBudgets = createAsyncThunk("budgets/load", financeService.getBudgets);
export const saveBudget = createAsyncThunk(
  "budgets/save",
  async (budget: Omit<Budget, "id"> & { id?: number }) => financeService.saveBudget(budget),
  {
    condition: (_, { getState }) => !isReadOnlyMonth((getState() as RootState).settings.selectedMonth),
  },
);

const budgetsSlice = createSlice({
  name: "budgets",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(loadBudgets.fulfilled, (state, action) => {
      state.items = action.payload;
    });
    builder.addCase(saveBudget.fulfilled, (state, action) => {
      const index = state.items.findIndex((item) => item.id === action.payload.id);
      if (index >= 0) {
        state.items[index] = action.payload;
      } else {
        state.items.push(action.payload);
      }
    });
  },
});

export default budgetsSlice.reducer;
