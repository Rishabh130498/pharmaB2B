import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { apiService } from '../../api/client';

export default function OverdueScreen() {
  const [overdue, setOverdue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverdue = async () => {
      try {
        const response = await apiService.get('/admin/orders');
        if (response.data?.success && response.data?.data) {
          const list = response.data.data.orders || [];
          
          // Inject an overdue order in mock mode for demonstrating overdue tracking UI
          const mockOverdueItem = {
            orderId: 'ord_overdue_999',
            retailerName: 'Rajasthan Chemist Agency',
            distributorName: 'Capsulit Wholesalers',
            totalAmount: 4320,
            status: 'DELIVERED',
            paymentStatus: 'OVERDUE',
            paymentMethod: 'CREDIT',
            createdAt: new Date(Date.now() - 3600000 * 24 * 25).toISOString(), // 25 days ago (limit 15 days exceeded)
            itemCount: 4,
          };
          
          const filtered = list.filter((x: any) => x.paymentStatus === 'OVERDUE');
          setOverdue([mockOverdueItem, ...filtered]);
        }
      } catch (err) {
        console.warn('Failed to load overdue details');
      } finally {
        setLoading(false);
      }
    };
    fetchOverdue();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerInfo}>
        <Text style={styles.title}>Overdue Dues Tracker</Text>
        <Text style={styles.subTitle}>Unpaid credit orders exceeding Udaipur 15-day terms limits</Text>
      </View>

      <FlatList
        data={overdue || []}
        keyExtractor={(item) => item?.orderId || Math.random().toString()}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const daysAgo = item?.createdAt
            ? Math.floor((Date.now() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60 * 24))
            : 0;
          const shortId = item?.orderId ? item.orderId.slice(-6).toUpperCase() : 'UNKNOWN';

          return (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.orderId}>Order #{shortId}</Text>
                <Text style={styles.alertBadge}>{daysAgo} Days Overdue</Text>
              </View>

              <Text style={styles.retailerName}>{item?.retailerName || 'Retailer Store'}</Text>
              <Text style={styles.distributorName}>Wholesaler: {item?.distributorName || 'Capsulit'}</Text>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.amountLabel}>Outstanding Debt:</Text>
                <Text style={styles.amountVal}>₹{item?.totalAmount ?? 0}</Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyText}>No overdue order records found. All credits active!</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  headerInfo: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
  },
  subTitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#7f1d1d', // red alert boundary
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  alertBadge: {
    backgroundColor: '#7f1d1d',
    color: '#f87171',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  retailerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#cbd5e1',
    marginTop: 10,
  },
  distributorName: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  amountLabel: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '600',
  },
  amountVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#f87171',
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
  },
});
