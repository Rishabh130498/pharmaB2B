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
} from 'react-native';
import { apiService } from '../../api/client';
import { useCartStore } from '../../store/cartStore';

export default function HomeScreen({ navigation }: any) {
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { addToCart, items } = useCartStore();

  const loadProducts = async () => {
    setLoading(true);
    try {
      const response = await apiService.get('/retailer/catalog');
      if (response.data?.success) {
        setProducts(response.data.data);
      }
    } catch (err) {
      console.warn('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const filtered = products.filter((p) => {
    const term = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(term) ||
      (p.salt && p.salt.toLowerCase().includes(term)) ||
      (p.company && p.company.toLowerCase().includes(term))
    );
  });

  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Retailer Terminal</Text>
          <Text style={styles.subWelcome}>Browse & order pharmacy stocks</Text>
        </View>
        {cartCount > 0 && (
          <TouchableOpacity
            style={styles.cartBadge}
            onPress={() => navigation.navigate('Cart')}
          >
            <Text style={styles.cartEmoji}>🛒</Text>
            <View style={styles.badgeNumberContainer}>
              <Text style={styles.badgeNumber}>{cartCount}</Text>
            </View>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by brand, salt name, or company..."
          placeholderTextColor="#64748b"
          value={search}
          onChangeText={setSearch}
        />
        {search !== '' && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearIcon}>✖️</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.productCard}
              onPress={() => navigation.navigate('ProductDetail', { product: item })}
            >
              <View style={styles.cardDetails}>
                <Text style={styles.prodName}>{item.name}</Text>
                <Text style={styles.prodSalt}>{item.salt || 'Generic Salt Composition'}</Text>
                <Text style={styles.prodCompany}>{item.company} • {item.packSize}</Text>
              </View>
              <View style={styles.cardPricing}>
                <Text style={styles.mrp}>MRP ₹{item.mrp}</Text>
                <Text style={styles.price}>₹{item.distributorPrice}</Text>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => addToCart(item)}
                >
                  <Text style={styles.addBtnText}>+ Add</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No matching products found.</Text>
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
    color: '#ffffff',
  },
  subWelcome: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  cartBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartEmoji: {
    fontSize: 20,
  },
  badgeNumberContainer: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#0ea5e9',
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
    backgroundColor: '#1e293b',
    borderRadius: 8,
    marginHorizontal: 20,
    marginVertical: 12,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: '#334155',
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
    padding: 0,
  },
  clearIcon: {
    fontSize: 12,
    color: '#94a3b8',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  productCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardDetails: {
    flex: 1,
    marginRight: 12,
  },
  prodName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  prodSalt: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  prodCompany: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 8,
  },
  cardPricing: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  mrp: {
    fontSize: 11,
    color: '#64748b',
    textDecorationLine: 'line-through',
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#10b981',
    marginTop: 2,
  },
  addBtn: {
    backgroundColor: '#0ea5e9',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 8,
  },
  addBtnText: {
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
  },
});
