import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';

LogBox.ignoreAllLogs();
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppNavigator from './src/navigation/AppNavigator';
import ErrorBoundary from './src/components/ErrorBoundary';
import { logger } from './src/utils/logger';
import { navigationRef } from './src/navigation/navigationRef';
import { notificationService } from './src/services/notification';

const queryClient = new QueryClient();

export default function App() {
  useEffect(() => {
    // 1. Hook JS Unhandled Exceptions
    const defaultErrorHandler = ErrorUtils.getGlobalHandler();
    ErrorUtils.setGlobalHandler((error, isFatal) => {
      logger.error(`[Global Unhandled JS Exception] Fatal: ${isFatal}`, error);
      if (defaultErrorHandler) {
        defaultErrorHandler(error, isFatal);
      }
    });

    // 2. Hook Unhandled Promise Rejections (for React Native environment)
    const originalPromiseRejectionHandler = (global as any).PromiseRejectionTracker;
    if (typeof originalPromiseRejectionHandler === 'function') {
      (global as any).PromiseRejectionTracker = (id: string, rejection: any) => {
        logger.error(`[Global Unhandled Promise Rejection] ID: ${id}`, rejection);
        if (originalPromiseRejectionHandler) {
          originalPromiseRejectionHandler(id, rejection);
        }
      };
    }

    // 3. Initialize Push Notifications and listeners
    notificationService.initialize();
    return () => {
      notificationService.cleanup();
    };
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer ref={navigationRef}>
          <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
          <AppNavigator />
        </NavigationContainer>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
