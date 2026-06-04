import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { apiService } from '../../api/client';
import { useCartStore } from '../../store/cartStore';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from '../../utils/translations';

const CATEGORIES = [
  { id: '1', name_en: 'Tablets', name_hi: 'टैबलेट', icon: '💊' },
  { id: '2', name_en: 'Syrups', name_hi: 'सिरप', icon: '🧪' },
  { id: '3', name_en: 'Injections', name_hi: 'इंजेक्शन', icon: '💉' },
  { id: '4', name_en: 'OTC Care', name_hi: 'ओटीसी दवाएं', icon: '🩹' },
  { id: '5', name_en: 'Vitamins', name_hi: 'विटामिन', icon: '🍎' },
];

export default function HomeScreen({ navigation }: any) {
  const { language } = useAuthStore();
  const t = useTranslation(language);

  const [products, setProducts] = useState<any[]>([]);
  const [recentProducts, setRecentProducts] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { addToCart, items } = useCartStore();

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiService.get('/retailer/catalog');
      if (response.data?.success) {
        const data = response.data.data || [];
        setProducts(data);
        // Simulate "Order Again" (last 5 products)
        setRecentProducts(data.slice(0, 5));
      } else {
        setError(response.data?.error?.message || 'Failed to fetch catalog.');
      }
    } catch (err: any) {
      setError(err.message || 'Network connection failed.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const response = await apiService.get('/retailer/catalog');
      if (response.data?.success) {
        setProducts(response.data.data || []);
      }
    } catch (err) {
      console.warn('Refresh failed');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddToCart = (product: any) => {
    addToCart(product);
  };

  const filtered = (products || []).filter((p) => {
    const matchesSearch =
      (p?.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (p?.salt && p.salt.toLowerCase().includes(search.toLowerCase())) ||
      (p?.company && p.company.toLowerCase().includes(search.toLowerCase()));

    const matchesCategory = selectedCategory
      ? p?.schedule?.toLowerCase() === selectedCategory.toLowerCase() ||
        (selectedCategory === 'OTC Care' && p?.schedule === 'OTC')
      : true;

    return matchesSearch && matchesCategory;
  });

  const cartCount = (items || []).reduce((sum, item) => sum + (item?.quantity || 0), 0);

  // Render Skeleton rows
  const renderSkeletons = () => {
    return (
      <View style={styles.skeletonContainer}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={styles.skeletonCard}>
            <View style={styles.skeletonLineLarge} />
            <View style={styles.skeletonLineMedium} />
            <View style={styles.skeletonLineSmall} />
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>{t('retailerTerminal')}</Text>
          <Text style={styles.subWelcome}>{t('browseCatalog')}</Text>
        </View>
        <TouchableOpacity
          style={styles.cartBadge}
          onPress={() => navigation.navigate('Cart')}
        >
          <Text style={styles.cartEmoji}>🛒</Text>
          {cartCount > 0 && (
            <View style={styles.badgeNumberContainer}>
              <Text style={styles.badgeNumber}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
        {search !== '' && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearIcon}>✖</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1976d2']} />
        }
      >
        {/* Error State */}
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorTitle}>{t('errorTitle')}</Text>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
              <Text style={styles.retryBtnText}>{t('retry')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Loading Skeletons */}
        {loading && !refreshing && renderSkeletons()}

        {!loading && !error && (
          <View style={{ flex: 1 }}>
            {/* Category Grid Section */}
            <Text style={styles.sectionTitle}>{t('categories')}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesContainer}
            >
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryCard,
                    selectedCategory === cat.name_en && styles.selectedCategoryCard,
                  ]}
                  onPress={() =>
                    setSelectedCategory(selectedCategory === cat.name_en ? null : cat.name_en)
                  }
                >
                  <Text style={styles.categoryIcon}>{cat.icon}</Text>
                  <Text style={styles.categoryName}>
                    {language === 'hi' ? cat.name_hi : cat.name_en}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* "Order Again" Section */}
            {recentProducts.length > 0 && !search && (
              <View>
                <Text style={styles.sectionTitle}>{t('orderAgain')}</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.recentContainer}
                >
                  {recentProducts.map((p) => (
                    <TouchableOpacity
                      key={p?.id || Math.random().toString()}
                      style={styles.recentCard}
                      onPress={() => navigation.navigate('ProductDetail', { product: p })}
                    >
                      <Text style={styles.recentName} numberOfLines={1}>
                        {p?.name || 'Product'}
                      </Text>
                      <Text style={styles.recentCompany} numberOfLines={1}>
                        {p?.company || 'Manufacturer'}
                      </Text>
                      <Text style={styles.recentPrice}>₹{p?.distributorPrice ?? 0}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Product Catalog List */}
            <Text style={styles.sectionTitle}>{t('browseProducts')}</Text>
            {filtered.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>{t('noProducts')}</Text>
              </View>
            ) : (
              <View style={styles.productsList}>
                {filtered.map((item) => (
                  <TouchableOpacity
                    key={item?.id || Math.random().toString()}
                    style={styles.productCard}
                    onPress={() => navigation.navigate('ProductDetail', { product: item })}
                  >
                    <View style={styles.cardDetails}>
                      <Text style={styles.prodName}>{item?.name || 'Product'}</Text>
                      <Text style={styles.prodSalt} numberOfLines={1}>
                        {item?.salt || 'No Salt Composition'}
                      </Text>
                      <Text style={styles.prodCompany}>
                        {item?.company || 'Manufacturer'} • {item?.packSize || '10s'}
                      </Text>
                      <View style={styles.badgeRow}>
                        {item?.schedule && (
                          <Text style={styles.scheduleBadge}>{item.schedule}</Text>
                        )}
                        <Text
                          style={[
                            styles.stockBadge,
                            item?.stockStatus ? styles.inStock : styles.outStock,
                          ]}
                        >
                          {item?.stockStatus ? t('inStock') : t('outOfStock')}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.cardPricing}>
                      <Text style={styles.mrp}>MRP ₹{item?.mrp ?? 0}</Text>
                      <Text style={styles.price}>₹{item?.distributorPrice ?? 0}</Text>
                      <TouchableOpacity
                        style={[
                          styles.addBtn,
                          !item?.stockStatus && styles.disabledAddBtn,
                        ]}
                        onPress={() => handleAddToCart(item)}
                        disabled={!item?.stockStatus}
                      >
                        <Text style={styles.addBtnText}>+ {t('addToCart')}</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  welcome: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1e293b',
  },
  subWelcome: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  cartBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cartEmoji: {
    fontSize: 20,
  },
  badgeNumberContainer: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#1976d2',
    borderRadius: 9,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeNumber: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginHorizontal: 20,
    marginVertical: 12,
    paddingHorizontal: 12,
    height: 48,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#1e293b',
    fontSize: 14,
    padding: 0,
  },
  clearIcon: {
    fontSize: 14,
    color: '#94a3b8',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
    marginHorizontal: 20,
    marginTop: 18,
    marginBottom: 8,
  },
  categoriesContainer: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  categoryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  selectedCategoryCard: {
    borderColor: '#1976d2',
    backgroundColor: '#eff6ff',
  },
  categoryIcon: {
    fontSize: 22,
    marginBottom: 4,
  },
  categoryName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  recentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  recentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 4,
    width: 140,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  recentName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  recentCompany: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
  },
  recentPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1976d2',
    marginTop: 8,
  },
  productsList: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  productCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardDetails: {
    flex: 1,
    marginRight: 12,
  },
  prodName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  prodSalt: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  prodCompany: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: 8,
    alignItems: 'center',
  },
  scheduleBadge: {
    backgroundColor: '#fee2e2',
    color: '#d32f2f',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    marginRight: 6,
  },
  stockBadge: {
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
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
  cardPricing: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  mrp: {
    fontSize: 11,
    color: '#94a3b8',
    textDecorationLine: 'line-through',
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#388e3c',
    marginTop: 2,
  },
  addBtn: {
    backgroundColor: '#1976d2',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 8,
  },
  disabledAddBtn: {
    backgroundColor: '#cbd5e1',
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    margin: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  errorIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#d32f2f',
    marginBottom: 4,
  },
  errorText: {
    fontSize: 13,
    color: '#7f1d1d',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: '#d32f2f',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  skeletonContainer: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  skeletonCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    height: 100,
    justifyContent: 'space-between',
  },
  skeletonLineLarge: {
    height: 16,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    width: '70%',
  },
  skeletonLineMedium: {
    height: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    width: '50%',
  },
  skeletonLineSmall: {
    height: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 4,
    width: '30%',
  },
});
