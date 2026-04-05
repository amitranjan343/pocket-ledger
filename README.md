# PocketLedger

A cross-platform Expo React Native app for tracking expenses, budgets, and personal finance insights.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start the Expo development server:

```bash
npm run start
```

3. Run on a device or simulator with Expo Go, Android Studio, or Xcode.

## Features

- Dashboard with balance, income vs expenses, and charts
- Add, edit, delete, and filter transactions
- Monthly and category budgets with threshold warnings
- Weekly and monthly reports with spending insights
- Custom categories
- SQLite persistence with demo seed data
- Light, dark, and system theme options
- Optional biometric lock in settings

## Project Structure

- `src/components`
- `src/navigation`
- `src/screens`
- `src/services`
- `src/store`
- `src/utils`

## Notes

- The app seeds demo data on first launch.
- Biometric unlock is optional and depends on device support.

## TODO

- Dashboard
    - ~~Replace Income with total budget~~
    - ~~Replace This month with this week~~
    - ~~Add Top sending category, min spending category, max spending date, max spending amount~~
- Setting
    - Add remove category from highlight
- Fix Reports & Insights
- Transaction
    - ~~Add total spending with date~~
    - ~~Adjust income with spending~~
- ~~Add demo vs non-demo version~~
- ~~Create create budget~~
- Rollover