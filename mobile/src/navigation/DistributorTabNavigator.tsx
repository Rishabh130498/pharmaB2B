import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text, Alert } from 'react-native';
import { CommonActions } from '@react-navigation/native';

// Import distributor screens
import ProductsListScreen from '../screens/distributor/ProductsListScreen';
import AddProductScreen from '../screens/distributor/AddProductScreen';
import EditProductScreen from '../screens/distributor/EditProductScreen';
import DistributorOrdersScreen from '../screens/distributor/DistributorOrdersScreen';
import OrderDetailScreen from '../screens/distributor/OrderDetailScreen';
import PaymentsScreen from '../screens/distributor/PaymentsScreen';
import LedgerScreen from '../screens/distributor/LedgerScreen';
import ProfileScreen from '../screens/distributor/ProfileScreen';
import CreditManagementScreen from '../screens/distributor/CreditManagementScreen';
import PendingRetailersScreen from '../screens/distributor/PendingRetailersScreen';

const Tab = createBottomTabNavigator();
const CatalogStack = createStackNavigator();
const OrdersStack = createStackNavigator();
const PaymentsStack = createStackNavigator();
const AccountStack = createStackNavigator();

function CatalogStackScreen() {
  return (
    <CatalogStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <CatalogStack.Screen name="ProductsList" component={ProductsListScreen} options={{ headerShown: false }} />
      <CatalogStack.Screen name="AddProduct" component={AddProductScreen} options={{ headerShown: false }} />
      <CatalogStack.Screen name="EditProduct" component={EditProductScreen} options={{ headerShown: false }} />
    </CatalogStack.Navigator>
  );
}

function OrdersStackScreen() {
  return (
    <OrdersStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <OrdersStack.Screen name="DistributorOrders" component={DistributorOrdersScreen} options={{ title: 'Incoming Orders' }} />
      <OrdersStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ headerShown: false }} />
    </OrdersStack.Navigator>
  );
}

function PaymentsStackScreen() {
  return (
    <PaymentsStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <PaymentsStack.Screen name="Payments" component={PaymentsScreen} options={{ title: 'Collect Payments' }} />
      <PaymentsStack.Screen name="DistributorLedger" component={LedgerScreen} options={{ headerShown: false }} />
      <PaymentsStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ headerShown: false }} />
    </PaymentsStack.Navigator>
  );
}

function AccountStackScreen() {
  return (
    <AccountStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <AccountStack.Screen name="DistributorProfile" component={ProfileScreen} options={{ title: 'Wholesaler Profile' }} />
      <AccountStack.Screen name="CreditManagement" component={CreditManagementScreen} options={{ title: 'Retailer Credit Limits' }} />
      <AccountStack.Screen name="DistributorLedger" component={LedgerScreen} options={{ headerShown: false }} />
      <AccountStack.Screen name="PendingRetailers" component={PendingRetailersScreen} options={{ headerShown: false }} />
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
    case 'CatalogTab': return 'ProductsList';
    case 'OrdersTab': return 'DistributorOrders';
    case 'PaymentsTab': return 'Payments';
    case 'AccountTab': return 'DistributorProfile';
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

export default function DistributorTabNavigator() {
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
        tabBarActiveTintColor: '#10b981', // Emerald green for distributor
        tabBarInactiveTintColor: '#64748b',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ color }) => {
          let label = '';
          if (route.name === 'CatalogTab') label = '💊';
          else if (route.name === 'OrdersTab') label = '📥';
          else if (route.name === 'PaymentsTab') label = '💵';
          else if (route.name === 'AccountTab') label = '⚙️';
          return <Text style={{ color, fontSize: 18 }}>{label}</Text>;
        },
      })}
    >
      <Tab.Screen 
        name="CatalogTab" 
        component={CatalogStackScreen} 
        options={{ title: 'Catalog' }} 
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'CatalogTab', e),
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
        name="PaymentsTab" 
        component={PaymentsStackScreen} 
        options={{ title: 'Payments' }} 
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'PaymentsTab', e),
        })}
      />
      <Tab.Screen 
        name="AccountTab" 
        component={AccountStackScreen} 
        options={{ title: 'Manage' }} 
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'AccountTab', e),
        })}
      />
    </Tab.Navigator>
  );
}
