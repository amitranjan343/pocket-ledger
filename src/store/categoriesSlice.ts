import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { financeService } from "../services/financeService";
import { Category } from "../types";
import { RootState } from ".";
import { selectIsReadOnlyMode } from "./settingsSlice";

interface CategoriesState {
  items: Category[];
}

const initialState: CategoriesState = {
  items: [],
};

export const loadCategories = createAsyncThunk("categories/load", financeService.getCategories);
export const addCategory = createAsyncThunk(
  "categories/add",
  async (category: Omit<Category, "id" | "isDefault">) => financeService.addCategory(category),
  {
    condition: (_, { getState }) => !selectIsReadOnlyMode(getState() as RootState),
  },
);

const categoriesSlice = createSlice({
  name: "categories",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(loadCategories.fulfilled, (state, action) => {
      state.items = action.payload;
    });
    builder.addCase(addCategory.fulfilled, (state, action) => {
      state.items.push(action.payload);
      state.items.sort((left, right) => left.name.localeCompare(right.name));
    });
  },
});

export default categoriesSlice.reducer;
