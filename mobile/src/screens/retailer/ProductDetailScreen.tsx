import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Alert } from 'react-native';
import { useCartStore } from '../../store/cartStore';

export default function ProductDetailScreen({ route, navigation }: any) {
  const { product } = route.params || {};
  const { addToCart } = useCartStore();

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>No product information found.</Text>
      </View>
    );
  }

  const handleAddToCart = () => {
    addToCart(product);
    Alert.alert('Success', `${product.name} added to cart!`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Catalog</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Product Specifications</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <Text style={styles.scheduleBadge}>{product.schedule || 'OTC'}</Text>
          <Text style={styles.stockBadge}>{product.stockStatus ? 'In Stock' : 'Out of Stock'}</Text>
        </View>

        <Text style={styles.name}>{product.name}</Text>
        <Text style={styles.saltTitle}>Active Salt Composition</Text>
        <Text style={styles.saltContent}>{product.salt || 'No active composition listed.'}</Text>

        <View style={styles.divider} />

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>MANUFACTURER</Text>
            <Text style={styles.metaValue}>{product.company || 'Unknown Brand'}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>PACK SIZE</Text>
            <Text style={styles.metaValue}>{product.packSize}</Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>HSN CODE</Text>
            <Text style={styles.metaValue}>{product.hsnCode || '3004 9099'}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>MRP PRICE</Text>
            <Text style={[styles.metaValue, styles.lineThrough]}>₹{product.mrp}</Text>
          </View>
        </View>

        <View style={styles.priceSection}>
          <Text style={styles.priceLabel}>Distributor Price (UDHAAR/COD/ONLINE):</Text>
          <View style={styles.priceValueRow}>
            <Text style={styles.priceSymbol}>₹</Text>
            <Text style={styles.priceValueAmount}>{product.distributorPrice}</Text>
            <Text style={styles.taxLabel}>+ GST Applicable</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.orderBtn} onPress={handleAddToCart}>
        <Text style={styles.orderBtnText}>Add To Cart</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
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
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  scheduleBadge: {
    backgroundColor: '#7f1d1d',
    color: '#f87171',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
    marginRight: 8,
  },
  stockBadge: {
    backgroundColor: '#064e3b',
    color: '#34d399',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  name: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 16,
  },
  saltTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  saltContent: {
    fontSize: 14,
    color: '#cbd5e1',
    marginTop: 4,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 20,
  },
  metaGrid: {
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
    color: '#64748b',
    letterSpacing: 1,
  },
  metaValue: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '600',
    marginTop: 4,
  },
  lineThrough: {
    textDecorationLine: 'line-through',
    color: '#64748b',
  },
  priceSection: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  priceLabel: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  priceValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 6,
  },
  priceSymbol: {
    fontSize: 18,
    fontWeight: '800',
    color: '#10b981',
    marginRight: 2,
  },
  priceValueAmount: {
    fontSize: 32,
    fontWeight: '900',
    color: '#10b981',
  },
  taxLabel: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 8,
    fontWeight: '600',
  },
  orderBtn: {
    backgroundColor: '#0ea5e9',
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    marginBottom: 10,
  },
  orderBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: '#f87171',
    fontSize: 14,
  },
});
