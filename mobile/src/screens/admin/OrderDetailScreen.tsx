import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  StatusBar,
} from 'react-native';
import { apiService } from '../../api/client';

export default function OrderDetailScreen({ route, navigation }: any) {
  const { orderId } = route.params || {};

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrderDetail = async () => {
    setError(null);
    try {
      const response = await apiService.get(`/admin/order/${orderId}`);
      if (response.data?.success && response.data?.data) {
        setOrder(response.data.data);
      } else {
        setError('Failed to load order dossier.');
      }
    } catch (err: any) {
      setError(err?.message || 'Connection error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderId) {
      fetchOrderDetail();
    }
  }, [orderId]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c2185b" />
          <Text style={styles.loadingText}>Loading order file...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.center}>
          <Text style={styles.errorText}>⚠️ Audit Failed</Text>
          <Text style={styles.errorSub}>{error || 'Order record not found.'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchOrderDetail}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const shortId = order?.id ? order.id.slice(-6).toUpperCase() : 'UNKNOWN';
  const orderDateStr = order?.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }) : 'N/A';

  const statuses = ['PLACED', 'ACCEPTED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const currentIndex = statuses.indexOf(order?.status || 'PLACED');

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'DELIVERED': return { color: '#34d399' };
      case 'CANCELLED': return { color: '#f87171' };
      default: return { color: '#fbbf24' };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Audit Order #{shortId}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Core Order Metadata */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Fulfillment Details</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Order Timestamp</Text>
            <Text style={styles.metaVal}>{orderDateStr}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Order Status</Text>
            <Text style={[styles.metaVal, getStatusStyle(order?.status)]}>{order?.status}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Total Value</Text>
            <Text style={[styles.metaVal, { color: '#10b981', fontWeight: '900' }]}>
              ₹{Number(order?.totalAmount ?? 0).toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Fulfillment Timeline */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Fulfillment Status Pipeline</Text>
          <View style={styles.timeline}>
            {statuses.map((step, idx) => {
              const isPassed = idx <= currentIndex;
              const isCurrent = idx === currentIndex;
              return (
                <View key={step} style={styles.timelineRow}>
                  <View style={styles.dotContainer}>
                    <View style={[styles.dot, isPassed ? styles.activeDot : styles.inactiveDot]} />
                    {idx < statuses.length - 1 && (
                      <View style={[styles.line, idx < currentIndex ? styles.activeLine : styles.inactiveLine]} />
                    )}
                  </View>
                  <Text style={[styles.timelineLabel, isCurrent && styles.activeTimelineLabel]}>
                    {step.replace(/_/g, ' ')}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Mapped Parties */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Involved Parties</Text>
          <Text style={styles.metaLabel}>Retailer Store</Text>
          <Text style={styles.storeName}>{order?.retailer?.storeName || 'Unknown Shop'}</Text>
          <Text style={styles.storeMeta}>Proprietor: {order?.retailer?.proprietorName || 'N/A'}</Text>
          <Text style={styles.storeMeta}>GSTIN: {order?.retailer?.gstin || 'N/A'}</Text>
          <Text style={styles.storeMeta}>Address: {order?.retailer?.address}, Udaipur - {order?.retailer?.pincode}</Text>

          <View style={styles.divider} />

          <Text style={styles.metaLabel}>Fulfillment Wholesaler</Text>
          <Text style={styles.distributorName}>{order?.distributor?.businessName || 'Capsulit'}</Text>
          <Text style={styles.storeMeta}>GSTIN: {order?.distributor?.gstin || 'N/A'}</Text>
        </View>

        {/* Items List */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Shipment Items Inventory</Text>
          {(order?.items || []).map((item: any) => (
            <View key={item?.id} style={styles.itemRow}>
              <View style={{ flex: 2 }}>
                <Text style={styles.itemName}>{item?.product?.name || 'Item'}</Text>
                <Text style={styles.itemMeta}>Salt: {item?.product?.salt || 'N/A'}</Text>
              </View>
              <Text style={styles.itemQty}>x{item?.quantity || 0}</Text>
              <Text style={styles.itemTotal}>₹{Number(item?.total ?? 0).toLocaleString('en-IN')}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Sum Total</Text>
            <Text style={styles.totalAmountVal}>₹{Number(order?.totalAmount ?? 0).toLocaleString('en-IN')}</Text>
          </View>
        </View>

        {/* Payment details */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Settlement & Payments</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Payment Mode</Text>
            <Text style={styles.metaVal}>{order?.paymentMethod || 'CREDIT'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Payment Status</Text>
            <Text style={styles.metaVal}>{order?.paymentStatus || 'PENDING'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Gateway/TXN ID</Text>
            <Text style={styles.metaVal}>{order?.razorpayPaymentId || 'N/A'}</Text>
          </View>
        </View>

        {/* Invoicing desk */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Tax Invoicing</Text>
          <Text style={styles.invoiceDesc}>GST-compliant B2B invoices generated upon delivery confirmation.</Text>
          <View style={styles.invoiceBtnRow}>
            <TouchableOpacity
              style={styles.invoiceBtn}
              onPress={() => Alert.alert('Invoice Viewer', 'Opening PRESIGNED Cloudflare R2 PDF URL.')}
            >
              <Text style={styles.invoiceBtnText}>📄 View PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.invoiceBtn, { backgroundColor: '#334155' }]}
              onPress={() => Alert.alert('Download', 'Invoice PDF downloaded to device storage.')}
            >
              <Text style={[styles.invoiceBtnText, { color: '#cbd5e1' }]}>📥 Download</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Credit Ledger audit trails */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Ledger Transaction Audit</Text>
          {(!order?.creditLedgers || order.creditLedgers.length === 0) ? (
            <Text style={styles.emptyOrders}>No credit ledger transactions bound to this order.</Text>
          ) : (
            (order.creditLedgers || []).map((ledg: any) => {
              const isDebit = ledg.transactionType === 'DEBIT';
              return (
                <View key={ledg.id} style={styles.ledgerRow}>
                  <View>
                    <Text style={styles.ledgerDesc}>{ledg.description || 'Order purchase'}</Text>
                    <Text style={styles.ledgerDate}>{new Date(ledg.createdAt).toLocaleDateString()}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.ledgerAmount, { color: isDebit ? '#ef4444' : '#10b981' }]}>
                      {isDebit ? '-' : '+'} ₹{Number(ledg.orderAmount).toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.ledgerBalance}>Bal: ₹{Number(ledg.runningBalance).toLocaleString('en-IN')}</Text>
                  </View>
                </View>
              );
            })
          )}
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
    backgroundColor: '#0f172a',
    zIndex: 10,
    elevation: 5,
  },
  backBtn: {
    marginRight: 16,
  },
  backBtnText: {
    color: '#c2185b',
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    flex: 1,
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#c2185b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  metaLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '700',
  },
  metaVal: {
    fontSize: 13,
    color: '#cbd5e1',
    fontWeight: '700',
  },
  timeline: {
    paddingLeft: 8,
    marginTop: 8,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  dotContainer: {
    alignItems: 'center',
    width: 16,
    marginRight: 16,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  activeDot: {
    backgroundColor: '#c2185b',
  },
  inactiveDot: {
    backgroundColor: '#334155',
  },
  line: {
    width: 2,
    height: 24,
    position: 'absolute',
    top: 10,
  },
  activeLine: {
    backgroundColor: '#c2185b',
  },
  inactiveLine: {
    backgroundColor: '#334155',
  },
  timelineLabel: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: '600',
  },
  activeTimelineLabel: {
    color: '#ffffff',
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  storeName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
  },
  distributorName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
  },
  storeMeta: {
    fontSize: 12,
    color: '#cbd5e1',
    marginTop: 4,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  itemMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  itemQty: {
    fontSize: 13,
    color: '#cbd5e1',
    fontWeight: '700',
    width: 30,
    textAlign: 'center',
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  totalAmountVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#10b981',
  },
  invoiceDesc: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
    marginBottom: 12,
  },
  invoiceBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  invoiceBtn: {
    flex: 1,
    backgroundColor: '#c2185b',
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  invoiceBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  ledgerDesc: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  ledgerDate: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  ledgerAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  ledgerBalance: {
    fontSize: 11,
    color: '#cbd5e1',
    marginTop: 2,
  },
  emptyOrders: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 10,
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#64748b',
    marginTop: 12,
    fontSize: 14,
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
