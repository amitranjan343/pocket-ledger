import React from "react";
import { Text } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DashboardScreen } from "../screens/DashboardScreen";
import { TransactionsScreen } from "../screens/TransactionsScreen";
import { BudgetScreen } from "../screens/BudgetScreen";
import { ReportsScreen } from "../screens/ReportsScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { TransactionEditorScreen } from "../screens/TransactionEditorScreen";
import { BudgetEditorScreen } from "../screens/BudgetEditorScreen";
import { useAppTheme } from "../theme/ThemeProvider";
import { Transaction } from "../types";

export type TabParamList = {
  Dashboard: undefined;
  Transactions: undefined;
  Budgets: undefined;
  Reports: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  TransactionEditor: { transaction?: Transaction } | undefined;
  BudgetEditor: { mode: "create" | "modify" };
};

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function TabsNavigator() {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = insets.bottom + 10; // Add extra padding to prevent UI elements from being too close to the edge on devices with gesture navigation

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          height: 58 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 8,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.subtext,
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
            Dashboard: "grid-outline",
            Transactions: "swap-horizontal-outline",
            Budgets: "pie-chart-outline",
            Reports: "bar-chart-outline",
            Settings: "settings-outline",
          };

          return <Ionicons name={iconMap[route.name]} size={size} color={color} />;
        },
        tabBarLabel: ({ color }) => <Text style={{ color, fontSize: 12, fontWeight: "600" }}>{route.name}</Text>,
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Budgets" component={BudgetScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { theme } = useAppTheme();

  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={TabsNavigator} options={{ headerShown: false }} />
      <Stack.Screen
        name="TransactionEditor"
        component={TransactionEditorScreen}
        options={{
          presentation: "modal",
          title: "Transaction",
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
        }}
      />
      <Stack.Screen
        name="BudgetEditor"
        component={BudgetEditorScreen}
        options={({ route }) => ({
          presentation: "modal",
          title: route.params.mode === "modify" ? "Modify Budget" : "Create Budget",
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
        })}
      />
    </Stack.Navigator>
  );
}
