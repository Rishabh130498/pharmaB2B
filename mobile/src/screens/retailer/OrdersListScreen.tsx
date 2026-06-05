import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { apiService } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from '../../utils/translations';

export default function OrdersListScreen({ navigation }: any) {
  const { language } = useAuthStore();
  const t = useTranslation(language);

  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'PAST'>('ACTIVE');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async (showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    setError(null);
    try {
      const response = await apiService.get('/retailer/orders');
      if (response.data?.success) {
        const ordersList = Array.isArray(response.data.data) ? response.data.data : (response.data.data?.orders || []);
        setOrders(ordersList);
      } else {
        setError(response.data?.error?.message || 'Failed to fetch orders.');
      }
    } catch (err: any) {
      setError(err.message || 'Connection failed.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const response = await apiService.get('/retailer/orders');
      if (response.data?.success) {
        const ordersList = Array.isArray(response.data.data) ? response.data.data : (response.data.data?.orders || []);
        setOrders(ordersList);
      }
    } catch (err) {
      console.warn('Refresh failed');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = (orders || []).filter((o) => {
    const isPast = o?.status === 'DELIVERED' || o?.status === 'CANCELLED';
    return activeTab === 'ACTIVE' ? !isPast : isPast;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PLACED':
        return { bg: '#e0f2fe', text: '#0369a1' }; // blue
      case 'ACCEPTED':
        return { bg: '#faf5ff', text: '#6b21a8' }; // purple
      case 'PACKED':
        return { bg: '#fef3c7', text: '#b45309' }; // amber
      case 'OUT_FOR_DELIVERY':
        return { bg: '#eff6ff', text: '#1d4ed8' }; // indigo
      case 'DELIVERED':
        return { bg: '#e8f5e9', text: '#388e3c' }; // green
      case 'CANCELLED':
        return { bg: '#ffebee', text: '#d32f2f' }; // red
      default:
        return { bg: '#f1f5f9', text: '#475569' };
    }
  };

  const renderSkeletons = () => {
    return (
      <View style={styles.skeletonContainer}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={styles.skeletonCard}>
            <View style={styles.skeletonHeader} />
            <View style={styles.skeletonLine} />
            <View style={styles.skeletonFooter} />
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Tabs */}
      <View style={styles.tabHeader}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'ACTIVE' && styles.activeTab]}
          onPress={() => setActiveTab('ACTIVE')}
        >
          <Text style={[styles.tabText, activeTab === 'ACTIVE' && styles.activeTabText]}>
            {t('activeOrders')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'PAST' && styles.activeTab]}
          onPress={() => setActiveTab('PAST')}
        >
          <Text style={[styles.tabText, activeTab === 'PAST' && styles.activeTabText]}>
            {t('pastOrders')}
          </Text>
        </TouchableOpacity>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>{t('errorTitle')}</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchOrders()}>
            <Text style={styles.retryBtnText}>{t('retry')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && !refreshing && renderSkeletons()}

      {!loading && !error && (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1976d2']} />
          }
          renderItem={({ item }) => {
            const { bg, text } = getStatusColor(item?.status || 'PENDING');
            const dateStr = item?.createdAt ? new Date(item.createdAt).toLocaleDateString(
              language === 'hi' ? 'hi-IN' : 'en-US',
              { dateStyle: 'medium' }
            ) : 'N/A';
            const shortId = item?.id ? item.id.slice(0, 8) : 'UNKNOWN';

            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('OrderDetail', { order: item })}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.orderId} numberOfLines={1}>
                    {t('orderId')}: #{shortId}
                  </Text>
                  <Text style={[styles.statusBadge, { backgroundColor: bg, color: text }]}>
                    {item?.status || 'PENDING'}
                  </Text>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.distributorName}>
                    Wholesaler: Capsulit Udaipur Wholesalers
                  </Text>
                  <Text style={styles.orderDate}>{dateStr}</Text>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.itemCount}>
                    {item?.items?.length || 1} {language === 'hi' ? 'दवाइयां' : 'Item(s)'}
                  </Text>
                  <Text style={styles.totalValue}>₹{Number(item?.totalAmount || 0).toFixed(2)}</Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyText}>
                {language === 'hi'
                  ? activeTab === 'ACTIVE'
                    ? 'कोई सक्रिय आर्डर लंबित नहीं है।'
                    : 'कोई पुराना आर्डर नहीं मिला।'
                  : activeTab === 'ACTIVE'
                  ? 'No active orders in progress.'
                  : 'No order history records found.'}
              </Text>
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
    backgroundColor: '#f8f9fa',
  },
  tabHeader: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#1976d2',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94a3b8',
  },
  activeTabText: {
    color: '#1976d2',
    fontWeight: '800',
  },
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
  },
  statusBadge: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  cardBody: {
    marginBottom: 12,
  },
  distributorName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  orderDate: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 12,
  },
  itemCount: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#388e3c',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    margin: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  errorIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#d32f2f',
    marginBottom: 4,
  },
  errorText: {
    fontSize: 13,
    color: '#7f1d1d',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: '#d32f2f',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  skeletonContainer: {
    padding: 20,
  },
  skeletonCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    height: 120,
    justifyContent: 'space-between',
  },
  skeletonHeader: {
    height: 16,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    width: '60%',
  },
  skeletonLine: {
    height: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    width: '40%',
  },
  skeletonFooter: {
    height: 14,
    backgroundColor: '#f8fafc',
    borderRadius: 4,
    width: '30%',
  },
});
