export const getMonthKey = (date: string | Date) => {
  const value = typeof date === "string" ? new Date(date) : date;
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  return `${value.getFullYear()}-${month}`;
};

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export const formatDisplayDate = (date: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));

export const getCurrentMonthKey = () => getMonthKey(new Date());

export const isReadOnlyMonth = (selectedMonth: string) => selectedMonth !== getCurrentMonthKey();

export const getLast7Dates = () => {
  const dates: string[] = [];
  const today = new Date();

  for (let index = 6; index >= 0; index -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - index);
    dates.push(date.toISOString());
  }

  return dates;
};

export const getMonthLabel = (monthKey: string) =>
  new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(
    new Date(`${monthKey}-01T00:00:00`),
  );

export const compareMonthKeysDesc = (left: string, right: string) => right.localeCompare(left);
