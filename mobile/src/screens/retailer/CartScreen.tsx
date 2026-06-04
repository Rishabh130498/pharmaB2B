import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from '../../utils/translations';

export default function CartScreen({ navigation }: any) {
  const { language } = useAuthStore();
  const t = useTranslation(language);

  const { items, removeFromCart, clearCart, updateQuantity } = useCartStore();

  const handleRemove = (item: any) => {
    if (item?.id) {
      updateQuantity(item.id, (item.quantity || 1) - 1);
    }
  };

  const handleAdd = (item: any) => {
    if (item?.id) {
      updateQuantity(item.id, (item.quantity || 0) + 1);
    }
  };

  const handleFullDelete = (productId: string) => {
    if (productId) {
      removeFromCart(productId);
    }
  };

  const subtotal = (items || []).reduce((sum, item) => sum + Number(item?.distributorPrice || 0) * (item?.quantity || 0), 0);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('cart')}</Text>
        {(items || []).length > 0 && (
          <TouchableOpacity onPress={clearCart}>
            <Text style={styles.clearText}>
              {language === 'hi' ? 'कार्ट खाली करें' : 'Clear All'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {(items || []).length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyText}>{t('emptyCart')}</Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.browseBtnText}>{t('browseProducts')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            data={items || []}
            keyExtractor={(item) => item?.id || Math.random().toString()}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => {
              const itemTotal = (Number(item?.distributorPrice || 0) * (item?.quantity || 0)).toFixed(2);
              return (
                <View style={styles.card}>
                  <View style={styles.cardInfo}>
                    <Text style={styles.name}>{item?.name || 'Product'}</Text>
                    <Text style={styles.details}>
                      {item?.company || 'Unknown'} • {item?.packSize || '10 Unit'}
                    </Text>
                    <Text style={styles.price}>₹{item?.distributorPrice ?? 0} / Unit</Text>
                  </View>

                  <View style={styles.cardActions}>
                    <View style={styles.qtyRow}>
                      <TouchableOpacity style={styles.qtyBtn} onPress={() => handleRemove(item)}>
                        <Text style={styles.qtyBtnText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyVal}>{item?.quantity || 0}</Text>
                      <TouchableOpacity style={styles.qtyBtn} onPress={() => handleAdd(item)}>
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.itemTotal}>₹{itemTotal}</Text>
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => handleFullDelete(item?.id)}>
                      <Text style={styles.deleteText}>
                        {language === 'hi' ? 'हटाएं' : 'Remove'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            }}
          />

          {/* Footer Billing Details */}
          <View style={styles.footer}>
            <View style={styles.billingRow}>
              <Text style={styles.billingLabel}>{t('total')}</Text>
              <Text style={styles.billingValue}>₹{subtotal.toFixed(2)}</Text>
            </View>
            <TouchableOpacity
              style={styles.proceedBtn}
              onPress={() => navigation.navigate('Checkout')}
            >
              <Text style={styles.proceedBtnText}>{t('proceedToCheckout')}</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
  },
  clearText: {
    color: '#d32f2f',
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    padding: 20,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardInfo: {
    flex: 1,
    marginRight: 10,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  details: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  price: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 8,
    fontWeight: '600',
  },
  cardActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  qtyBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  qtyBtnText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#475569',
  },
  qtyVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e293b',
    marginHorizontal: 12,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#388e3c',
    marginTop: 6,
  },
  deleteBtn: {
    marginTop: 6,
  },
  deleteText: {
    color: '#d32f2f',
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 4,
  },
  billingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  billingLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },
  billingValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1e293b',
  },
  proceedBtn: {
    backgroundColor: '#1976d2',
    height: 50,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1976d2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  proceedBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '600',
    marginBottom: 24,
  },
  browseBtn: {
    backgroundColor: '#1976d2',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  browseBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
