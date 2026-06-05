import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text, Alert } from 'react-native';
import { CommonActions } from '@react-navigation/native';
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
      <DashboardStack.Screen name="RetailerDetail" component={RetailerDetailScreen} options={{ headerShown: false }} />
      <DashboardStack.Screen name="AdminOrders" component={AdminOrdersScreen} options={{ title: 'All B2B Orders' }} />
      <DashboardStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ headerShown: false }} />
      <DashboardStack.Screen name="LedgerAudit" component={LedgersScreen} options={{ title: 'Ledger Registry' }} />
      <DashboardStack.Screen name="Overdue" component={OverdueScreen} options={{ title: 'Overdue Dues Tracker' }} />
      <DashboardStack.Screen name="Ledger" component={LedgerScreen} options={{ title: 'Retailer Ledger' }} />
      <DashboardStack.Screen name="DistributorProfile" component={DistributorProfileScreen} options={{ title: 'Wholesaler Config' }} />
    </DashboardStack.Navigator>
  );
}

function OrdersStackScreen() {
  return (
    <OrdersStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <OrdersStack.Screen name="AdminOrders" component={AdminOrdersScreen} options={{ title: 'All B2B Orders' }} />
      <OrdersStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ headerShown: false }} />
    </OrdersStack.Navigator>
  );
}

function CreditStackScreen() {
  return (
    <CreditStack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#0f172a' }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: 'bold' } }}>
      <CreditStack.Screen name="LedgerAudit" component={LedgersScreen} options={{ title: 'Ledger Registry' }} />
      <CreditStack.Screen name="Overdue" component={OverdueScreen} options={{ title: 'Overdue Dues Tracker' }} />
      <CreditStack.Screen name="Ledger" component={LedgerScreen} options={{ title: 'Retailer Ledger' }} />
      <CreditStack.Screen name="RetailerDetail" component={RetailerDetailScreen} options={{ headerShown: false }} />
      <CreditStack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ headerShown: false }} />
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
    case 'DashboardTab': return 'Dashboard';
    case 'OrdersTab': return 'AdminOrders';
    case 'CreditTab': return 'LedgerAudit';
    case 'DistributorTab': return 'DistributorProfile';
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
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'DashboardTab', e),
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
        name="CreditTab" 
        component={CreditStackScreen} 
        options={{ title: 'Credit' }} 
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'CreditTab', e),
        })}
      />
      <Tab.Screen 
        name="DistributorTab" 
        component={DistributorStackScreen} 
        options={{ title: 'Distributor' }} 
        listeners={({ navigation }) => ({
          tabPress: (e) => handleTabPress(navigation, 'DistributorTab', e),
        })}
      />
    </Tab.Navigator>
  );
}
