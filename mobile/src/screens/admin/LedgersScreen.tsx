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

export default function LedgersScreen({ navigation }: any) {
  const [retailers, setRetailers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'BLOCKED' | 'OVERDUE'>('ALL');
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLedgers = async () => {
    setError(null);
    try {
      const response = await apiService.get('/admin/retailers');
      if (response.data?.success && response.data?.data) {
        setRetailers(response.data.data.retailers || []);
      } else {
        setError('Failed to fetch credit ledger data.');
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
      fetchLedgers();
    });
    return unsubscribe;
  }, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLedgers();
  };

  const filteredRetailers = (retailers || []).filter((item) => {
    // 1. Status/Block/Overdue Filter
    if (filter === 'BLOCKED') {
      if (!item?.isBlocked && !item?.creditLimit?.isBlocked) return false;
    } else if (filter === 'OVERDUE') {
      // If outstanding is positive, we count it as potential overdue in this simplified view
      if ((item?.outstandingAmount || 0) <= 0) return false;
    }

    // 2. Search filter
    const query = (search || '').toLowerCase();
    return (
      !query ||
      (item?.storeName || '').toLowerCase().includes(query) ||
      (item?.proprietorName || '').toLowerCase().includes(query) ||
      (item?.mobile || '').includes(query)
    );
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Search Header */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search retailer by shop or mobile..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Filter Chips */}
      <View style={styles.filterBar}>
        {(['ALL', 'BLOCKED', 'OVERDUE'] as const).map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[
              styles.filterChip,
              filter === opt && styles.activeChip,
              filter === opt && { backgroundColor: '#c2185b' },
            ]}
            onPress={() => setFilter(opt)}
            activeOpacity={0.7}
          >
            <Text style={[styles.chipText, filter === opt && styles.activeChipText]}>
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c2185b" />
          <Text style={styles.loadingText}>Compiling ledger summary...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>⚠️ Failed to load ledgers</Text>
          <Text style={styles.errorSub}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => { setLoading(true); fetchLedgers(); }}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredRetailers}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#c2185b" colors={['#c2185b']} />
          }
          renderItem={({ item }) => {
            const limit = item?.creditLimit ?? 30000;
            const outstanding = item?.outstandingAmount ?? 0;
            const available = Math.max(0, limit - outstanding);
            const blocked = item?.isBlocked || item?.creditLimit?.isBlocked || false;

            return (
              <TouchableOpacity
                style={[styles.card, blocked && styles.blockedCard]}
                onPress={() => navigation.navigate('Ledger', { retailerId: item?.id, isAdminView: true })}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.storeName}>{item?.storeName || 'Store'}</Text>
                  {blocked ? (
                    <View style={styles.blockedBadge}>
                      <Text style={styles.blockedBadgeText}>BLOCKED</Text>
                    </View>
                  ) : outstanding > 0 ? (
                    <View style={styles.overdueBadge}>
                      <Text style={styles.overdueBadgeText}>ACTIVE DUES</Text>
                    </View>
                  ) : (
                    <View style={styles.cleanBadge}>
                      <Text style={styles.cleanBadgeText}>NO DUES</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.proprietor}>
                  Proprietor: {item?.proprietorName || 'N/A'} • {item?.mobile || 'N/A'}
                </Text>

                <View style={styles.divider} />

                {/* Credit Summary Row */}
                <View style={styles.metricsRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Limit</Text>
                    <Text style={styles.metricVal}>₹{limit.toLocaleString('en-IN')}</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Outstanding</Text>
                    <Text style={[styles.metricVal, { color: '#f87171' }]}>
                      ₹{outstanding.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Available</Text>
                    <Text style={[styles.metricVal, { color: '#34d399' }]}>
                      ₹{available.toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>⚖️</Text>
              <Text style={styles.emptyText}>No ledger records match filters.</Text>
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
  searchContainer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#0f172a',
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
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  filterChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    marginHorizontal: 4,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  activeChip: {
    borderColor: '#c2185b',
  },
  chipText: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  activeChipText: {
    color: '#ffffff',
  },
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  blockedCard: {
    borderColor: '#7f1d1d',
    backgroundColor: '#3b0712',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  storeName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    flex: 1,
    marginRight: 10,
  },
  blockedBadge: {
    backgroundColor: '#7f1d1d',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  blockedBadgeText: {
    color: '#f87171',
    fontSize: 9,
    fontWeight: '900',
  },
  overdueBadge: {
    backgroundColor: '#78350f',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  overdueBadgeText: {
    color: '#fbbf24',
    fontSize: 9,
    fontWeight: '900',
  },
  cleanBadge: {
    backgroundColor: '#064e3b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  cleanBadgeText: {
    color: '#34d399',
    fontSize: 9,
    fontWeight: '900',
  },
  proprietor: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 9,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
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
