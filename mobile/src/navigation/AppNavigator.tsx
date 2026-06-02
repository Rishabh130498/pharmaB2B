import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from '../store/authStore';
import AuthStack from './AuthStack';
import RetailerTabNavigator from './RetailerTabNavigator';
import DistributorTabNavigator from './DistributorTabNavigator';
import AdminTabNavigator from './AdminTabNavigator';
import PendingScreen from '../screens/common/PendingScreen';

const Stack = createStackNavigator();

export default function AppNavigator() {
  const { isAuthenticated, user, initialize, isLoading } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated || !user ? (
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : user.role === 'ADMIN' ? (
        <Stack.Screen name="AdminDashboard" component={AdminTabNavigator} />
      ) : user.role === 'DISTRIBUTOR' ? (
        <Stack.Screen name="DistributorDashboard" component={DistributorTabNavigator} />
      ) : user.accountStatus === 'PENDING' ? (
        // Retailer but pending status
        <Stack.Screen name="Pending" component={PendingScreen} />
      ) : (
        // Retailer verified
        <Stack.Screen name="RetailerDashboard" component={RetailerTabNavigator} />
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f172a',
  },
});
