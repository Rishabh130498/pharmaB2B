import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text } from 'react-native';
import { useAdminStore } from '../store/adminStore';

// Import admin screens
import DashboardScreen from '../screens/admin/DashboardScreen';
import RetailersListScreen from '../screens/admin/RetailersListScreen';
import RetailerDetailScreen from '../screens/admin/RetailerDetailScreen';
import AdminOrdersScreen from '../screens/admin/AdminOrdersScreen';
import OrderDetailScreen from '../screens/admin/OrderDetailScreen'; // Dedicated admin order detail
import LedgersScreen from '../screens/admin/LedgersScreen'; // Dedicated ledgers list
import OverdueScreen from '../screens/admin/OverdueScreen';
import LedgerScreen from '../screens/retailer/LedgerScreen';
import DistributorProfileScreen from '../screens/admin/DistributorProfileScreen';

const Tab = createBottomTabNavigator();
const DashboardStack = createStackNavigator();
const OrdersStack = createStackNavigator();
const CreditStack = createStackNavigator();
const DistributorStack = createStackNavigator();

function DashboardStackScreen() {
  return (
    <DashboardStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <DashboardStack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Admin Overview' }} />
      <DashboardStack.Screen name="RetailersList" component={RetailersListScreen} options={{ title: 'KYC Retailers Queue' }} />
      <DashboardStack.Screen name="RetailerDetail" component={RetailerDetailScreen} options={{ title: 'Retailer KYC Dossier' }} />
    </DashboardStack.Navigator>
  );
}

function OrdersStackScreen() {
  return (
    <OrdersStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <OrdersStack.Screen name="AdminOrders" component={AdminOrdersScreen} options={{ title: 'All B2B Orders' }} />
      <OrdersStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Order Details' }} />
    </OrdersStack.Navigator>
  );
}

function CreditStackScreen() {
  return (
    <CreditStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <CreditStack.Screen name="LedgerAudit" component={LedgersScreen} options={{ title: 'Ledger Registry' }} />
      <CreditStack.Screen name="Overdue" component={OverdueScreen} options={{ title: 'Overdue Dues Tracker' }} />
      <CreditStack.Screen name="Ledger" component={LedgerScreen} options={{ title: 'Retailer Ledger' }} />
    </CreditStack.Navigator>
  );
}

function DistributorStackScreen() {
  return (
    <DistributorStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <DistributorStack.Screen name="DistributorProfile" component={DistributorProfileScreen} options={{ title: 'Wholesaler Config' }} />
    </DistributorStack.Navigator>
  );
}

export default function AdminTabNavigator() {
  const { pendingKycCount } = useAdminStore();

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
        tabBarActiveTintColor: '#c2185b', // Pink/red for admin accent
        tabBarInactiveTintColor: '#64748b',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ color }) => {
          let label = '';
          if (route.name === 'DashboardTab') label = '📊';
          else if (route.name === 'OrdersTab') label = '📦';
          else if (route.name === 'CreditTab') label = '⚖️';
          else if (route.name === 'DistributorTab') label = '🏢';
          return <Text style={{ color, fontSize: 18 }}>{label}</Text>;
        },
      })}
    >
      <Tab.Screen 
        name="DashboardTab" 
        component={DashboardStackScreen} 
        options={{ 
          title: 'Dashboard',
          tabBarBadge: pendingKycCount > 0 ? pendingKycCount : undefined,
          tabBarBadgeStyle: { backgroundColor: '#c2185b', color: '#ffffff', fontSize: 10, fontWeight: 'bold' }
        }} 
      />
      <Tab.Screen name="OrdersTab" component={OrdersStackScreen} options={{ title: 'Orders' }} />
      <Tab.Screen name="CreditTab" component={CreditStackScreen} options={{ title: 'Credit' }} />
      <Tab.Screen name="DistributorTab" component={DistributorStackScreen} options={{ title: 'Distributor' }} />
    </Tab.Navigator>
  );
}
