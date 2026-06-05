import { Platform, Alert } from 'react-native';
import { apiService } from '../api/client';
import { storage } from '../utils/storage';
import { navigate } from '../navigation/navigationRef';
import { useAuthStore } from '../store/authStore';
import { useNotificationStore } from '../store/notificationStore';

let messaging: any = null;
try {
  messaging = require('@react-native-firebase/messaging').default;
} catch (error) {
  console.warn('[@react-native-firebase/messaging] Native module not loaded, fallback to mock mode.');
}

class NotificationService {
  private unsubscribeOnMessage: (() => void) | null = null;
  private unsubscribeTokenRefresh: (() => void) | null = null;

  /**
   * Initialize Push Notifications
   */
  public async initialize() {
    try {
      if (!messaging) {
        console.log('[NotificationService] Running in simulation/mock mode.');
        this.registerMockListener();
        return;
      }

      // Request permissions
      const hasPermission = await this.requestUserPermission();
      if (!hasPermission) {
        console.log('[NotificationService] Notification permissions denied.');
        return;
      }

      // Fetch and upload token
      await this.getAndRegisterToken();

      // Listen for Token Refresh
      this.unsubscribeTokenRefresh = messaging().onTokenRefresh(async (token: string) => {
        console.log('[NotificationService] FCM Token refreshed:', token);
        await this.sendTokenToBackend(token);
      });

      // Foreground Message Handler
      this.unsubscribeOnMessage = messaging().onMessage(async (remoteMessage: any) => {
        console.log('[NotificationService] Foreground Message received:', remoteMessage);
        
        const title = remoteMessage.notification?.title || 'Capsulit Notification';
        const body = remoteMessage.notification?.body || '';
        const data = remoteMessage.data || {};

        // Add to local Zustand notification list
        useNotificationStore.getState().addNotification({ title, body, data });

        // Show standard alert in foreground
        Alert.alert(title, body, [
          {
            text: 'View',
            onPress: () => this.handleNotificationAction({ data }),
          },
          { text: 'Dismiss', style: 'cancel' },
        ]);
      });

      // Background / Quit State Message Handlers
      messaging().setBackgroundMessageHandler(async (remoteMessage: any) => {
        console.log('[NotificationService] Background Message received:', remoteMessage);
        const title = remoteMessage.notification?.title || 'Capsulit Notification';
        const body = remoteMessage.notification?.body || '';
        const data = remoteMessage.data || {};
        useNotificationStore.getState().addNotification({ title, body, data });
      });

      // Notification tapped when app is in background
      messaging().onNotificationOpenedApp((remoteMessage: any) => {
        console.log('[NotificationService] App opened by notification tap:', remoteMessage);
        this.handleNotificationAction(remoteMessage);
      });

      // Notification tapped when app was closed/quit
      messaging()
        .getInitialNotification()
        .then((remoteMessage: any) => {
          if (remoteMessage) {
            console.log('[NotificationService] App launched from quit state by notification tap:', remoteMessage);
            // Delay navigation slightly to let navigation tree mount
            setTimeout(() => {
              this.handleNotificationAction(remoteMessage);
            }, 1000);
          }
        });

    } catch (err: any) {
      console.warn('[NotificationService] Initialization error (falling back to mock mode):', err.message);
      this.registerMockListener();
    }
  }

  /**
   * Request push notification permissions (iOS + Android)
   */
  private async requestUserPermission(): Promise<boolean> {
    if (!messaging) return false;
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;
    return enabled;
  }

  /**
   * Retrieve FCM token and upload to backend database
   */
  private async getAndRegisterToken() {
    if (!messaging) return;
    try {
      // For iOS simulator, we might not get a token; handle gracefully
      const token = await messaging().getToken();
      if (token) {
        console.log('[NotificationService] Got FCM Token:', token);
        storage.set('fcm_token', token);
        await this.sendTokenToBackend(token);
      }
    } catch (e: any) {
      console.warn('[NotificationService] Could not retrieve FCM token:', e.message);
    }
  }

