import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { apiService } from '../../api/client';

export default function DistributorProfileScreen() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      businessName: '',
      gstin: '',
      drugLicenseNo: '',
      address: '',
      pincodeCoverage: '',
    },
  });

  const fetchDistributor = async () => {
    setLoading(true);
    try {
      const response = await apiService.get('/admin/distributor');
      if (response.data?.success && response.data?.data) {
        const data = response.data.data;
        reset({
          businessName: data?.businessName || '',
          gstin: data?.gstin || '',
          drugLicenseNo: data?.drugLicenseNo || '',
          address: data?.address || '',
          pincodeCoverage: Array.isArray(data?.pincodeCoverage)
            ? data.pincodeCoverage.join(', ')
            : (data?.pincodeCoverage || ''),
        });
      }
    } catch (err) {
      console.warn('Failed to load distributor details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDistributor();
  }, []);

  const onSubmit = async (data: any) => {
    setSaving(true);
    try {
      // Split back pincodes coverage string to string[]
      const coverArray = (data?.pincodeCoverage || '')
        .split(',')
        .map((x: string) => x.trim())
        .filter((x: string) => x.length === 6);

      const updateBody = {
        businessName: data?.businessName || '',
        address: data?.address || '',
        pincodeCoverage: coverArray,
        isActive: true,
      };

      const response = await apiService.put('/admin/distributor', updateBody);
      if (response.data?.success) {
        Alert.alert('Success 🎉', 'Distributor parameters updated.');
        fetchDistributor();
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to update configurations.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.sectionTitle}>Wholesaler Registration Profile</Text>

        <Text style={styles.label}>Business Name *</Text>
        <Controller
          control={control}
          name="businessName"
          rules={{ required: 'Business name is required' }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.businessName?.message && <Text style={styles.error}>{errors.businessName.message as string}</Text>}

        <Text style={styles.label}>GSTIN Registration</Text>
        <Controller
          control={control}
          name="gstin"
          render={({ field: { value } }) => (
            <TextInput
              style={[styles.input, styles.disabledInput]}
              editable={false}
              value={value}
            />
          )}
        />

        <Text style={styles.label}>Drug License Code</Text>
        <Controller
          control={control}
          name="drugLicenseNo"
          render={({ field: { value } }) => (
            <TextInput
              style={[styles.input, styles.disabledInput]}
              editable={false}
              value={value}
            />
          )}
        />

        <Text style={styles.label}>Distribution Center Address *</Text>
        <Controller
          control={control}
          name="address"
          rules={{ required: 'Address is required' }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, { height: 80 }]}
              multiline
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.address?.message && <Text style={styles.error}>{errors.address.message as string}</Text>}

        <Text style={styles.label}>Pincode coverage maps (Comma separated 6-digit codes) *</Text>
        <Controller
          control={control}
          name="pincodeCoverage"
          rules={{ required: 'Pincode coverage is required' }}
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              placeholder="e.g. 313001, 313002, 313003"
              placeholderTextColor="#64748b"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.pincodeCoverage?.message && <Text style={styles.error}>{errors.pincodeCoverage.message as string}</Text>}

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSubmit(onSubmit)}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.saveBtnText}>Save Wholesaler Parameters</Text>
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
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 16,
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
  disabledInput: {
    backgroundColor: '#0f172a',
    color: '#64748b',
  },
  error: {
    color: '#f87171',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#f59e0b', // Admin amber color
    borderRadius: 8,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  saveBtnText: {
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
});
