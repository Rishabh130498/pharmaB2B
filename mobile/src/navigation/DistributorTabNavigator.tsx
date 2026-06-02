import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text } from 'react-native';

// Import distributor screens
import ProductsListScreen from '../screens/distributor/ProductsListScreen';
import AddProductScreen from '../screens/distributor/AddProductScreen';
import EditProductScreen from '../screens/distributor/EditProductScreen';
import DistributorOrdersScreen from '../screens/distributor/DistributorOrdersScreen';
import OrderDetailScreen from '../screens/retailer/OrderDetailScreen'; // Reuse order detail view
import PaymentsScreen from '../screens/distributor/PaymentsScreen';
import LedgerScreen from '../screens/retailer/LedgerScreen'; // Reuse ledger view
import ProfileScreen from '../screens/retailer/ProfileScreen'; // Reuse profile view
import CreditManagementScreen from '../screens/distributor/CreditManagementScreen';

const Tab = createBottomTabNavigator();
const CatalogStack = createStackNavigator();
const OrdersStack = createStackNavigator();
const PaymentsStack = createStackNavigator();
const AccountStack = createStackNavigator();

function CatalogStackScreen() {
  return (
    <CatalogStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <CatalogStack.Screen name="ProductsList" component={ProductsListScreen} options={{ title: 'My Inventory' }} />
      <CatalogStack.Screen name="AddProduct" component={AddProductScreen} options={{ title: 'Add New Product' }} />
      <CatalogStack.Screen name="EditProduct" component={EditProductScreen} options={{ title: 'Edit Product' }} />
    </CatalogStack.Navigator>
  );
}

function OrdersStackScreen() {
  return (
    <OrdersStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <OrdersStack.Screen name="DistributorOrders" component={DistributorOrdersScreen} options={{ title: 'Incoming Orders' }} />
      <OrdersStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Order Operations' }} />
    </OrdersStack.Navigator>
  );
}

function PaymentsStackScreen() {
  return (
    <PaymentsStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <PaymentsStack.Screen name="Payments" component={PaymentsScreen} options={{ title: 'Collect Payments' }} />
      <PaymentsStack.Screen name="DistributorLedger" component={LedgerScreen} options={{ title: 'Ledger Audit' }} />
    </PaymentsStack.Navigator>
  );
}

function AccountStackScreen() {
  return (
    <AccountStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <AccountStack.Screen name="DistributorProfile" component={ProfileScreen} options={{ title: 'Wholesaler Profile' }} />
      <AccountStack.Screen name="CreditManagement" component={CreditManagementScreen} options={{ title: 'Retailer Credit Limits' }} />
    </AccountStack.Navigator>
  );
}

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
      <Tab.Screen name="CatalogTab" component={CatalogStackScreen} options={{ title: 'Catalog' }} />
      <Tab.Screen name="OrdersTab" component={OrdersStackScreen} options={{ title: 'Orders' }} />
      <Tab.Screen name="PaymentsTab" component={PaymentsStackScreen} options={{ title: 'Payments' }} />
      <Tab.Screen name="AccountTab" component={AccountStackScreen} options={{ title: 'Manage' }} />
    </Tab.Navigator>
  );
}
