import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { apiService } from '../../api/client';

export default function LedgerScreen({ route, navigation }: any) {
  const [retailers, setRetailers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Drilldown state
  const [selectedRetailer, setSelectedRetailer] = useState<any | null>(null);
  const [ledgerDetails, setLedgerDetails] = useState<any[]>([]);
  const [ledgerStats, setLedgerStats] = useState<any>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  const fetchRetailers = async (targetId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiService.get('/admin/retailers');
      if (response.data?.success) {
        const list = response.data.data.retailers || [];
        setRetailers(list);
        if (targetId) {
          const found = list.find((r: any) => r.id === targetId);
          if (found) {
            setSelectedRetailer(found);
            loadDetailedLedger(found);
          }
        }
      } else {
        setError('Failed to load retailers list.');
      }
    } catch (err: any) {
      setError(err.message || 'Connection error.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const response = await apiService.get('/admin/retailers');
      if (response.data?.success) {
        setRetailers(response.data.data.retailers || []);
      }
    } catch (e) {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  const loadDetailedLedger = async (retailer: any) => {
    setSelectedRetailer(retailer);
    setLedgerLoading(true);
    try {
      const response = await apiService.get(`/distributor/retailer/${retailer?.id}/ledger`);
      if (response.data?.success) {
        setLedgerDetails(response.data.data.ledger || []);
        setLedgerStats(response.data.data);
      } else {
        Alert.alert('Error', 'Failed to retrieve detailed transaction ledger.');
      }
    } catch (e) {
      Alert.alert('Error', 'Network connectivity failed.');
    } finally {
      setLedgerLoading(false);
    }
  };

  const { retailerId } = route?.params || {};

  useEffect(() => {
    fetchRetailers(retailerId);
  }, [retailerId]);

  const filteredRetailers = (retailers || []).filter((r) => {
    const q = (search || '').toLowerCase();
    return (
      (r?.storeName || '').toLowerCase().includes(q) ||
      (r?.proprietorName || '').toLowerCase().includes(q) ||
      (r?.mobile || '').includes(q)
    );
  });

  if (retailerId && !selectedRetailer) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#10b981" />
      </SafeAreaView>
    );
  }

  if (selectedRetailer) {
    return (
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backBtn} 
            onPress={() => {
              if (route?.params?.retailerId) {
                navigation.goBack();
              } else {
                setSelectedRetailer(null);
              }
            }}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          >
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>{selectedRetailer?.storeName || 'Retailer'}</Text>
            <Text style={styles.subTitle}>Outstanding Balance Check</Text>
          </View>
        </View>

        {ledgerLoading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#f57c00" />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.ledgerScroll}>
            {/* Stats Dashboard */}
            <View style={styles.statsCard}>
              <View style={styles.statRow}>
                <View>
                  <Text style={styles.statLabel}>Outstanding Ledger</Text>
                  <Text style={[styles.statVal, styles.debitText]}>₹{ledgerStats?.outstanding || 0}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.statLabel}>Credit Limit</Text>
                  <Text style={styles.statVal}>₹{ledgerStats?.creditLimit || 0}</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Available Balance</Text>
                <Text style={[styles.statVal, styles.creditText]}>₹{ledgerStats?.availableCredit || 0}</Text>
              </View>
            </View>

            {/* Transactions */}
            <Text style={styles.sectionTitle}>Transactional Log</Text>
            {ledgerDetails.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No historical transactions recorded.</Text>
              </View>
            ) : (
              <View style={styles.transactionCard}>
                {(ledgerDetails || []).map((item, idx) => {
                  const isDebit = item?.transactionType === 'DEBIT';
                  const dateStr = item?.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A';
                  return (
                    <View key={item?.id || idx}>
                      <View style={styles.txRow}>
                        <View style={{ flex: 2 }}>
                          <Text style={styles.txDesc}>{item?.description || 'Transaction'}</Text>
                          <Text style={styles.txDate}>{dateStr}</Text>
                        </View>
                        <View style={{ flex: 1, alignItems: 'flex-end' }}>
                          <Text style={[styles.txAmt, isDebit ? styles.debitText : styles.creditText]}>
                            {isDebit ? '-' : '+'} ₹{item?.orderAmount ?? 0}
                          </Text>
                          <Text style={styles.txBal}>Bal: ₹{item?.runningBalance ?? 0}</Text>
                        </View>
                      </View>
                      {idx < ledgerDetails.length - 1 && <View style={styles.divider} />}
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Ledger Audit</Text>
      </View>

      {/* Search Header */}
      <View style={styles.searchHeader}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search retailer by shop, name or mobile..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#f57c00" />
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetchRetailers()}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredRetailers}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#f57c00']} />
          }
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No matching retailers found.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.retailerCard} onPress={() => loadDetailedLedger(item)}>
              <View style={styles.cardHeader}>
                <Text style={styles.retailerStore}>{item?.storeName || 'Retailer Store'}</Text>
                {item?.isBlocked && <Text style={styles.blockedBadge}>BLOCKED</Text>}
              </View>
              <Text style={styles.propName}>Proprietor: {item?.proprietorName || 'N/A'}</Text>
              <Text style={styles.propName}>Contact: +91 {item?.mobile || 'N/A'}</Text>
              <View style={styles.divider} />
              
              <View style={styles.creditStats}>
                <View>
                  <Text style={styles.creditStatLabel}>Limit</Text>
                  <Text style={styles.creditStatVal}>₹{item?.creditLimit ?? 0}</Text>
                </View>
                <View>
                  <Text style={styles.creditStatLabel}>Outstanding</Text>
                  <Text style={[styles.creditStatVal, styles.debitText]}>₹{item?.outstandingAmount || 0}</Text>
                </View>
                <View>
                  <Text style={styles.creditStatLabel}>Available</Text>
                  <Text style={[styles.creditStatVal, styles.creditText]}>
                    ₹{(item?.creditLimit || 0) - (item?.outstandingAmount || 0)}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    zIndex: 10,
    elevation: 5,
  },
  backBtn: {
    marginRight: 16,
    zIndex: 15,
    elevation: 6,
  },
  backBtnText: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    flex: 1,
  },
  subTitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  searchHeader: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  searchInput: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    height: 44,
    paddingHorizontal: 16,
    color: '#1e293b',
    fontSize: 14,
  },
  listContent: {
    padding: 16,
  },
  retailerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  retailerStore: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
  },
  blockedBadge: {
    fontSize: 9,
    backgroundColor: '#ffebee',
    color: '#d32f2f',
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  propName: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
  creditStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  creditStatLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  creditStatVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 2,
  },
  debitText: {
    color: '#d32f2f',
  },
  creditText: {
    color: '#388e3c',
  },
  drillHeader: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    marginBottom: 8,
  },
  backButtonText: {
    color: '#f57c00',
    fontWeight: '700',
    fontSize: 13,
  },
  shopName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
  },
  subText: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  ledgerScroll: {
    padding: 16,
  },
  statsCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  statVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 8,
  },
  transactionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 32,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  txDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  txDate: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
  txAmt: {
    fontSize: 14,
    fontWeight: '700',
  },
  txBal: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  errorText: {
    color: '#d32f2f',
    marginBottom: 12,
    fontWeight: '600',
  },
  retryBtn: {
    backgroundColor: '#d32f2f',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
