import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text, Alert } from 'react-native';
import { CommonActions } from '@react-navigation/native';
import appConfig from '../../app.json';

// Import retailer screens
import HomeScreen from '../screens/retailer/HomeScreen';
import ProductDetailScreen from '../screens/retailer/ProductDetailScreen';
import CartScreen from '../screens/retailer/CartScreen';
import CheckoutScreen from '../screens/retailer/CheckoutScreen';
import OrdersListScreen from '../screens/retailer/OrdersListScreen';
import OrderDetailScreen from '../screens/retailer/OrderDetailScreen';
import ProfileScreen from '../screens/retailer/ProfileScreen';
import LedgerScreen from '../screens/retailer/LedgerScreen';

const Tab = createBottomTabNavigator();
const HomeStack = createStackNavigator();
const OrdersStack = createStackNavigator();
const AccountStack = createStackNavigator();

function HomeStackScreen() {
  return (
    <HomeStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <HomeStack.Screen name="Home" component={HomeScreen} options={{ title: appConfig.shopName }} />
      <HomeStack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ headerShown: false }} />
      <HomeStack.Screen name="Cart" component={CartScreen} options={{ title: 'My Cart' }} />
      <HomeStack.Screen name="Checkout" component={CheckoutScreen} options={{ headerShown: false }} />
    </HomeStack.Navigator>
  );
}

function OrdersStackScreen() {
  return (
    <OrdersStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <OrdersStack.Screen name="OrdersList" component={OrdersListScreen} options={{ title: 'My Orders' }} />
      <OrdersStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ headerShown: false }} />
    </OrdersStack.Navigator>
  );
}

function AccountStackScreen() {
  return (
    <AccountStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <AccountStack.Screen name="Profile" component={ProfileScreen} options={{ title: 'My Profile' }} />
      <AccountStack.Screen name="Ledger" component={LedgerScreen} options={{ title: 'Credit Ledger' }} />
    </AccountStack.Navigator>
  );
}

// Interception helper functions
const getActiveRoute = (state: any): any => {
  if (!state || !state.routes) return null;
  const route = state.routes[state.index];
  if (route.state) {
    return getActiveRoute(route.state);
  }
  return route;
};

const getRootScreenForTab = (tabName: string) => {
  switch (tabName) {
    case 'HomeTab': return 'Home';
    case 'OrdersTab': return 'OrdersList';
    case 'AccountTab': return 'Profile';
    default: return '';
  }
};

const resetStack = (navigation: any, tabName: string, state: any) => {
  const rootScreen = getRootScreenForTab(tabName);
  if (rootScreen && state?.key) {
    navigation.dispatch({
      ...CommonActions.reset({
        index: 0,
        routes: [{ name: rootScreen }],
      }),
      target: state.key,
    });
  }
};

const handleTabPress = (navigation: any, targetTabName: string, event: any) => {
  const state = navigation.getState();
  const currentTab = state.routes[state.index];
  if (currentTab.name === targetTabName) {
    // If tapping the same active tab, pop it back to its root screen
    resetStack(navigation, currentTab.name, currentTab.state);
    return;
  }

  event.preventDefault();

  const activeRoute = getActiveRoute(currentTab.state);
  const isDirty = activeRoute?.params?.isDirty === true;

  if (isDirty) {
    Alert.alert(
      'Unsaved Changes ⚠️',
      'You have unsaved changes in your form. Are you sure you want to discard them and Stay on page?',
      [
        { text: 'Stay on page', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            resetStack(navigation, currentTab.name, currentTab.state);
            navigation.navigate(targetTabName);
          },
        },
      ]
    );
  } else {
    resetStack(navigation, currentTab.name, currentTab.state);
    navigation.navigate(targetTabName);
  }
};

export default function RetailerTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0f172a',
          borderTopColor: '#1e293b',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#0ea5e9',
        tabBarInactiveTintColor: '#64748b',
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIcon: ({ color }) => {
          let label = '';
          if (route.name === 'HomeTab') label = '🛍️';
          else if (route.name === 'OrdersTab') label = '📦';
          else if (route.name === 'AccountTab') label = '👤';
          return <Text style={{ color, fontSize: 18 }}>{label}</Text>;
        },
      })}
    >
      <Tab.Screen 
        name="HomeTab" 
        component={HomeStackScreen} 
        options={{ title: 'Catalog' }} 
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'HomeTab', e),
        })}
      />
      <Tab.Screen 
        name="OrdersTab" 
        component={OrdersStackScreen} 
        options={{ title: 'Orders' }} 
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'OrdersTab', e),
        })}
      />
      <Tab.Screen 
        name="AccountTab" 
        component={AccountStackScreen} 
        options={{ title: 'Account' }} 
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'AccountTab', e),
        })}
      />
    </Tab.Navigator>
  );
}
