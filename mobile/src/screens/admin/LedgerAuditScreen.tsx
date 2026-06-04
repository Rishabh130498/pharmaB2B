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

export default function LedgerAuditScreen({ navigation }: any) {
  const [retailers, setRetailers] = useState<any[]>([]);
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
    fetchRetailers();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerInfo}>
        <Text style={styles.title}>Double-Entry Audit Logs</Text>
        <Text style={styles.subTitle}>Select retailer store to audit ledger debit/credit balances</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#f59e0b" />
        </View>
      ) : (
        <FlatList
          data={retailers || []}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('Ledger', { retailerId: item?.id })}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.storeName}>{item?.storeName || 'N/A'}</Text>
                <Text style={styles.arrow}>→</Text>
              </View>
              <Text style={styles.proprietor}>{item?.proprietorName || 'N/A'} • {item?.mobile || 'N/A'}</Text>
              
              <View style={styles.metrics}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Total Limit</Text>
                  <Text style={styles.metricVal}>₹{item?.creditLimit ?? 0}</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Outstanding</Text>
                  <Text style={[styles.metricVal, { color: '#f87171' }]}>₹{item?.outstandingAmount || 0}</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Available</Text>
                  <Text style={[styles.metricVal, { color: '#10b981' }]}>
                    ₹{(item?.creditLimit || 0) - (item?.outstandingAmount || 0)}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No retailers found to audit.</Text>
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
  headerInfo: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
  },
  subTitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storeName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  arrow: {
    fontSize: 16,
    color: '#38bdf8',
    fontWeight: 'bold',
  },
  proprietor: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
    marginBottom: 12,
  },
  metrics: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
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
    paddingTop: 80,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
  },
});
