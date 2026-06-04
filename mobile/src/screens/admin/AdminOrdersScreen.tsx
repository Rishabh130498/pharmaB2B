import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  TextInput,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { apiService } from '../../api/client';

export default function AdminOrdersScreen({ navigation }: any) {
  const [orders, setOrders] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<string>('ALL');
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    setError(null);
    try {
      const response = await apiService.get('/admin/orders');
      if (response.data?.success && response.data?.data) {
        setOrders(response.data.data.orders || []);
      } else {
        setError('Failed to fetch platform orders.');
      }
    } catch (err: any) {
      setError(err?.message || 'Connection error.');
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

  const filteredOrders = (orders || []).filter((ord) => {
    // 1. Status Filter
    const matchesStatus = statusFilter === 'ALL' || ord?.status === statusFilter;
    
    // 2. Payment Filter
    const matchesPayment = paymentFilter === 'ALL' || ord?.paymentStatus === paymentFilter;

    // 3. Search text
    const query = (search || '').toLowerCase();
    const shortId = ord?.orderId ? ord.orderId.slice(-6).toLowerCase() : '';
    const matchesSearch =
      !query ||
      shortId.includes(query) ||
      (ord?.retailerName || '').toLowerCase().includes(query) ||
      (ord?.distributorName || '').toLowerCase().includes(query) ||
      (ord?.orderId || '').toLowerCase().includes(query);

    return matchesStatus && matchesPayment && matchesSearch;
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Search inputs */}
      <View style={styles.searchBarContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by order ID, retailer shop..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Status Filter Scroll */}
      <View style={styles.filtersWrapper}>
        <Text style={styles.filterTitle}>Status:</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['ALL', 'PLACED', 'ACCEPTED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']}
          keyExtractor={(item) => item}
          style={styles.filterScroll}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.chip,
                statusFilter === item && styles.activeChip,
                statusFilter === item && { backgroundColor: '#c2185b' },
              ]}
              onPress={() => setStatusFilter(item)}
              activeOpacity={0.7}
            >
              <Text style={[styles.chipText, statusFilter === item && styles.activeChipText]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Payment Filter Scroll */}
      <View style={[styles.filtersWrapper, { borderBottomWidth: 1, borderBottomColor: '#1e293b', paddingBottom: 10 }]}>
        <Text style={styles.filterTitle}>Payment:</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['ALL', 'PENDING', 'PAID', 'OVERDUE']}
          keyExtractor={(item) => item}
          style={styles.filterScroll}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.chip,
                paymentFilter === item && styles.activeChip,
                paymentFilter === item && { backgroundColor: '#c2185b' },
              ]}
              onPress={() => setPaymentFilter(item)}
              activeOpacity={0.7}
            >
              <Text style={[styles.chipText, paymentFilter === item && styles.activeChipText]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c2185b" />
          <Text style={styles.loadingText}>Fetching B2B order records...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>⚠️ Failed to load orders</Text>
          <Text style={styles.errorSub}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => { setLoading(true); fetchOrders(); }}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item?.orderId || Math.random().toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#c2185b" colors={['#c2185b']} />
          }
          renderItem={({ item }) => {
            const statusStyle = getStatusColor(item?.status);
            const shortId = item?.orderId ? item.orderId.slice(-6).toUpperCase() : 'UNKNOWN';
            const dateStr = item?.createdAt
              ? new Date(item.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : 'N/A';

            return (
              <TouchableOpacity
                style={styles.orderCard}
                onPress={() => navigation.navigate('OrderDetail', { orderId: item?.orderId })}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.orderNumber}>Order #{shortId}</Text>
                  <Text style={styles.orderDate}>{dateStr}</Text>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.retailerName}>{item?.retailerName || 'Retailer Shop'}</Text>
                  <Text style={styles.distributorName}>Wholesaler: {item?.distributorName || 'Capsulit'}</Text>
                  <Text style={styles.totalVal}>₹{(item?.totalAmount ?? 0).toLocaleString('en-IN')}</Text>
                </View>

                <View style={styles.badgeRow}>
                  <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
                    <Text style={[styles.badgeText, { color: statusStyle.txt }]}>{item?.status || 'UNKNOWN'}</Text>
                  </View>
                  <Text style={styles.payText}>
                    • Payment: {item?.paymentStatus || 'PENDING'} ({item?.paymentMethod || 'COD'})
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyText}>No matching orders found.</Text>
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
  searchBarContainer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  searchInput: {
    height: 44,
    backgroundColor: '#1e293b',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 16,
    color: '#ffffff',
    fontSize: 14,
  },
  filtersWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 6,
  },
  filterTitle: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '800',
    width: 60,
    textTransform: 'uppercase',
  },
  filterScroll: {
    flex: 1,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#1e293b',
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  activeChip: {
    borderColor: '#c2185b',
  },
  chipText: {
    color: '#cbd5e1',
    fontSize: 10,
    fontWeight: '700',
  },
  activeChipText: {
    color: '#ffffff',
  },
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  orderCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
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
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  cardBody: {
    marginBottom: 12,
  },
  retailerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  distributorName: {
    fontSize: 12,
    color: '#64748b',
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
    fontSize: 9,
    fontWeight: '900',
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
    padding: 40,
  },
  loadingText: {
    color: '#64748b',
    marginTop: 12,
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 12,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '800',
  },
  errorSub: {
    color: '#64748b',
    marginTop: 4,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#c2185b',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 16,
  },
  retryText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
