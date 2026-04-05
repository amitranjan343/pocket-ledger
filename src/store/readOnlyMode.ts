import { getCurrentMonthKey } from "../utils/date";

export const isReadOnlyMonth = (selectedMonth: string) => selectedMonth !== getCurrentMonthKey();
