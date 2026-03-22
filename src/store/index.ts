import { configureStore } from "@reduxjs/toolkit";
import budgetsReducer from "./budgetsSlice";
import categoriesReducer from "./categoriesSlice";
import settingsReducer from "./settingsSlice";
import transactionsReducer from "./transactionsSlice";

export const store = configureStore({
  reducer: {
    budgets: budgetsReducer,
    categories: categoriesReducer,
    settings: settingsReducer,
    transactions: transactionsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
