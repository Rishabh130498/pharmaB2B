import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from '../../utils/translations';
import { apiService } from '../../api/client';

export default function ProductDetailScreen({ route, navigation }: any) {
  const { language } = useAuthStore();
  const t = useTranslation(language);

  const { product } = route.params || {};
  const { addToCart } = useCartStore();

  const [quantity, setQuantity] = useState(1);
  const [substitutesModal, setSubstitutesModal] = useState(false);
  const [substitutes, setSubstitutes] = useState<any[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{t('errorNoProduct')}</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>{t('back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const mrpNum = Number(product?.mrp) || 0;
  const priceNum = Number(product?.distributorPrice) || 0;
  const savings = Math.max(0, mrpNum - priceNum).toFixed(2);

  const handleAddToCart = () => {
    // Add product to cart with custom quantity
    for (let i = 0; i < quantity; i++) {
      addToCart(product);
    }
    Alert.alert(t('addedToCart'), `${product.name} (x${quantity})`);
    navigation.goBack();
  };

  const handleIncrement = () => {
    if (quantity < 1000) setQuantity((q) => q + 1);
  };

  const handleDecrement = () => {
    if (quantity > 1) setQuantity((q) => q - 1);
  };

  const handleViewSubstitutes = async () => {
    setSubstitutesModal(true);
    setLoadingSubs(true);
    try {
      const response = await apiService.get('/retailer/catalog');
      if (response.data?.success) {
        // filter other products sharing the same salt composition or manufacturer
        const filtered = (response.data?.data || []).filter(
          (p: any) =>
            p?.id !== product?.id &&
            ((p?.salt && product?.salt && p.salt.toLowerCase() === product.salt.toLowerCase()) ||
              p?.company === product?.company)
        );
        setSubstitutes(filtered);
      }
    } catch (err) {
      console.warn('Failed to load substitutes');
    } finally {
      setLoadingSubs(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
          <Text style={styles.backBtnText}>← {t('back')}</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{product?.name || 'Medicine Info'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          {/* Badge Row */}
          <View style={styles.badgeRow}>
            {product?.schedule && (
              <Text style={styles.scheduleBadge}>{product.schedule}</Text>
            )}
            <Text
              style={[
                styles.stockBadge,
                product?.stockStatus ? styles.inStock : styles.outStock,
              ]}
            >
              {product?.stockStatus ? t('inStock') : t('outOfStock')}
            </Text>
          </View>

          {/* Product Names */}
          <Text style={styles.name}>{product?.name || 'Product Detail'}</Text>
          <Text style={styles.saltTitle}>{t('scheduleBadge')}</Text>
          <Text style={styles.saltContent}>{product?.salt || 'No Salt Composition listed.'}</Text>

          <View style={styles.divider} />

          {/* Details Grid */}
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>{t('manufacturer')}</Text>
              <Text style={styles.metaValue}>{product?.company || 'Unknown'}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>{t('packSize')}</Text>
              <Text style={styles.metaValue}>{product?.packSize || '10s'}</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>{t('hsnCode')}</Text>
              <Text style={styles.metaValue}>{product?.hsnCode || '3004 9099'}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>{t('mrpPrice')}</Text>
              <Text style={[styles.metaValue, styles.mrpText]}>₹{product?.mrp ?? 0}</Text>
            </View>
          </View>

          {/* Savings Callout */}
          {Number(savings) > 0 && (
            <View style={styles.savingsCallout}>
              <Text style={styles.savingsText}>
                💰 {language === 'hi' ? 'आपकी कुल बचत:' : 'Your Savings:'} ₹{savings} ({Math.round((Number(savings)/mrpNum)*100)}% Off)
              </Text>
            </View>
          )}

          {/* Price Callout */}
          <View style={styles.priceCallout}>
            <Text style={styles.priceLabel}>{t('distributorPrice')}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceSymbol}>₹</Text>
              <Text style={styles.priceAmount}>{product?.distributorPrice ?? 0}</Text>
              <Text style={styles.taxLabel}>+ GST</Text>
            </View>
          </View>
        </View>

        {/* Action Blocks */}
        {product?.stockStatus ? (
          <View style={styles.actionContainer}>
            {/* Quantity Selector */}
            <View style={styles.qtyRow}>
              <Text style={styles.qtyLabel}>{t('quantity')}:</Text>
              <View style={styles.qtySelector}>
                <TouchableOpacity style={styles.qtyBtn} onPress={handleDecrement}>
                  <Text style={styles.qtyBtnText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.qtyValue}>{quantity}</Text>
                <TouchableOpacity style={styles.qtyBtn} onPress={handleIncrement}>
                  <Text style={styles.qtyBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={styles.orderBtn} onPress={handleAddToCart}>
              <Text style={styles.orderBtnText}>{t('addToCart')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.actionContainer}>
            <TouchableOpacity style={styles.substituteBtn} onPress={handleViewSubstitutes}>
              <Text style={styles.substituteBtnText}>{t('substitutes')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Substitutes Modal */}
      <Modal
        visible={substitutesModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSubstitutesModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('substitutes')}</Text>
              <TouchableOpacity onPress={() => setSubstitutesModal(false)} style={styles.modalClose}>
                <Text style={styles.modalCloseText}>✖</Text>
              </TouchableOpacity>
            </View>

            {loadingSubs ? (
              <ActivityIndicator size="large" color="#1976d2" style={{ marginVertical: 32 }} />
            ) : substitutes.length === 0 ? (
              <View style={styles.modalEmpty}>
                <Text style={styles.modalEmptyText}>
                  {language === 'hi' ? 'कोई वैकल्पिक दवा नहीं मिली।' : 'No substitute medicines found.'}
                </Text>
              </View>
            ) : (
              <FlatList
                data={substitutes}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ paddingVertical: 12 }}
                renderItem={({ item }) => (
                  <View style={styles.subItemCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.subItemName}>{item?.name || 'Substitute'}</Text>
                      <Text style={styles.subItemDetails}>
                        {item?.company || 'Manufacturer'} • {item?.packSize || '10s'}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.subItemPrice}>₹{item?.distributorPrice ?? 0}</Text>
                      <TouchableOpacity
                        style={[styles.subAddBtn, !item?.stockStatus && styles.disabledAddBtn]}
                        disabled={!item?.stockStatus}
                        onPress={() => {
                          addToCart(item);
                          setSubstitutesModal(false);
                          Alert.alert(t('addedToCart'), item?.name || 'Product');
                          navigation.goBack();
                        }}
                      >
                        <Text style={styles.subAddBtnText}>+ {t('addToCart')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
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
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  scheduleBadge: {
    backgroundColor: '#ffebee',
    color: '#d32f2f',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
    marginRight: 8,
  },
  stockBadge: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  inStock: {
    backgroundColor: '#e8f5e9',
    color: '#388e3c',
  },
  outStock: {
    backgroundColor: '#ffebee',
    color: '#d32f2f',
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
  },
  saltTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  saltContent: {
    fontSize: 14,
    color: '#475569',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 18,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
  },
  metaValue: {
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '600',
    marginTop: 4,
  },
  mrpText: {
    textDecorationLine: 'line-through',
    color: '#94a3b8',
  },
  savingsCallout: {
    backgroundColor: '#e8f5e9',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#c8e6c9',
  },
  savingsText: {
    color: '#388e3c',
    fontSize: 13,
    fontWeight: '700',
  },
  priceCallout: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  priceLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 6,
  },
  priceSymbol: {
    fontSize: 18,
    fontWeight: '800',
    color: '#388e3c',
    marginRight: 2,
  },
  priceAmount: {
    fontSize: 30,
    fontWeight: '900',
    color: '#388e3c',
  },
  taxLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginLeft: 6,
    fontWeight: '600',
  },
  actionContainer: {
    marginTop: 20,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  qtyLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  qtySelector: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#475569',
  },
  qtyValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    marginHorizontal: 18,
  },
  orderBtn: {
    backgroundColor: '#1976d2',
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1976d2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  orderBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  substituteBtn: {
    backgroundColor: '#d32f2f',
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  substituteBtnText: {
    color: '#ffffff',
    fontSize: 16,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '75%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
  },
  modalClose: {
    padding: 4,
  },
  modalCloseText: {
    fontSize: 18,
    color: '#94a3b8',
  },
  modalEmpty: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  modalEmptyText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  subItemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  subItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  subItemDetails: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  subItemPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#388e3c',
  },
  subAddBtn: {
    backgroundColor: '#1976d2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginTop: 6,
  },
  subAddBtnText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  disabledAddBtn: {
    backgroundColor: '#cbd5e1',
  },
});
