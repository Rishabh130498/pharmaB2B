# Implementation Plan — Capsulix B2B React Native Mobile Application

This plan outlines the architecture, layout, navigation, and mock flow validations for the Capsulix B2B medicine marketplace mobile application.

## Core Structure
- **Global Auth & Cart States:** Persisted locally using `react-native-mmkv` and managed with `zustand` stores.
- **Dynamic Role Navigation Routing:** Dynamically parses account status and role parameters (`ADMIN`, `DISTRIBUTOR`, `RETAILER`, `PENDING`) to land the user on their respective dashboard stack.
- **Togglable Backend Mock Layer:** Built-in adapter mapping inside Axios service intercepts requests to simulate OTP SMS console logs, instant GST verifications, manual cash ledger payment bookings, and push alerts.

## Proposed Components
1. **Networking Layer:** `/src/api/client.ts` Axios instance.
2. **Persistence & Stores:** `/src/utils/storage.ts` (MMKV) and `/src/store/authStore.ts` (Zustand).
3. **Navigators:** AppNavigator, AuthStack, RetailerTabNavigator, DistributorTabNavigator, AdminTabNavigator.
4. **Interactive Mock Screens:** Over 20 screens covering retailer buying, distributor catalog updates & payments collection, and admin dashboard KPI tracking.
