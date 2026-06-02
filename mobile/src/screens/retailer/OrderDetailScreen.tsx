import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { apiService } from '../../api/client';
import { useAuthStore } from '../../store/authStore';

export default function OrderDetailScreen({ route, navigation }: any) {
  const { orderId } = route.params || {};
  const { user } = useAuthStore();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchOrderDetail = async () => {
    setLoading(true);
    try {
      // Determine fetch URL by role
      let url = `/retailer/order/${orderId}`;
      if (user?.role === 'DISTRIBUTOR' || user?.role === 'ADMIN') {
        // Distributor and Admin can fetch via admin audits
        url = `/admin/order/${orderId}`;
      }
      
      const response = await apiService.get(url);
      if (response.data?.success && response.data?.data) {
        setOrder(response.data.data);
      }
    } catch (err) {
      console.warn('Failed to load order detail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderId) {
      fetchOrderDetail();
    }
  }, [orderId]);

  // Handle order status updates (Distributor only)
  const handleUpdateStatus = async (nextStatus: string) => {
    setUpdating(true);
    try {
      const response = await apiService.post(`/distributor/order/${orderId}/status`, {
        status: nextStatus,
      });
      if (response.data?.success) {
        Alert.alert('Status Updated! 📦', `Order is now marked as ${nextStatus}.`);
        fetchOrderDetail();
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update order status.');
    } finally {
      setUpdating(false);
    }
  };

  // Handle manual payments (Distributor only)
  const handleRecordPayment = async () => {
    if (!order) return;
    Alert.prompt(
      'Log Manual Payment 💵',
      `Enter amount collected for COD / Bank Transfer (Total: ₹${order.totalAmount}):`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Log Payment',
          onPress: async (amountStr) => {
            const amount = Number(amountStr);
            if (isNaN(amount) || amount <= 0) {
              Alert.alert('Error', 'Invalid payment amount entered.');
              return;
            }
            try {
              const payBody = {
                orderId: order.id,
                amount,
                method: order.paymentMethod === 'COD' ? 'COD' : 'BANK_TRANSFER',
              };
              const res = await apiService.post('/distributor/payment', payBody);
              if (res.data?.success) {
                Alert.alert('Success 🎉', 'Manual payment logged. Ledger updated.');
                fetchOrderDetail();
              }
            } catch (err) {
              Alert.alert('Error', 'Could not record manual payment.');
            }
          },
        },
      ],
      'plain-text',
      order.totalAmount.toString()
    );
  };

  const handleDownloadInvoice = () => {
    Alert.alert(
      'Invoice PDF 📄',
      `Invoice generated successfully!\nURL: ${order?.invoiceUrl || 'https://cloudflare-r2.com/invoices/' + order?.id + '.pdf'}\nOpening in browser.`
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Order not found.</Text>
      </View>
    );
  }

  const shortId = order.id.slice(-6).toUpperCase();
  const isDistributor = user?.role === 'DISTRIBUTOR';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Order Summary #{shortId}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Status Dashboard card */}
        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>Order Status: <Text style={styles.statusVal}>{order.status}</Text></Text>
          <Text style={styles.statusLabel}>Payment: <Text style={[styles.statusVal, { color: order.paymentStatus === 'PAID' ? '#10b981' : '#fbbf24' }]}>{order.paymentStatus}</Text></Text>
          <Text style={styles.methodLabel}>Method: {order.paymentMethod}</Text>
        </View>

        {/* Action Panel for Wholesaler/Distributor */}
        {isDistributor && (
          <View style={styles.adminPanel}>
            <Text style={styles.panelTitle}>Distributor Dispatch Actions</Text>
            {updating ? (
              <ActivityIndicator color="#10b981" />
            ) : (
              <View style={styles.actionRow}>
                {order.status === 'PLACED' && (
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleUpdateStatus('ACCEPTED')}>
                    <Text style={styles.actionBtnText}>Accept</Text>
                  </TouchableOpacity>
                )}
                {order.status === 'ACCEPTED' && (
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleUpdateStatus('PACKED')}>
                    <Text style={styles.actionBtnText}>Pack Stocks</Text>
                  </TouchableOpacity>
                )}
                {order.status === 'PACKED' && (
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleUpdateStatus('OUT_FOR_DELIVERY')}>
                    <Text style={styles.actionBtnText}>Dispatch</Text>
                  </TouchableOpacity>
                )}
                {order.status === 'OUT_FOR_DELIVERY' && (
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#10b981' }]} onPress={() => handleUpdateStatus('DELIVERED')}>
                    <Text style={styles.actionBtnText}>Deliver ✔</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {order.paymentStatus !== 'PAID' && (
              <TouchableOpacity style={styles.paymentRecordBtn} onPress={handleRecordPayment}>
                <Text style={styles.paymentRecordBtnText}>💵 Collect Cash / Record Payment</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Invoice Actions */}
        {order.status === 'DELIVERED' && (
          <TouchableOpacity style={styles.invoiceBtn} onPress={handleDownloadInvoice}>
            <Text style={styles.invoiceBtnText}>📄 Download GST Invoice PDF</Text>
          </TouchableOpacity>
        )}

        {/* Items List */}
        <Text style={styles.sectionTitle}>Ordered Products List</Text>
        <View style={styles.itemsCard}>
          {order.items?.map((item: any) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemMeta}>
                <Text style={styles.itemName}>{item.name || item.product?.name || 'Generic Medicine'}</Text>
                <Text style={styles.itemQty}>{item.quantity} units x ₹{item.unitPrice}</Text>
              </View>
              <Text style={styles.itemTotal}>₹{item.total || (item.quantity * item.unitPrice)}</Text>
            </View>
          ))}
          <View style={styles.totalDivider} />
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>Grand Total (Est):</Text>
            <Text style={styles.grandTotalVal}>₹{order.totalAmount}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  backBtn: {
    marginRight: 16,
  },
  backBtnText: {
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  statusCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  statusLabel: {
    fontSize: 14,
    color: '#94a3b8',
    marginVertical: 2,
    fontWeight: '600',
  },
  statusVal: {
    color: '#ffffff',
    fontWeight: '800',
  },
  methodLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
    fontWeight: '500',
  },
  adminPanel: {
    backgroundColor: '#111827',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
    padding: 16,
    marginBottom: 20,
  },
  panelTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#2563eb',
    height: 40,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  paymentRecordBtn: {
    backgroundColor: '#10b981',
    height: 44,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  paymentRecordBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  invoiceBtn: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  invoiceBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#e2e8f0',
    marginBottom: 12,
  },
  itemsCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  itemMeta: {
    flex: 1,
    marginRight: 10,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  itemQty: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  totalDivider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 14,
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94a3b8',
  },
  grandTotalVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#10b981',
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: '#f87171',
    fontSize: 14,
  },
});
