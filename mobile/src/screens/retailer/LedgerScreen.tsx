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

export default function LedgerScreen({ route }: any) {
  // If navigated by distributor, retailerId is passed. Otherwise fetches own.
  const { retailerId } = route.params || {};

  const [ledger, setLedger] = useState<any[]>([]);
  const [outstanding, setOutstanding] = useState(0);
  const [creditLimit, setCreditLimit] = useState(0);
  const [availableCredit, setAvailableCredit] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLedger = async () => {
      setLoading(true);
      try {
        const url = retailerId
          ? `/distributor/retailer/${retailerId}/ledger`
          : '/retailer/ledger';
          
        const response = await apiService.get(url);
        if (response.data?.success && response.data?.data) {
          const { ledger: list, outstanding: out, creditLimit: limit, availableCredit: avail } = response.data.data;
          setLedger(list || []);
          setOutstanding(Number(out));
          setCreditLimit(Number(limit));
          setAvailableCredit(Number(avail));
        }
      } catch (err) {
        console.warn('Failed to load ledger');
      } finally {
        setLoading(false);
      }
    };

    fetchLedger();
  }, [retailerId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Account stats panel */}
      <View style={styles.statsCard}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Credit Limit</Text>
          <Text style={styles.statVal}>₹{creditLimit}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Outstanding</Text>
          <Text style={[styles.statVal, { color: '#f87171' }]}>₹{outstanding}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Available</Text>
          <Text style={[styles.statVal, { color: '#10b981' }]}>₹{availableCredit}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Transaction Ledger History</Text>

      <FlatList
        data={ledger}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isDebit = item.transactionType === 'DEBIT';
          return (
            <View style={styles.ledgerCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.txDesc}>{item.description}</Text>
                <Text style={[styles.txAmount, { color: isDebit ? '#f87171' : '#10b981' }]}>
                  {isDebit ? '+' : '-'} ₹{item.orderAmount}
                </Text>
              </View>
              <View style={styles.cardFooter}>
                <Text style={styles.txDate}>
                  {new Date(item.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
                <Text style={styles.runningBal}>Running Bal: ₹{item.runningBalance}</Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyText}>No transaction history found.</Text>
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
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    margin: 20,
    padding: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#e2e8f0',
    marginLeft: 20,
    marginBottom: 8,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  ledgerCard: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  txDesc: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    flex: 1,
    marginRight: 10,
    lineHeight: 18,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '800',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    alignItems: 'center',
  },
  txDate: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  runningBal: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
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
