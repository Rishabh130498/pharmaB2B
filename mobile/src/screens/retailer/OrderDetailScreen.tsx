import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from '../../utils/translations';

const TIMELINE_STEPS = ['PLACED', 'ACCEPTED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export default function OrderDetailScreen({ route, navigation }: any) {
  const { language } = useAuthStore();
  const t = useTranslation(language);

  const { order } = route.params || {};
  const { addToCart } = useCartStore();

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>No order details found.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>{t('back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleReorder = () => {
    if (order?.items && Array.isArray(order.items)) {
      order.items.forEach((item: any) => {
        // Mock product mapping for cart format
        const productData = item?.product || {
          id: item?.productId,
          name: item?.name || 'Sample Medicine',
          distributorPrice: item?.unitPrice ?? 0,
          company: 'Capsulit Wholesaler',
          packSize: '10 Tablets',
          stockStatus: true,
          mrp: item?.mrp || (item?.unitPrice || 0) * 1.2,
        };
        const qty = item?.quantity || 1;
        for (let i = 0; i < qty; i++) {
          addToCart(productData);
        }
      });
      Alert.alert(
        language === 'hi' ? 'कार्ट में जोड़ा गया' : 'Added to Cart',
        language === 'hi'
          ? 'सभी दवाइयां फिर से ऑर्डर करने के लिए कार्ट में जोड़ दी गई हैं।'
          : 'All order items have been appended to your cart.',
        [
          {
            text: 'View Cart',
            onPress: () => navigation.navigate('Cart'),
          },
          { text: 'OK', style: 'cancel' },
        ]
      );
    }
  };

  const handleDownloadInvoice = () => {
    Alert.alert(
      language === 'hi' ? 'इनवॉइस डाउनलोड' : 'Download Invoice',
      language === 'hi'
        ? 'जीएसटी इनवॉइस पीडीएफ आपके डिवाइस पर डाउनलोड की जा रही है...'
        : 'Downloading your official GST invoice PDF document...'
    );
  };

  // Render vertical timeline tracker
  const renderTimeline = () => {
    const currentIdx = TIMELINE_STEPS.indexOf(order?.status || 'PLACED');
    return (
      <View style={styles.timelineContainer}>
        {TIMELINE_STEPS.map((step, idx) => {
          const isDone = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <View key={step} style={styles.timelineRow}>
              <View style={styles.timelineLeft}>
                <View
                  style={[
                    styles.timelineDot,
                    isDone && styles.dotDone,
                    isCurrent && styles.dotCurrent,
                  ]}
                />
                {idx < TIMELINE_STEPS.length - 1 && (
                  <View style={[styles.timelineLine, isDone && styles.lineDone]} />
                )}
              </View>
              <View style={styles.timelineRight}>
                <Text
                  style={[
                    styles.timelineStepText,
                    isDone && styles.textDone,
                    isCurrent && styles.textCurrent,
                  ]}
                >
                  {step}
                </Text>
                {isCurrent && (
                  <Text style={styles.timelineSubText}>
                    {language === 'hi' ? 'वर्तमान स्थिति' : 'Active Status'}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const subtotal = Number(order?.totalAmount || 0) / 1.18;
  const gst = Number(order?.totalAmount || 0) - subtotal;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
          <Text style={styles.backBtnText}>← {language === 'hi' ? 'ऑर्डर सूची' : 'Orders'}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{t('orderId')}: #{order?.id ? order.id.slice(0, 8) : 'UNKNOWN'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Order Details Metadata */}
        <View style={styles.card}>
          <Text style={styles.wholesalerLabel}>Wholesaler Wholesalers</Text>
          <Text style={styles.wholesalerTitle}>Capsulit Udaipur Wholesalers</Text>
          <Text style={styles.wholesalerMeta}>GSTIN: 08AAAAA1111A1Z1</Text>
          <Text style={styles.wholesalerMeta}>License: Udaipur-20B-112233</Text>
        </View>

        {/* Vertical Timeline Status */}
        <Text style={styles.sectionTitle}>{t('timeline')}</Text>
        <View style={styles.card}>{renderTimeline()}</View>

        {/* Ordered items listing */}
        <Text style={styles.sectionTitle}>{language === 'hi' ? 'आर्डर की दवाइयां' : 'Ordered Products'}</Text>
        <View style={styles.card}>
          {(order?.items || []).map((item: any) => (
              <View key={item?.id || Math.random().toString()} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item?.product?.name || 'Sample Medicine'}</Text>
                  <Text style={styles.itemMeta}>
                    {item?.product?.company || 'Manufacturer'} • {item?.product?.packSize || '10 Unit'}
                  </Text>
                  <Text style={styles.itemQty}>Qty: {item?.quantity || 0}</Text>
                </View>
                <Text style={styles.itemTotal}>
                  ₹{(Number(item?.unitPrice || 0) * (item?.quantity || 0)).toFixed(2)}
                </Text>
              </View>
            ))}

          <View style={styles.divider} />

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>{t('subtotal')}</Text>
            <Text style={styles.billValue}>₹{subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>{t('gst')}</Text>
            <Text style={styles.billValue}>₹{gst.toFixed(2)}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.billRow}>
            <Text style={styles.grandLabel}>{t('grandTotal')}</Text>
            <Text style={styles.grandValue}>₹{Number(order?.totalAmount || 0).toFixed(2)}</Text>
          </View>
        </View>

        {/* Action Button Triggers */}
        <View style={styles.actionsContainer}>
          {order?.status === 'DELIVERED' && (
            <TouchableOpacity style={styles.invoiceBtn} onPress={handleDownloadInvoice}>
              <Text style={styles.invoiceBtnText}>📄 {t('downloadInvoice')}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.reorderBtn} onPress={handleReorder}>
            <Text style={styles.reorderBtnText}>🔄 {t('reorder')}</Text>
          </TouchableOpacity>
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
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    zIndex: 10,
    elevation: 5,
  },
  backBtn: {
    marginRight: 16,
  },
  backBtnText: {
    color: '#1976d2',
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  scroll: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginTop: 18,
    marginBottom: 8,
  },
  card: {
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
  wholesalerLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  wholesalerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    marginTop: 2,
  },
  wholesalerMeta: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '600',
  },
  timelineContainer: {
    paddingVertical: 10,
  },
  timelineRow: {
    flexDirection: 'row',
    height: 60,
  },
  timelineLeft: {
    alignItems: 'center',
    marginRight: 16,
    width: 20,
  },
  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#cbd5e1',
    zIndex: 2,
  },
  dotDone: {
    backgroundColor: '#388e3c',
  },
  dotCurrent: {
    backgroundColor: '#1976d2',
    borderWidth: 3,
    borderColor: '#93c5fd',
  },
  timelineLine: {
    width: 2,
    height: 48,
    backgroundColor: '#cbd5e1',
    position: 'absolute',
    top: 14,
    zIndex: 1,
  },
  lineDone: {
    backgroundColor: '#388e3c',
  },
  timelineRight: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  timelineStepText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  textDone: {
    color: '#388e3c',
  },
  textCurrent: {
    color: '#1976d2',
    fontWeight: '800',
  },
  timelineSubText: {
    fontSize: 10,
    color: '#1976d2',
    marginTop: 2,
    fontWeight: '700',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  itemMeta: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  itemQty: {
    fontSize: 12,
    color: '#475569',
    marginTop: 4,
    fontWeight: '600',
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e293b',
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 12,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  billLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  billValue: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '600',
  },
  grandLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
  },
  grandValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#388e3c',
  },
  actionsContainer: {
    marginTop: 8,
    marginBottom: 40,
  },
  invoiceBtn: {
    backgroundColor: '#388e3c',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  invoiceBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  reorderBtn: {
    backgroundColor: '#1976d2',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 16,
  },
});
