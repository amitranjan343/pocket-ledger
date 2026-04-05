import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { financeService } from "../services/financeService";
import type { Category } from "../types";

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
);
export const updateCategory = createAsyncThunk(
  "categories/update",
  async (category: Pick<Category, "id" | "name" | "icon" | "color">) => financeService.updateCategory(category),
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
    builder.addCase(updateCategory.fulfilled, (state, action) => {
      const index = state.items.findIndex((item) => item.id === action.payload.id);
      if (index >= 0) {
        state.items[index] = action.payload;
        state.items.sort((left, right) => left.name.localeCompare(right.name));
      }
    });
  },
});

export default categoriesSlice.reducer;
