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

export default function RetailersListScreen({ route, navigation }: any) {
  const { initialFilter } = route.params || {};

  const [retailers, setRetailers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync initial filter from route params if specified
  useEffect(() => {
    if (initialFilter) {
      setFilter(initialFilter);
    }
  }, [initialFilter]);

  const fetchRetailers = async () => {
    setError(null);
    try {
      const response = await apiService.get('/admin/retailers');
      if (response.data?.success && response.data?.data) {
        setRetailers(response.data.data.retailers || []);
      } else {
        setError('Failed to retrieve retailers directory.');
      }
    } catch (err: any) {
      setError(err?.message || 'Connection error.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRetailers();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRetailers();
  };

  // Perform search filtering on both name, proprietor, mobile and GSTIN
  const filtered = (retailers || []).filter((item) => {
    // 1. Status Filter
    const matchesStatus = filter === 'ALL' || item?.accountStatus === filter;

    // 2. Search query filter
    const query = (search || '').toLowerCase();
    const matchesSearch =
      !query ||
      (item?.storeName || '').toLowerCase().includes(query) ||
      (item?.proprietorName || '').toLowerCase().includes(query) ||
      (item?.mobile || '').includes(query) ||
      (item?.gstin || '').toLowerCase().includes(query) ||
      (item?.pincode || '').includes(query);

    return matchesStatus && matchesSearch;
  });

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return { bg: '#064e3b', txt: '#34d399', label: 'APPROVED' };
      case 'REJECTED':
        return { bg: '#7f1d1d', txt: '#f87171', label: 'REJECTED' };
      default:
        return { bg: '#78350f', txt: '#fbbf24', label: 'PENDING' };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Search Header */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by store name, proprietor, GSTIN or mobile..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Filter Chips */}
      <View style={styles.filterBar}>
        {(['ALL', 'PENDING', 'VERIFIED', 'REJECTED'] as const).map((opt) => (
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
          <Text style={styles.loadingText}>Retrieving registrations...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>⚠️ Failed to load directory</Text>
          <Text style={styles.errorSub}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => { setLoading(true); fetchRetailers(); }}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#c2185b" colors={['#c2185b']} />
          }
          renderItem={({ item }) => {
            const badge = getStatusStyle(item?.accountStatus);
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('RetailerDetail', { retailerId: item?.id })}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.storeName}>{item?.storeName || 'Unknown Store'}</Text>
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.badgeText, { color: badge.txt }]}>{badge.label}</Text>
                  </View>
                </View>

                <Text style={styles.proprietor}>{item?.proprietorName || 'N/A'}</Text>
                <Text style={styles.contact}>+91 {item?.mobile || 'N/A'} • Pin {item?.pincode || '313001'}</Text>

                <View style={styles.divider} />

                <View style={styles.cardFooter}>
                  <Text style={styles.gstinLabel}>GSTIN: <Text style={styles.gstinVal}>{item?.gstin || 'N/A'}</Text></Text>
                  <Text style={styles.limitText}>Limit: ₹{item?.creditLimit ?? 0}</Text>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📂</Text>
              <Text style={styles.emptyText}>No matching retailers registered.</Text>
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
    height: 46,
    backgroundColor: '#1e293b',
    borderRadius: 10,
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
    marginHorizontal: 3,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  activeChip: {
    borderColor: '#c2185b',
  },
  chipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  storeName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    flex: 1,
    marginRight: 12,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '900',
  },
  proprietor: {
    fontSize: 13,
    color: '#e2e8f0',
    fontWeight: '600',
  },
  contact: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gstinLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  gstinVal: {
    color: '#cbd5e1',
    fontWeight: '700',
  },
  limitText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10b981',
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
