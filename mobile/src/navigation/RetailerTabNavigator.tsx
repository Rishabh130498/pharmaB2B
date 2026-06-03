import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text } from 'react-native';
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
      <HomeStack.Screen name="ProductDetail" component={ProductDetailScreen} options={{ title: 'Medicine Info' }} />
      <HomeStack.Screen name="Cart" component={CartScreen} options={{ title: 'My Cart' }} />
      <HomeStack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Order Checkout' }} />
    </HomeStack.Navigator>
  );
}

function OrdersStackScreen() {
  return (
    <OrdersStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <OrdersStack.Screen name="OrdersList" component={OrdersListScreen} options={{ title: 'My Orders' }} />
      <OrdersStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Order Details' }} />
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
      <Tab.Screen name="HomeTab" component={HomeStackScreen} options={{ title: 'Catalog' }} />
      <Tab.Screen name="OrdersTab" component={OrdersStackScreen} options={{ title: 'Orders' }} />
      <Tab.Screen name="AccountTab" component={AccountStackScreen} options={{ title: 'Account' }} />
    </Tab.Navigator>
  );
}
