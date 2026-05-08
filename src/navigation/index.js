// FILE: src/navigation/index.js

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';

// Onboarding
import SplashScreen from '../screens/onboarding/SplashScreen';
import AuthScreen from '../screens/onboarding/AuthScreen';
import AuthCallbackScreen from '../screens/onboarding/AuthCallbackScreen';
import ResetPasswordScreen from '../screens/onboarding/ResetPasswordScreen';
import WorkspaceTypeScreen from '../screens/onboarding/WorkspaceTypeScreen';
import WorkspaceNameScreen from '../screens/onboarding/WorkspaceNameScreen';
import SeedingScreen from '../screens/onboarding/SeedingScreen';

// Main Screens
import HomeScreen from '../screens/HomeScreen';
import PrepScreen from '../screens/PrepScreen';
import StepDetailScreen from '../screens/StepDetailScreen';
import EditPrepScreen from '../screens/EditPrepScreen';
import StockScreen from '../screens/StockScreen';
import ItemDetailScreen from '../screens/ItemDetailScreen';
import AddItemScreen from '../screens/AddItemScreen';
import OrdersScreen from '../screens/OrdersScreen';
import DailySummaryScreen from '../screens/DailySummaryScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

// ─── Deep link config ─────────────────────────────────────────────────────────
// Maps incoming URLs to screen names.
// runops://reset-password?token=xxx  →  ResetPassword screen
// runops://auth-callback              →  AuthCallback screen

const linking = {
  prefixes: ['runops://'],
  config: {
    screens: {
      ResetPassword:  'reset-password',
      AuthCallback:   'auth-callback',
      // Everything else lives under Main
      Main: {
        screens: {
          Home:     { screens: { HomeMain: '' } },
          Prep:     { screens: { PrepMain: 'prep' } },
          Stock:    { screens: { StockMain: 'stock' } },
          Orders:   { screens: { OrdersMain: 'orders' } },
          Settings: { screens: { SettingsMain: 'settings' } },
        },
      },
    },
  },
};

// ─── Tab Stacks ───────────────────────────────────────────────────────────────

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
    </Stack.Navigator>
  );
}

function PrepStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PrepMain"   component={PrepScreen} />
      <Stack.Screen name="StepDetail" component={StepDetailScreen} />
      <Stack.Screen name="EditPrep"   component={EditPrepScreen} />
    </Stack.Navigator>
  );
}

function StockStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StockMain"  component={StockScreen} />
      <Stack.Screen name="ItemDetail" component={ItemDetailScreen} />
      <Stack.Screen name="AddItem"    component={AddItemScreen} />
    </Stack.Navigator>
  );
}

function OrdersStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="OrdersMain"   component={OrdersScreen} />
      <Stack.Screen name="DailySummary" component={DailySummaryScreen} />
    </Stack.Navigator>
  );
}

function SettingsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SettingsMain" component={SettingsScreen} />
    </Stack.Navigator>
  );
}

// ─── Main Tabs ────────────────────────────────────────────────────────────────

function MainTabs() {
  const insets        = useSafeAreaInsets();
  const { workspace } = useApp();
  const { colors }    = useTheme();

  const showStock  = workspace && ['food', 'tailor', 'household'].includes(workspace.type);
  const showOrders = workspace && ['food', 'tailor', 'freelancer'].includes(workspace.type);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor:  colors.outline,
          borderTopWidth:  1,
          height:          60 + (insets.bottom || 0),
          paddingBottom:   insets.bottom || 8,
          paddingTop:      8,
        },
        tabBarActiveTintColor:   colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarLabelStyle: { fontFamily: 'DMSans_500Medium', fontSize: 11 },
        tabBarIcon: ({ focused, color }) => {
          const icons = {
            Home:     focused ? 'home'     : 'home-outline',
            Prep:     focused ? 'checkbox' : 'checkbox-outline',
            Stock:    focused ? 'cube'     : 'cube-outline',
            Orders:   focused ? 'receipt'  : 'receipt-outline',
            Settings: focused ? 'settings' : 'settings-outline',
          };
          return <Ionicons name={icons[route.name]} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home"     component={HomeStack} />
      <Tab.Screen name="Prep"     component={PrepStack} />
      {showStock  && <Tab.Screen name="Stock"    component={StockStack} />}
      {showOrders && <Tab.Screen name="Orders"   component={OrdersStack} />}
      <Tab.Screen name="Settings" component={SettingsStack} />
    </Tab.Navigator>
  );
}

// ─── Root Navigator ───────────────────────────────────────────────────────────

export default function RootNavigator() {
  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash"        component={SplashScreen} />
        <Stack.Screen name="Auth"          component={AuthScreen} />
        <Stack.Screen name="AuthCallback"  component={AuthCallbackScreen} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        <Stack.Screen name="WorkspaceType" component={WorkspaceTypeScreen} />
        <Stack.Screen name="WorkspaceName" component={WorkspaceNameScreen} />
        <Stack.Screen name="Seeding"       component={SeedingScreen} />
        <Stack.Screen name="Main"          component={MainTabs} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}