  /**
   * Send FCM token to backend
   */
  private async sendTokenToBackend(token: string) {
    try {
      await apiService.post('/user/fcm-token', { token });
      console.log('[NotificationService] FCM Token registered on backend successfully.');
    } catch (err: any) {
      console.warn('[NotificationService] Failed to send token to backend:', err.message);
    }
  }

  /**
   * Unregister / Delete token on logout
   */
  public async deleteToken() {
    try {
      const token = storage.getString('fcm_token');
      if (token) {
        await apiService.post('/user/fcm-token/delete', { token });
      }
      storage.delete('fcm_token');
      
      if (messaging) {
        await messaging().deleteToken();
      }
      console.log('[NotificationService] FCM token deleted/unregistered successfully.');
    } catch (err: any) {
      console.warn('[NotificationService] Failed to delete token:', err.message);
    }
  }

  /**
   * Navigate when notification is tapped / actioned
   */
  public async handleNotificationAction(remoteMessage: any) {
    const data = remoteMessage?.data || {};
    const user = useAuthStore.getState().user;
    
    if (!user) {
      console.log('[NotificationService] User not logged in, ignoring notification action.');
      return;
    }

    console.log('[NotificationService] Actioning notification payload:', data);

    try {
      // 1. Order Details Redirection
      if (data.orderId) {
        if (user.role === 'ADMIN') {
          navigate('OrdersTab', {
            screen: 'OrderDetail',
            params: { orderId: data.orderId },
          });
        } else if (user.role === 'DISTRIBUTOR') {
          navigate('OrdersTab', {
            screen: 'OrderDetail',
            params: { orderId: data.orderId },
          });
        } else if (user.role === 'RETAILER') {
          // Fetch complete order details before opening to satisfy retailer screen contract
          const res = await apiService.get(`/retailer/order/${data.orderId}`);
          if (res.data?.success && res.data?.data) {
            navigate('OrdersTab', {
              screen: 'OrderDetail',
              params: { order: res.data.data },
            });
          } else {
            console.warn('[NotificationService] Failed to retrieve order object for retailer detail view');
          }
        }
      } 
      // 2. Retailer Verification Redirection (for Admin)
      else if (data.retailerId && user.role === 'ADMIN') {
        navigate('DashboardTab', {
          screen: 'RetailerDetail',
          params: { retailerId: data.retailerId },
        });
      }
    } catch (err: any) {
      console.warn('[NotificationService] Error executing notification redirection:', err.message);
    }
  }

  /**
   * Mock simulation listener helper
   */
  private registerMockListener() {
    console.log('[NotificationService] Registered console notification logger.');
  }

  /**
   * Trigger a simulated notification (for Mock mode / testing)
   */
  public simulateNotification(title: string, body: string, data: any = {}) {
    console.log('\n--- 🔔 [MOCK NOTIFICATION PUSH] ---');
    console.log(`Title: ${title}`);
    console.log(`Body: ${body}`);
    console.log('Payload Details:', JSON.stringify(data, null, 2));
    console.log('----------------------------------\n');

    // Add to Zustand Store
    useNotificationStore.getState().addNotification({ title, body, data });

    // Show interactive dialog in UI
    Alert.alert(
      `🔔 ${title}`,
      body,
      [
        {
          text: 'Open Details',
          onPress: () => this.handleNotificationAction({ data }),
        },
        { text: 'Close', style: 'cancel' },
      ],
      { cancelable: true }
    );
  }

  /**
   * Cleanup resources on destroy
   */
  public cleanup() {
    if (this.unsubscribeOnMessage) {
      this.unsubscribeOnMessage();
    }
    if (this.unsubscribeTokenRefresh) {
      this.unsubscribeTokenRefresh();
    }
  }
}

export const notificationService = new NotificationService();
