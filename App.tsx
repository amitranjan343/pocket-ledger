import "react-native-gesture-handler";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Provider } from "react-redux";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, DarkTheme, DefaultTheme } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as LocalAuthentication from "expo-local-authentication";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { PrimaryButton } from "./src/components/PrimaryButton";
import { ThemeProvider, useAppTheme } from "./src/theme/ThemeProvider";
import { initializeDatabase } from "./src/services/database";
import { AppDispatch, store } from "./src/store";
import { bootstrapApp } from "./src/store/bootstrapSlice";
import { useAppSelector } from "./src/store/hooks";
import { selectThemePreference } from "./src/store/settingsSlice";

function AppBootstrap() {
  const dispatch = store.dispatch as AppDispatch;
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const { theme } = useAppTheme();
  const preference = useAppSelector(selectThemePreference);
  const biometricEnabled = useAppSelector((state) => state.settings.biometricEnabled);

  useEffect(() => {
    const prepare = async () => {
      await initializeDatabase(true);
      await dispatch(bootstrapApp());
      setReady(true);
    };

    void prepare();
  }, [dispatch]);

  const unlock = async () => {
    if (!ready) {
      return;
    }

    setAuthChecked(false);

    try {
      if (!biometricEnabled) {
        setUnlocked(true);
        setAuthChecked(true);
        return;
      }

      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();

      if (!compatible || !enrolled) {
        setUnlocked(true);
        setAuthChecked(true);
        return;
      }

      // Only gate the app if the device can actually prompt for biometrics.
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock PocketLedger",
        fallbackLabel: "Use device passcode",
      });

      setUnlocked(result.success);
    } finally {
      setAuthChecked(true);
    }
  };

  useEffect(() => {
    void unlock();
  }, [biometricEnabled, ready]);

  const navigationTheme = useMemo(() => {
    const baseTheme = theme.isDark ? DarkTheme : DefaultTheme;
    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: theme.colors.background,
        card: theme.colors.surface,
        primary: theme.colors.primary,
        text: theme.colors.text,
        border: theme.colors.border,
        notification: theme.colors.danger,
      },
    };
  }, [theme, preference]);

  if (!ready || !authChecked) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.colors.background,
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!unlocked) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.colors.background,
          padding: 24,
          gap: 16,
        }}
      >
        <Text style={{ color: theme.colors.text, fontSize: 22, fontWeight: "700" }}>PocketLedger is locked</Text>
        <Text style={{ color: theme.colors.subtext, fontSize: 14, textAlign: "center" }}>
          Authenticate with your device biometrics to continue into the app.
        </Text>
        <PrimaryButton title="Try Again" onPress={() => void unlock()} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style={theme.isDark ? "light" : "dark"} />
      <AppNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppBootstrap />
        </ThemeProvider>
      </SafeAreaProvider>
    </Provider>
  );
}
