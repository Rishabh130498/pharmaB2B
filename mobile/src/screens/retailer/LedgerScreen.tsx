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

export default function LedgerScreen({ route }: any) {
  const { language } = useAuthStore();
  const t = useTranslation(language);
  const { retailerId } = route?.params || {};

  const [activeFilter, setActiveFilter] = useState<'ALL' | 'DEBIT' | 'CREDIT'>('ALL');
  const [ledger, setLedger] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Credit limits parameters
  const [creditLimit, setCreditLimit] = useState(50000);
  const [outstanding, setOutstanding] = useState(15000);

  const availableCredit = creditLimit - outstanding;

  const loadData = async (showLoadingIndicator = true) => {
    if (showLoadingIndicator) setLoading(true);
    setError(null);
    try {
      // Fetch credit limits profile
      const profileUrl = retailerId ? `/admin/retailer/${retailerId}` : '/retailer/profile';
      const profResponse = await apiService.get(profileUrl);
      if (profResponse.data?.success && profResponse.data?.data) {
        const pLimit = profResponse.data.data.creditLimit;
        const limitVal = typeof pLimit === 'object' && pLimit !== null ? (pLimit?.creditLimit ?? 50000) : (pLimit ?? 50000);
        setCreditLimit(Number(limitVal));
        setOutstanding(profResponse.data.data.outstandingAmount ?? 0);
      }

      // Fetch ledger history entries
      const ledgerUrl = retailerId ? `/admin/retailer/${retailerId}/ledger` : '/retailer/ledger';
      const ledgResponse = await apiService.get(ledgerUrl);
      if (ledgResponse.data?.success) {
        const data = ledgResponse.data.data;
        const ledgerArray = Array.isArray(data) ? data : (data?.ledger || []);
        setLedger(ledgerArray);
      } else {
        setError(ledgResponse.data?.error?.message || 'Failed to load ledger records.');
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
      const profileUrl = retailerId ? `/admin/retailer/${retailerId}` : '/retailer/profile';
      const profResponse = await apiService.get(profileUrl);
      if (profResponse.data?.success && profResponse.data?.data) {
        const pLimit = profResponse.data.data.creditLimit;
        const limitVal = typeof pLimit === 'object' && pLimit !== null ? (pLimit?.creditLimit ?? 50000) : (pLimit ?? 50000);
        setCreditLimit(Number(limitVal));
        setOutstanding(profResponse.data.data.outstandingAmount ?? 0);
      }

      const ledgerUrl = retailerId ? `/admin/retailer/${retailerId}/ledger` : '/retailer/ledger';
      const ledgResponse = await apiService.get(ledgerUrl);
      if (ledgResponse.data?.success) {
        const data = ledgResponse.data.data;
        const ledgerArray = Array.isArray(data) ? data : (data?.ledger || []);
        setLedger(ledgerArray);
      }
    } catch (err) {
      console.warn('Refresh failed');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [retailerId]);

  const filteredLedger = (ledger || []).filter((item) => {
    if (activeFilter === 'ALL') return true;
    return item?.transactionType === activeFilter;
  });

  const renderSkeletons = () => {
    return (
      <View style={styles.skeletonContainer}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={styles.skeletonCard}>
            <View style={styles.skeletonHeader} />
            <View style={styles.skeletonLine} />
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Outstanding Balance calculations summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryPrimaryRow}>
          <View>
            <Text style={styles.summaryLabel}>{t('outstanding')}</Text>
            <Text style={styles.summaryOutstanding}>₹{outstanding.toFixed(2)}</Text>
          </View>
          <View style={styles.badgeContainer}>
            <Text style={styles.creditBadge}>Udhaar Account</Text>
          </View>
        </View>

        <View style={styles.summarySecondaryGrid}>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>{t('availableCredit')}</Text>
            <Text style={styles.gridValue}>₹{availableCredit.toFixed(2)}</Text>
          </View>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>{t('creditLimit')}</Text>
            <Text style={styles.gridValue}>₹{creditLimit.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        <TouchableOpacity
          style={[styles.filterBtn, activeFilter === 'ALL' && styles.filterBtnActive]}
          onPress={() => setActiveFilter('ALL')}
        >
          <Text style={[styles.filterBtnText, activeFilter === 'ALL' && styles.filterBtnTextActive]}>
            {t('filterAll')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterBtn, activeFilter === 'DEBIT' && styles.filterBtnActive]}
          onPress={() => setActiveFilter('DEBIT')}
        >
          <Text style={[styles.filterBtnText, activeFilter === 'DEBIT' && styles.filterBtnTextActive]}>
            {t('filterDebit')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterBtn, activeFilter === 'CREDIT' && styles.filterBtnActive]}
          onPress={() => setActiveFilter('CREDIT')}
        >
          <Text style={[styles.filterBtnText, activeFilter === 'CREDIT' && styles.filterBtnTextActive]}>
            {t('filterCredit')}
          </Text>
        </TouchableOpacity>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>{t('errorTitle')}</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadData()}>
            <Text style={styles.retryBtnText}>{t('retry')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && !refreshing && renderSkeletons()}

      {!loading && !error && (
        <FlatList
          data={filteredLedger}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1976d2']} />
          }
          renderItem={({ item }) => {
            const isDebit = item?.transactionType === 'DEBIT';
            const dateStr = item?.createdAt ? new Date(item.createdAt).toLocaleDateString(
              language === 'hi' ? 'hi-IN' : 'en-US',
              { month: 'short', day: 'numeric', year: 'numeric' }
            ) : 'N/A';

            return (
              <View style={styles.ledgerCard}>
                <View style={styles.ledgerLeft}>
                  <Text style={styles.ledgerDesc}>{item?.description || 'Transaction'}</Text>
                  <Text style={styles.ledgerDate}>{dateStr}</Text>
                  <Text style={styles.ledgerRunning}>
                    {t('runningBalance')}: ₹{Number(item?.runningBalance || 0).toFixed(2)}
                  </Text>
                </View>
                <View style={styles.ledgerRight}>
                  <Text style={[styles.ledgerAmount, isDebit ? styles.textDebit : styles.textCredit]}>
                    {isDebit ? '+' : '-'} ₹{Number(item?.orderAmount || 0).toFixed(2)}
                  </Text>
                  <Text style={[styles.typeBadge, isDebit ? styles.badgeDebit : styles.badgeCredit]}>
                    {item?.transactionType || 'DEBIT'}
                  </Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📖</Text>
              <Text style={styles.emptyText}>
                {language === 'hi'
                  ? 'कोई लेनदेन रिकॉर्ड नहीं मिला।'
                  : 'No ledger transaction records found.'}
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
  summaryCard: {
    backgroundColor: '#1976d2', // Blue outstanding header background
    padding: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#1976d2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryPrimaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#93c5fd',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summaryOutstanding: {
    fontSize: 30,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 4,
  },
  badgeContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  creditBadge: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  summarySecondaryGrid: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
    paddingTop: 16,
  },
  gridItem: {
    flex: 1,
  },
  gridLabel: {
    fontSize: 11,
    color: '#93c5fd',
    fontWeight: '600',
  },
  gridValue: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '800',
    marginTop: 2,
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterBtnActive: {
    backgroundColor: '#1976d2',
    borderColor: '#1976d2',
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  filterBtnTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  ledgerCard: {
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
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ledgerLeft: {
    flex: 1,
    marginRight: 10,
  },
  ledgerDesc: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  ledgerDate: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
  ledgerRunning: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 6,
    fontWeight: '600',
  },
  ledgerRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  ledgerAmount: {
    fontSize: 15,
    fontWeight: '800',
  },
  textDebit: {
    color: '#d32f2f', // debits add outstanding
  },
  textCredit: {
    color: '#388e3c', // credits clear outstanding
  },
  typeBadge: {
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  badgeDebit: {
    backgroundColor: '#ffebee',
    color: '#d32f2f',
  },
  badgeCredit: {
    backgroundColor: '#e8f5e9',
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
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    height: 80,
    justifyContent: 'space-between',
  },
  skeletonHeader: {
    height: 14,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    width: '60%',
  },
  skeletonLine: {
    height: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    width: '30%',
  },
});
