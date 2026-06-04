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

export default function RetailersListScreen({ navigation }: any) {
  const [retailers, setRetailers] = useState<any[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'REJECTED'>('ALL');
  const [loading, setLoading] = useState(true);

  const fetchRetailers = async () => {
    try {
      const response = await apiService.get('/admin/retailers');
      if (response.data?.success && response.data?.data) {
        setRetailers(response.data.data.retailers || []);
      }
    } catch (err) {
      console.warn('Failed to load retailers list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchRetailers();
    });
    return unsubscribe;
  }, [navigation]);

  const filtered = (retailers || []).filter((x) => filter === 'ALL' || x?.accountStatus === filter);

  return (
    <SafeAreaView style={styles.container}>
      {/* Tab Filter Controls */}
      <View style={styles.filterBar}>
        {(['ALL', 'PENDING', 'VERIFIED', 'REJECTED'] as const).map((opt) => (
          <TouchableOpacity
            key={opt}
            style={[styles.filterOpt, filter === opt && styles.activeFilter]}
            onPress={() => setFilter(opt)}
          >
            <Text style={[styles.filterOptText, filter === opt && styles.activeFilterText]}>
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#f59e0b" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('RetailerDetail', { retailerId: item?.id })}
            >
              <View style={styles.headerRow}>
                <Text style={styles.storeName}>{item?.storeName || 'N/A'}</Text>
                <Text
                  style={[
                    styles.statusBadge,
                    item?.accountStatus === 'VERIFIED'
                      ? styles.verified
                      : item?.accountStatus === 'REJECTED'
                      ? styles.rejected
                      : styles.pending,
                  ]}
                >
                  {item?.accountStatus || 'PENDING'}
                </Text>
              </View>

              <Text style={styles.proprietor}>{item?.proprietorName || 'N/A'} • {item?.mobile || 'N/A'}</Text>

              <View style={styles.divider} />

              <View style={styles.footerRow}>
                <Text style={styles.gstinText}>GSTIN: {item?.gstin || 'N/A'}</Text>
                <Text style={styles.creditText}>Limit: ₹{item?.creditLimit ?? 0}</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No retailers match the selected status.</Text>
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
  filterBar: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  filterOpt: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 6,
  },
  activeFilter: {
    backgroundColor: '#334155',
  },
  filterOptText: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
  },
  activeFilterText: {
    color: '#ffffff',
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
    borderColor: '#334155',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storeName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    flex: 1,
    marginRight: 10,
  },
  statusBadge: {
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  verified: {
    backgroundColor: '#064e3b',
    color: '#34d399',
  },
  rejected: {
    backgroundColor: '#7f1d1d',
    color: '#f87171',
  },
  pending: {
    backgroundColor: '#78350f',
    color: '#fbbf24',
  },
  proprietor: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gstinText: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  creditText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10b981',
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
