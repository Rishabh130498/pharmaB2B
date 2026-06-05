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
  Platform,
} from 'react-native';
import { apiService } from '../../api/client';
import { logger } from '../../utils/logger';

export default function OrderDetailScreen({ route, navigation }: any) {
  const { orderId } = route.params || {};
  
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = async () => {
    setLoading(true);
    setError(null);
    try {
      // In retailer detail it split/fetched, we will hit endpoint
      const response = await apiService.get(`/retailer/order/${orderId}`);
      if (response.data?.success) {
        setOrder(response.data.data);
      } else {
        setError(response.data?.error?.message || 'Failed to retrieve order details.');
      }
    } catch (err: any) {
      setError(err.message || 'Connection error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  const updateStatus = async (nextStatus: string) => {
    setUpdating(true);
    try {
      const response = await apiService.post(`/distributor/order/${order?.id}/status`, { status: nextStatus });
      if (response.data?.success) {
        setOrder(response.data.data || { ...order, status: nextStatus });
        Alert.alert('Status Updated 🎉', `Order status changed to ${nextStatus}.`);
      } else {
        Alert.alert('Error', response.data?.error?.message || 'Failed to update order status.');
      }
    } catch (err: any) {
      logger.error('Failed updating status', err);
      Alert.alert('Error', 'Failed to communicate with API server.');
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkAsPaid = () => {
    Alert.alert(
      'Verify Payment 💵',
      `Are you sure you want to mark this COD/Bank order of ₹${order?.totalAmount} as PAID?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm PAID',
          onPress: async () => {
            setUpdating(true);
            try {
              const response = await apiService.post('/distributor/payment', {
                orderId: order?.id,
                amount: order?.totalAmount,
                method: order?.paymentMethod === 'COD' ? 'CASH' : 'BANK_TRANSFER'
              });
              if (response.data?.success) {
                setOrder({ ...order, paymentStatus: 'PAID' });
                Alert.alert('Success', 'Payment collection recorded.');
              } else {
                Alert.alert('Error', 'Failed to record payment.');
              }
            } catch (err) {
              Alert.alert('Error', 'Payment verification failed.');
            } finally {
              setUpdating(false);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#f57c00" />
      </View>
    );
  }

  if (error || !order) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>{error || 'Order not found'}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={fetchOrder}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Stepper highlights
  const statuses = ['PLACED', 'ACCEPTED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const currentIndex = statuses.indexOf(order?.status || 'PLACED');

  const getNextStatus = () => {
    if (order?.status === 'PLACED') return 'ACCEPTED';
    if (order?.status === 'ACCEPTED') return 'PACKED';
    if (order?.status === 'PACKED') return 'OUT_FOR_DELIVERY';
    if (order?.status === 'OUT_FOR_DELIVERY') return 'DELIVERED';
    return null;
  };

  const nextStatus = getNextStatus();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBackBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
          <Text style={styles.headerBackBtnText}>← Orders</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Order Info Card */}
        <View style={styles.card}>
          <Text style={styles.orderIdText}>Order ID: #{order?.id ? order.id.slice(-6).toUpperCase() : 'UNKNOWN'}</Text>
          <Text style={styles.metaText}>Placed on: {order?.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}</Text>
          <View style={styles.divider} />
          
          <Text style={styles.sectionHeader}>Retailer Details</Text>
          <Text style={styles.retailerName}>{order?.retailerName || 'Retailer Shop'}</Text>
          <Text style={styles.retailerAddress}>101, Shastri Circle, Sector 6, Udaipur, Rajasthan - 313001</Text>
        </View>

        {/* Status Stepper */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Fulfillment Timeline</Text>
          
          <View style={styles.stepperContainer}>
            {statuses.map((step, idx) => {
              const isPassed = idx <= currentIndex;
              const isCurrent = idx === currentIndex;
              
              return (
                <View key={step} style={styles.stepRow}>
                  <View style={styles.dotContainer}>
                    <View style={[styles.dot, isPassed ? styles.activeDot : styles.inactiveDot]} />
                    {idx < statuses.length - 1 && (
                      <View style={[styles.line, idx < currentIndex ? styles.activeLine : styles.inactiveLine]} />
                    )}
                  </View>
                  <View style={styles.stepDetails}>
                    <Text style={[styles.stepLabel, isCurrent && styles.currentStepText]}>
                      {step.replace(/_/g, ' ')}
                    </Text>
                    {isCurrent && (
                      <Text style={styles.currentStepBadge}>CURRENT STAGE</Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Invoice Generator Status */}
        {order?.status === 'DELIVERED' && (
          <View style={styles.invoiceBox}>
            <Text style={styles.invoiceText}>📄 Invoice compiled and uploaded to cloud S3 bucket</Text>
            <Text style={styles.invoiceUrlText}>Invoice Link: capsulit-invoices.s3.amazonaws.com/inv_{order?.id || 'unknown'}.pdf</Text>
          </View>
        )}

        {/* Items List */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Order Items</Text>
          {(order?.items || []).map((item: any) => (
            <View key={item?.id || Math.random().toString()} style={styles.itemRow}>
              <View style={{ flex: 2 }}>
                <Text style={styles.itemName}>{item?.name || 'Item'}</Text>
                <Text style={styles.itemPrice}>₹{item?.unitPrice ?? 0} per unit</Text>
              </View>
              <Text style={styles.itemQty}>x{item?.quantity || 0}</Text>
              <Text style={styles.itemTotal}>₹{item?.total || ((item?.quantity || 0) * (item?.unitPrice || 0))}</Text>
            </View>
          ))}
          <View style={styles.divider} />
          
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Value</Text>
            <Text style={styles.totalVal}>₹{order?.totalAmount ?? 0}</Text>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Payment Method</Text>
            <Text style={styles.paymentMethodVal}>{order?.paymentMethod || 'COD'}</Text>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Payment Status</Text>
            <Text style={[styles.paymentStatusVal, order?.paymentStatus === 'PAID' ? styles.paidText : styles.unpaidText]}>
              {order?.paymentStatus || 'PENDING'}
            </Text>
          </View>
        </View>

        {/* Action Controls */}
        <View style={styles.actions}>
          {nextStatus && (
            <TouchableOpacity 
              style={styles.actionBtn}
              onPress={() => updateStatus(nextStatus)}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.actionBtnText}>Transition to: {nextStatus.replace(/_/g, ' ')}</Text>
              )}
            </TouchableOpacity>
          )}

          {order?.paymentStatus !== 'PAID' && (order?.paymentMethod === 'COD' || order?.paymentMethod === 'BANK_TRANSFER') && (
            <TouchableOpacity 
              style={styles.payBtn}
              onPress={handleMarkAsPaid}
              disabled={updating}
            >
              <Text style={styles.payBtnText}>Mark as PAID (Verify Cash/Bank)</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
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
    borderBottomColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    zIndex: 10,
    elevation: 5,
  },
  headerBackBtn: {
    marginRight: 16,
  },
  headerBackBtnText: {
    color: '#f57c00',
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  scroll: {
    padding: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  orderIdText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
  },
  metaText: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '800',
    color: '#f57c00',
    textTransform: 'uppercase',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  retailerName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  retailerAddress: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
    lineHeight: 18,
  },
  stepperContainer: {
    paddingLeft: 8,
    marginTop: 12,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  dotContainer: {
    alignItems: 'center',
    width: 20,
    marginRight: 16,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  activeDot: {
    backgroundColor: '#f57c00',
  },
  inactiveDot: {
    backgroundColor: '#cbd5e1',
  },
  line: {
    width: 2,
    height: 36,
    position: 'absolute',
    top: 14,
  },
  activeLine: {
    backgroundColor: '#f57c00',
  },
  inactiveLine: {
    backgroundColor: '#cbd5e1',
  },
  stepDetails: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  currentStepText: {
    color: '#1e293b',
    fontWeight: '800',
  },
  currentStepBadge: {
    fontSize: 9,
    backgroundColor: '#fff3e0',
    color: '#e65100',
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  itemPrice: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  itemQty: {
    fontSize: 13,
    color: '#64748b',
    marginRight: 16,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  totalVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#388e3c',
  },
  paymentMethodVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  paymentStatusVal: {
    fontSize: 13,
    fontWeight: '800',
  },
  paidText: {
    color: '#388e3c',
  },
  unpaidText: {
    color: '#d32f2f',
  },
  invoiceBox: {
    backgroundColor: '#fff3e0',
    borderWidth: 1,
    borderColor: '#ffe0b2',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  invoiceText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#e65100',
  },
  invoiceUrlText: {
    fontSize: 11,
    color: '#f57c00',
    marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  actions: {
    marginBottom: 32,
  },
  actionBtn: {
    backgroundColor: '#f57c00',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  payBtn: {
    backgroundColor: '#388e3c',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  payBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  backBtn: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  retryBtn: {
    backgroundColor: '#d32f2f',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
