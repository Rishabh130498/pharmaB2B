import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { apiService } from '../../api/client';

export default function EditProductScreen({ route, navigation }: any) {
  const { product } = route.params || {};
  const [loading, setLoading] = useState(false);
  const [stockStatus, setStockStatus] = useState(product?.stockStatus ?? true);

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: {
      name: product?.name || '',
      salt: product?.salt || '',
      company: product?.company || '',
      packSize: product?.packSize || '10 Tablets',
      mrp: product?.mrp ? String(product.mrp) : '',
      distributorPrice: product?.distributorPrice ? String(product.distributorPrice) : '',
      hsnCode: product?.hsnCode || '',
      schedule: product?.schedule || 'OTC',
    },
  });

  useEffect(() => {
    navigation.setParams({ isDirty });
  }, [isDirty, navigation]);

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.fallbackErrorText}>No product details loaded.</Text>
      </View>
    );
  }

  const onSubmit = async (data: any) => {
    const mrpNum = Number(data.mrp);
    const priceNum = Number(data.distributorPrice);

    if (isNaN(mrpNum) || mrpNum <= 0) {
      Alert.alert('Error', 'MRP must be a positive number.');
      return;
    }
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Error', 'Trade price must be a positive number.');
      return;
    }
    if (priceNum >= mrpNum) {
      Alert.alert('Validation Error', 'Distributor trade price must be less than product MRP.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.put(`/distributor/product/${product.id}`, {
        name: data.name,
        salt: data.salt || null,
        company: data.company || null,
        packSize: data.packSize,
        mrp: mrpNum,
        distributorPrice: priceNum,
        hsnCode: data.hsnCode || null,
        schedule: data.schedule,
        stockStatus,
      });

      if (response.data?.success) {
        Alert.alert('Success 🎉', 'Catalog product updated successfully.', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update product details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Edit Product Details</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Product Name *</Text>
        <Controller
          control={control}
          name="name"
          rules={{ required: 'Product name is required' }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              placeholder="e.g. Paracetamol 650mg"
              placeholderTextColor="#64748b"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.name?.message && <Text style={styles.error}>{errors.name.message as string}</Text>}

        <Text style={styles.label}>Active Salt Composition</Text>
        <Controller
          control={control}
          name="salt"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              placeholder="e.g. Paracetamol IP"
              placeholderTextColor="#64748b"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />

        <Text style={styles.label}>Manufacturer / Company</Text>
        <Controller
          control={control}
          name="company"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              placeholder="e.g. Capsulit Labs"
              placeholderTextColor="#64748b"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />

        <View style={styles.row}>
          <View style={styles.rowItem}>
            <Text style={styles.label}>Pack Size *</Text>
            <Controller
              control={control}
              name="packSize"
              rules={{ required: 'Pack size is required' }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 10 Tablets"
                  placeholderTextColor="#64748b"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.packSize?.message && <Text style={styles.error}>{errors.packSize.message as string}</Text>}
          </View>

          <View style={styles.rowItem}>
            <Text style={styles.label}>HSN Code</Text>
            <Controller
              control={control}
              name="hsnCode"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 3004"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.rowItem}>
            <Text style={styles.label}>MRP Price (₹) *</Text>
            <Controller
              control={control}
              name="mrp"
              rules={{ required: 'MRP is required' }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="Retail Price"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.mrp?.message && <Text style={styles.error}>{errors.mrp.message as string}</Text>}
          </View>

          <View style={styles.rowItem}>
            <Text style={styles.label}>Trade Price (₹) *</Text>
            <Controller
              control={control}
              name="distributorPrice"
              rules={{ required: 'Trade price is required' }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="B2B Price"
                  placeholderTextColor="#64748b"
                  keyboardType="numeric"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.distributorPrice?.message && <Text style={styles.error}>{errors.distributorPrice.message as string}</Text>}
          </View>
        </View>

        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>In-Stock Availability</Text>
            <Text style={styles.switchSub}>Turn off if product is out of stock</Text>
          </View>
          <Switch
            value={stockStatus}
            onValueChange={setStockStatus}
            trackColor={{ false: '#334155', true: '#10b981' }}
            thumbColor={stockStatus ? '#ffffff' : '#94a3b8'}
          />
        </View>

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmit(onSubmit)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitBtnText}>Save Product Modifications</Text>
          )}
        </TouchableOpacity>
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
    color: '#64748b',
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#cbd5e1',
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    color: '#ffffff',
    fontSize: 14,
    height: 48,
    paddingHorizontal: 12,
  },
  error: {
    color: '#f87171',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowItem: {
    flex: 1,
    marginRight: 10,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#334155',
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  switchSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  submitBtn: {
    backgroundColor: '#10b981',
    borderRadius: 8,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  submitBtnText: {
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
  fallbackErrorText: {
    color: '#f87171',
    fontSize: 14,
  },
});
