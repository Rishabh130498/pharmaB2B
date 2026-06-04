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

export default function DistributorOrdersScreen({ navigation }: any) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = async () => {
    try {
      const response = await apiService.get('/distributor/orders');
      if (response.data?.success && response.data?.data) {
        setOrders(response.data.data.orders || []);
      }
    } catch (err) {
      console.warn('Failed to load incoming orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchOrders();
    });
    return unsubscribe;
  }, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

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
      <View style={styles.header}>
        <Text style={styles.title}>Incoming Orders</Text>
        <Text style={styles.subtitle}>Track, approve, pack and deliver chemist stocks</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#10b981" />
        </View>
      ) : (
        <FlatList
          data={orders || []}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={onRefresh}
          renderItem={({ item }) => {
            const statusStyle = getStatusColor(item?.status);
            const shortId = item?.id ? item.id.slice(-6).toUpperCase() : 'UNKNOWN';
            const dateStr = item?.createdAt ? new Date(item.createdAt).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
            }) : 'N/A';

            return (
              <TouchableOpacity
                style={styles.orderCard}
                onPress={() => navigation.navigate('OrderDetail', { orderId: item?.id })}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.orderNumber}>Order #{shortId}</Text>
                  <Text style={styles.orderDate}>{dateStr}</Text>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.retailerName}>{item?.retailerName || item?.retailer?.storeName || 'Store Retailer'}</Text>
                  <Text style={styles.itemCount}>{item?.itemCount || 1} items ordered</Text>
                  <Text style={styles.totalVal}>₹{item?.totalAmount ?? 0}</Text>
                </View>

                <View style={styles.badgeRow}>
                  <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
                    <Text style={[styles.badgeText, { color: statusStyle.txt }]}>{item?.status || 'UNKNOWN'}</Text>
                  </View>
                  <Text style={styles.payBadge}>• Payment: {item?.paymentStatus || 'PENDING'}</Text>
                  <Text style={styles.methodText}>({item?.paymentMethod || 'COD'})</Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No incoming orders received yet.</Text>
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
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
    fontSize: 14,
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
  itemCount: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  totalVal: {
    fontSize: 18,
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
  payBadge: {
    fontSize: 11,
    color: '#cbd5e1',
    fontWeight: '600',
  },
  methodText: {
    fontSize: 11,
    color: '#64748b',
    marginLeft: 4,
    fontWeight: '500',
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
