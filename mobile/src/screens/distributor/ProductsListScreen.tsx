import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { apiService } from '../../api/client';

export default function ProductsListScreen({ navigation }: any) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProducts = async () => {
    try {
      const response = await apiService.get('/distributor/products');
      if (response.data?.success && response.data?.data) {
        setProducts(response.data.data.products || []);
      }
    } catch (err) {
      console.warn('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchProducts();
    });
    return unsubscribe;
  }, [navigation]);

  const handleDelete = async (productId: string) => {
    Alert.alert(
      'Delete Product 🗑️',
      'Are you sure you want to remove this product from the Capsulit catalog?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiService.delete(`/distributor/product/${productId}`);
              if (res.data?.success) {
                Alert.alert('Success', 'Product deleted successfully.');
                fetchProducts();
              }
            } catch (err) {
              Alert.alert('Error', 'Failed to delete product.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Inventory Manager</Text>
          <Text style={styles.subtitle}>Configure products, MRP, and stock</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddProduct')}
        >
          <Text style={styles.addBtnText}>+ Add New</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#10b981" />
        </View>
      ) : (
        <FlatList
          data={products || []}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.productCard}>
              <View style={styles.cardInfo}>
                <Text style={styles.prodName}>{item?.name || 'Product'}</Text>
                <Text style={styles.prodSalt}>{item?.salt || 'No Salt Composition'}</Text>
                <Text style={styles.prodCompany}>{item?.company || 'Manufacturer'} • {item?.packSize || '10s'}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>MRP: ₹{item?.mrp ?? 0}</Text>
                  <Text style={[styles.metaLabel, { color: '#10b981', marginLeft: 12 }]}>
                    Trade Price: ₹{item?.distributorPrice ?? 0}
                  </Text>
                </View>
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={() => navigation.navigate('EditProduct', { product: item })}
                >
                  <Text style={styles.editBtnText}>✏️ Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(item?.id)}
                >
                  <Text style={styles.deleteBtnText}>🗑️ Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No inventory listed yet. Click "+ Add New" to start.</Text>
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
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  addBtn: {
    backgroundColor: '#10b981', // green for distributor
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  productCard: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardInfo: {
    flex: 1,
    marginRight: 10,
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
    marginTop: 6,
  },
  metaRow: {
    flexDirection: 'row',
    marginTop: 10,
  },
  metaLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  cardActions: {
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  editBtn: {
    backgroundColor: '#334155',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editBtnText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  deleteBtn: {
    backgroundColor: '#7f1d1d',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 12,
  },
  deleteBtnText: {
    color: '#f87171',
    fontSize: 11,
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
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
