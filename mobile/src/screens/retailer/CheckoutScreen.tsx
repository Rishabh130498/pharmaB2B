import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useCartStore } from '../../store/cartStore';
import { apiService } from '../../api/client';

export default function CheckoutScreen({ navigation }: any) {
  const { items, getCartTotal, clearCart } = useCartStore();
  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'CREDIT' | 'COD' | 'ONLINE'>('CREDIT');
  
  // Credit limit statistics
  const [creditLimit, setCreditLimit] = useState(30000);
  const [outstanding, setOutstanding] = useState(0);
  const [fetchingCredit, setFetchingCredit] = useState(true);

  const cartTotal = getCartTotal();
  const availableCredit = creditLimit - outstanding;

  useEffect(() => {
    const fetchCredit = async () => {
      try {
        const response = await apiService.get('/retailer/ledger');
        if (response.data?.success && response.data?.data) {
          setCreditLimit(Number(response.data.data.creditLimit));
          setOutstanding(Number(response.data.data.outstanding));
        }
      } catch (err) {
        console.warn('Failed to load credit params, fallback to defaults');
      } finally {
        setFetchingCredit(false);
      }
    };
    fetchCredit();
  }, []);

  const handlePlaceOrder = async () => {
    // Credit checks
    if (selectedMethod === 'CREDIT' && cartTotal > availableCredit) {
      Alert.alert(
        'Credit Limit Exceeded 🚫',
        `Your available credit is ₹${availableCredit}. This order is ₹${cartTotal}. Please clear outstanding dues or select COD/Online payments.`
      );
      return;
    }

    setLoading(true);
    try {
      // Map payment methods
      let paymentMethod = 'CREDIT';
      if (selectedMethod === 'COD') paymentMethod = 'COD';
      if (selectedMethod === 'ONLINE') paymentMethod = 'UPI'; // Default online method in mock

      const orderBody = {
        items: items.map((x) => ({ productId: x.id, quantity: x.quantity })),
        paymentMethod,
      };

      const response = await apiService.post('/retailer/order', orderBody);
      if (response.data?.success) {
        const orderId = response.data.orderId;
        const rpOrderId = response.data.razorpayOrderId;

        clearCart();

        if (rpOrderId) {
          Alert.alert(
            'Online Checkout (Simulated) 💳',
            `Razorpay Order Created: ${rpOrderId}\nPayment capture simulated successfully.`,
            [
              {
                text: 'OK',
                onPress: () => {
                  // Simulate Razorpay Webhook callback
                  apiService.post('/webhooks/razorpay', {
                    event: 'payment.captured',
                    payload: {
                      payment: {
                        entity: {
                          id: 'pay_mock_' + Date.now().toString().slice(-6),
                          order_id: rpOrderId,
                          amount: cartTotal * 100, // paise
                        },
                      },
                    },
                  }, { headers: { 'x-razorpay-signature': 'mock_signature' } });
                  navigation.reset({ index: 0, routes: [{ name: 'OrdersTab' }] });
                },
              },
            ]
          );
        } else {
          Alert.alert(
            'Order Placed! 🎉',
            `Order #${orderId.slice(-6).toUpperCase()} was successfully placed.`,
            [
              {
                text: 'View Orders',
                onPress: () => navigation.reset({ index: 0, routes: [{ name: 'OrdersTab' }] }),
              },
            ]
          );
        }
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Order failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Cart</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Order Summary</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Order total */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Bill Amount:</Text>
          <Text style={styles.summaryValue}>₹{cartTotal}</Text>
          <Text style={styles.itemCount}>For {items.length} items in list</Text>
        </View>

        {/* Credit Limit Statistics */}
        <View style={styles.creditCard}>
          <Text style={styles.cardHeader}>My Credit Account (Udhaar)</Text>
          {fetchingCredit ? (
            <ActivityIndicator color="#0ea5e9" size="small" />
          ) : (
            <View>
              <View style={styles.creditRow}>
                <Text style={styles.creditLabel}>Total Credit Limit:</Text>
                <Text style={styles.creditVal}>₹{creditLimit}</Text>
              </View>
              <View style={styles.creditRow}>
                <Text style={styles.creditLabel}>Outstanding Balance:</Text>
                <Text style={[styles.creditVal, { color: '#f87171' }]}>₹{outstanding}</Text>
              </View>
              <View style={styles.creditRow}>
                <Text style={styles.creditLabel}>Available Credit:</Text>
                <Text style={[styles.creditVal, { color: '#10b981' }]}>₹{availableCredit}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Payment options selection */}
        <Text style={styles.sectionTitle}>Select Payment Method</Text>
        
        {/* Credit Udhaar */}
        <TouchableOpacity
          style={[styles.methodCard, selectedMethod === 'CREDIT' && styles.activeMethod]}
          onPress={() => setSelectedMethod('CREDIT')}
        >
          <View style={styles.methodIconBox}>
            <Text style={styles.methodIcon}>⚖️</Text>
          </View>
          <View style={styles.methodMeta}>
            <Text style={styles.methodName}>Credit Limit (15 Days Terms)</Text>
            <Text style={styles.methodDesc}>Add bill amount to outstanding credit.</Text>
          </View>
          <View style={styles.radio}>
            <View style={[styles.radioDot, selectedMethod === 'CREDIT' && styles.radioActive]} />
          </View>
        </TouchableOpacity>

        {/* Cash On Delivery */}
        <TouchableOpacity
          style={[styles.methodCard, selectedMethod === 'COD' && styles.activeMethod]}
          onPress={() => setSelectedMethod('COD')}
        >
          <View style={styles.methodIconBox}>
            <Text style={styles.methodIcon}>📦</Text>
          </View>
          <View style={styles.methodMeta}>
            <Text style={styles.methodName}>Cash on Delivery (COD)</Text>
            <Text style={styles.methodDesc}>Pay cash/UPI at medicine delivery time.</Text>
          </View>
          <View style={styles.radio}>
            <View style={[styles.radioDot, selectedMethod === 'COD' && styles.radioActive]} />
          </View>
        </TouchableOpacity>

        {/* Razorpay Online */}
        <TouchableOpacity
          style={[styles.methodCard, selectedMethod === 'ONLINE' && styles.activeMethod]}
          onPress={() => setSelectedMethod('ONLINE')}
        >
          <View style={styles.methodIconBox}>
            <Text style={styles.methodIcon}>💳</Text>
          </View>
          <View style={styles.methodMeta}>
            <Text style={styles.methodName}>Pay Online (Razorpay)</Text>
            <Text style={styles.methodDesc}>Instant payments via Card, UPI, Netbanking.</Text>
          </View>
          <View style={styles.radio}>
            <View style={[styles.radioDot, selectedMethod === 'ONLINE' && styles.radioActive]} />
          </View>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.checkoutBox}>
        <TouchableOpacity
          style={styles.placeOrderBtn}
          onPress={handlePlaceOrder}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.placeOrderBtnText}>Place B2B Order</Text>
          )}
        </TouchableOpacity>
      </View>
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
  summaryCard: {
    backgroundColor: '#0ea5e9',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#e0f2fe',
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ffffff',
    marginVertical: 4,
  },
  itemCount: {
    fontSize: 12,
    color: '#bae6fd',
    fontWeight: '500',
  },
  creditCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 24,
  },
  cardHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 12,
  },
  creditRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  creditLabel: {
    fontSize: 13,
    color: '#94a3b8',
  },
  creditVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#e2e8f0',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  activeMethod: {
    borderColor: '#0ea5e9',
    backgroundColor: '#0f172a',
  },
  methodIconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  methodIcon: {
    fontSize: 20,
  },
  methodMeta: {
    flex: 1,
  },
  methodName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  methodDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#64748b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'transparent',
  },
  radioActive: {
    backgroundColor: '#0ea5e9',
  },
  checkoutBox: {
    backgroundColor: '#1e293b',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  placeOrderBtn: {
    backgroundColor: '#10b981',
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeOrderBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
});
