import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { apiService } from '../../api/client';

export default function PaymentsScreen({ navigation }: any) {
  const [unpaidOrders, setUnpaidOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUnpaidOrders = async () => {
    try {
      const response = await apiService.get('/distributor/orders');
      if (response.data?.success && response.data?.data) {
        const list = response.data.data.orders || [];
        setUnpaidOrders(list.filter((x: any) => x?.paymentStatus !== 'PAID'));
      }
    } catch (err) {
      console.warn('Failed to load pending payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchUnpaidOrders();
    });
    return unsubscribe;
  }, [navigation]);

  const handleRecordPayment = (order: any) => {
    Alert.prompt(
      'Collect Dues 💵',
      `Enter amount collected from ${order?.retailerName || 'Retailer'} (Order Total: ₹${order?.totalAmount}):`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Verify',
          onPress: async (amountStr) => {
            const amount = Number(amountStr);
            if (isNaN(amount) || amount <= 0) {
              Alert.alert('Error', 'Invalid payment amount.');
              return;
            }
            try {
              const payBody = {
                orderId: order?.id,
                amount,
                method: order?.paymentMethod === 'COD' ? 'COD' : 'BANK_TRANSFER',
              };
              const res = await apiService.post('/distributor/payment', payBody);
              if (res.data?.success) {
                Alert.alert('Payment Recorded!', `Successfully logged ₹${amount} for order.`);
                fetchUnpaidOrders();
              }
            } catch (err) {
              Alert.alert('Error', 'Failed to record manual payment.');
            }
          },
        },
      ],
      'plain-text',
      (order?.totalAmount ?? 0).toString()
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Dues Collection</Text>
            <Text style={styles.subtitle}>Log manual cash/COD payments to adjust ledgers</Text>
          </View>
          <TouchableOpacity
            style={styles.ledgerBtn}
            onPress={() => navigation.navigate('DistributorLedger', {})}
          >
            <Text style={styles.ledgerBtnText}>📊 View Ledger Audit</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#10b981" />
        </View>
      ) : (
        <FlatList
          data={unpaidOrders || []}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const shortId = item?.id ? item.id.slice(-6).toUpperCase() : 'UNKNOWN';
            return (
              <View style={styles.orderCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.orderNumber}>Order #{shortId}</Text>
                  <Text style={styles.methodBadge}>{item?.paymentMethod || 'COD'}</Text>
                </View>

                <Text style={styles.retailerName}>{item?.retailerName || 'Aggarwal Chemist'}</Text>
                <Text style={styles.amount}>Unpaid Amount: ₹{item?.totalAmount ?? 0}</Text>

                <View style={styles.btnRow}>
                  <TouchableOpacity
                    style={styles.detailBtn}
                    onPress={() => navigation.navigate('OrderDetail', { orderId: item?.id })}
                  >
                    <Text style={styles.detailBtnText}>View Details</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.collectBtn}
                    onPress={() => handleRecordPayment(item)}
                  >
                    <Text style={styles.collectBtnText}>💵 Collect Cash</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>All received orders are fully PAID. Great job!</Text>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ledgerBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#10b981',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  ledgerBtnText: {
    color: '#10b981',
    fontSize: 11,
    fontWeight: '700',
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
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  methodBadge: {
    fontSize: 10,
    color: '#38bdf8',
    backgroundColor: '#0c4a6e',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    fontWeight: '700',
  },
  retailerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#e2e8f0',
  },
  amount: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f87171',
    marginTop: 8,
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  detailBtn: {
    flex: 1,
    backgroundColor: '#334155',
    height: 38,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  detailBtnText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '700',
  },
  collectBtn: {
    flex: 1.2,
    backgroundColor: '#10b981',
    height: 38,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  collectBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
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
    textAlign: 'center',
  },
});
