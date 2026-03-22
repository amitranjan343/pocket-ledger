import React, { createContext, ReactNode, useContext, useMemo } from "react";
import { useColorScheme } from "react-native";
import { useAppSelector } from "../store/hooks";

const lightColors = {
  background: "#F6F0E5",
  surface: "#FFFDF7",
  mutedSurface: "#EFE3D2",
  text: "#2B221B",
  subtext: "#6B5C50",
  primary: "#C95C3D",
  secondary: "#2C6E62",
  border: "#DDCDBB",
  danger: "#D14836",
  warning: "#E6A700",
  success: "#2F9E44",
};

const darkColors = {
  background: "#161412",
  surface: "#231F1B",
  mutedSurface: "#312922",
  text: "#F5EEE6",
  subtext: "#BEAF9F",
  primary: "#F58A63",
  secondary: "#73C6B6",
  border: "#44382F",
  danger: "#FF7C68",
  warning: "#F7C955",
  success: "#67D68A",
};

type Theme = {
  isDark: boolean;
  colors: typeof lightColors;
};

const ThemeContext = createContext<{ theme: Theme }>({
  theme: {
    isDark: false,
    colors: lightColors,
  },
});

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const systemTheme = useColorScheme();
  const preference = useAppSelector((state) => state.settings.themePreference);

  const isDark = preference === "system" ? systemTheme === "dark" : preference === "dark";

  const value = useMemo(
    () => ({
      theme: {
        isDark,
        colors: isDark ? darkColors : lightColors,
      },
    }),
    [isDark],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useAppTheme = () => useContext(ThemeContext);
