import React, { useState, useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text, Alert, Modal, View, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { CommonActions } from '@react-navigation/native';
import appConfig from '../../app.json';
import { useAuthStore } from '../store/authStore';
import { apiService } from '../api/client';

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
  const { user, updateProfileComplete } = useAuthStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [gstFile, setGstFile] = useState<{ filename: string; base64: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && user.role === 'RETAILER' && user.profileComplete === false) {
      setModalVisible(true);
    }
  }, [user]);

  const handleCompleteProfile = async () => {
    if (!email || !gstin) {
      Alert.alert('Error', 'Please fill in both Email and GSTIN.');
      return;
    }
    setLoading(true);
    try {
      const response = await apiService.put('/retailer/profile/complete', {
        email,
        gstin,
        gstCertificateFile: gstFile || undefined,
      });
      if (response.data?.success) {
        Alert.alert('Success 🎉', 'Profile completed successfully.');
        updateProfileComplete(true);
        setModalVisible(false);
      } else {
        Alert.alert('Error', response.data?.error?.message || 'Failed to complete profile.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error?.message || 'Failed to complete profile.');
    } finally {
      setLoading(false);
    }
  };

  const simulateGstUpload = () => {
    const mockFile = {
      filename: `gst_cert_${Date.now()}.pdf`,
      base64: 'data:application/pdf;base64,JVBERi0xLjQKJdPr6eEKMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiA+PgplbmRvYmo=',
    };
    setGstFile(mockFile);
    Alert.alert('Certificate Attached 📄', 'GST certificate has been attached successfully.');
  };

  return (
    <View style={{ flex: 1 }}>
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

      {/* Complete Profile Popup */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Complete Your Profile 📋</Text>
            <Text style={styles.modalSubTitle}>
              Please provide your email and GST details for tax compliance and invoice confirmations.
            </Text>

            <Text style={styles.inputLabel}>Email Address *</Text>
            <TextInput
              testID="popup_email_input"
              style={styles.modalInput}
              value={email}
              onChangeText={setEmail}
              placeholder="e.g. store@gmail.com"
              placeholderTextColor="#64748b"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.inputLabel}>GST Number *</Text>
            <TextInput
              testID="popup_gst_input"
              style={styles.modalInput}
              value={gstin}
              onChangeText={setGstin}
              placeholder="e.g. 08AAAAA1111A1Z1"
              placeholderTextColor="#64748b"
              autoCapitalize="characters"
              maxLength={15}
            />

            <Text style={styles.inputLabel}>GST Certificate (Optional)</Text>
            <TouchableOpacity
              testID="popup_gst_file_button"
              onPress={simulateGstUpload}
              style={[styles.uploadButton, gstFile ? styles.uploaded : null]}
            >
              <Text style={styles.uploadButtonText}>
                {gstFile ? '📄 Certificate Attached' : '📤 Upload Certificate'}
              </Text>
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity
                testID="popup_skip_button"
                style={[styles.modalBtn, styles.modalCancelBtn]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalBtnText}>Skip for Now</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID="popup_submit_button"
                style={[styles.modalBtn, styles.modalSaveBtn]}
                onPress={handleCompleteProfile}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.modalBtnText}>Save Profile</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 8,
  },
  modalSubTitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 20,
    lineHeight: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#cbd5e1',
    marginBottom: 6,
    marginTop: 10,
  },
  modalInput: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    color: '#ffffff',
    fontSize: 14,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 10,
  },
  uploadButton: {
    backgroundColor: '#334155',
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#38bdf8',
    marginTop: 4,
    marginBottom: 24,
  },
  uploaded: {
    borderColor: '#10b981',
    backgroundColor: '#064e3b',
  },
  uploadButtonText: {
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginLeft: 12,
    minWidth: 90,
    alignItems: 'center',
  },
  modalCancelBtn: {
    backgroundColor: '#334155',
  },
  modalSaveBtn: {
    backgroundColor: '#0ea5e9',
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
