import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { apiService } from '../../api/client';

export default function AdminOrdersScreen({ navigation }: any) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const response = await apiService.get('/admin/orders');
      if (response.data?.success && response.data?.data) {
        setOrders(response.data.data.orders || []);
      }
    } catch (err) {
      console.warn('Failed to load platform orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PLACED': return { bg: '#1e293b', txt: '#94a3b8' };
      case 'ACCEPTED': return { bg: '#1e3a8a', txt: '#60a5fa' };
      case 'PACKED': return { bg: '#581c87', txt: '#c084fc' };
      case 'OUT_FOR_DELIVERY': return { bg: '#78350f', txt: '#fbbf24' };
      case 'DELIVERED': return { bg: '#064e3b', txt: '#34d399' };
      case 'CANCELLED': return { bg: '#7f1d1d', txt: '#f87171' };
      default: return { bg: '#1e293b', txt: '#94a3b8' };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#f59e0b" />
        </View>
      ) : (
        <FlatList
          data={orders || []}
          keyExtractor={(item) => item?.orderId || Math.random().toString()}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const statusStyle = getStatusColor(item?.status);
            const shortId = item?.orderId ? item.orderId.slice(-6).toUpperCase() : 'UNKNOWN';
            const dateStr = item?.createdAt
              ? new Date(item.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                })
              : 'N/A';

            return (
              <TouchableOpacity
                style={styles.orderCard}
                onPress={() => navigation.navigate('OrderDetail', { orderId: item?.orderId })}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.orderNumber}>Order #{shortId}</Text>
                  <Text style={styles.orderDate}>{dateStr}</Text>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.retailerName}>{item?.retailerName || 'Retailer Store'}</Text>
                  <Text style={styles.distributorName}>Wholesaler: {item?.distributorName || 'Capsulit'}</Text>
                  <Text style={styles.totalVal}>₹{item?.totalAmount ?? 0}</Text>
                </View>

                <View style={styles.badgeRow}>
                  <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
                    <Text style={[styles.badgeText, { color: statusStyle.txt }]}>{item?.status || 'UNKNOWN'}</Text>
                  </View>
                  <Text style={styles.payText}>• Payment: {item?.paymentStatus || 'PENDING'} ({item?.paymentMethod || 'COD'})</Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No B2B orders logged on the platform.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  orderCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    paddingBottom: 8,
    marginBottom: 12,
  },
  orderNumber: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  orderDate: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  cardBody: {
    marginBottom: 12,
  },
  retailerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#e2e8f0',
  },
  distributorName: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  totalVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#10b981',
    marginTop: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  payText: {
    fontSize: 11,
    color: '#cbd5e1',
    fontWeight: '600',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
  },
});
