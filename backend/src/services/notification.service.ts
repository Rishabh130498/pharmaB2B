import admin from 'firebase-admin';
import { prisma } from '../config/database';

let fcmInitialized = false;

// Initialize Firebase Admin using service account JSON if available
try {
  const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (serviceAccountEnv && serviceAccountEnv !== 'your-firebase-service-account-json') {
    const serviceAccount = JSON.parse(serviceAccountEnv);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    fcmInitialized = true;
    console.log('Firebase Admin SDK initialized successfully for FCM push notifications.');
  }
} catch (error: any) {
  console.warn('⚠️ Firebase Admin SDK initialization bypassed or failed:', error.message);
}

/**
 * Sends a push notification to a specific user's registered device token
 */
export async function sendPushNotification(
  userId: string,
  title: string,
  body: string,
  data: Record<string, string> = {}
): Promise<boolean> {
  try {
    // Retrieve the user's fcmToken from the database
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fcmToken: true },
    });

    if (!user || !user.fcmToken) {
      console.log(
        `[PUSH MOCK LOG] User ${userId} has no registered FCM token. Logging notification payload:`
      );
      console.log(`-> Title: "${title}" | Body: "${body}" | Data:`, data);
      return false;
    }

    // Mock logging if FCM is not configured in environment
    if (!fcmInitialized) {
      console.log(`[PUSH MOCK ONLY] Sending FCM push notification to token: ${user.fcmToken}`);
      console.log(`-> Title: "${title}"`);
      console.log(`-> Body: "${body}"`);
      console.log(`-> Data:`, data);
      return true;
    }

    const message = {
      notification: {
        title,
        body,
      },
      data,
      token: user.fcmToken,
    };

    const response = await admin.messaging().send(message);
    console.log(`FCM push notification sent successfully. Message ID: ${response}`);
    return true;
  } catch (error: any) {
    console.error(`FCM notification dispatch failed for User ID ${userId}:`, error.message);
    return false;
  }
}
