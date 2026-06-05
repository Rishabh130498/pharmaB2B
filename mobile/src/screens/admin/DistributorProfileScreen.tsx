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
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { apiService } from '../../api/client';

export default function DistributorProfileScreen({ navigation }: any) {
  const [distributor, setDistributor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: {
      businessName: '',
      address: '',
      pincodeCoverage: '',
    },
  });

  useEffect(() => {
    if (navigation) {
      navigation.setParams({ isDirty });
    }
  }, [isDirty, navigation]);

  const fetchDistributor = async () => {
    try {
      const response = await apiService.get('/admin/distributor');
      if (response.data?.success && response.data?.data) {
        const data = response.data.data;
        setDistributor(data);
        reset({
          businessName: data?.businessName || '',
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
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDistributor();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDistributor();
  };

  const onSubmit = async (data: any) => {
    setSaving(true);
    try {
      const coverArray = (data?.pincodeCoverage || '')
        .split(',')
        .map((x: string) => x.trim())
        .filter((x: string) => x.length === 6);

      const updateBody = {
        businessName: data?.businessName || '',
        address: data?.address || '',
        pincodeCoverage: coverArray,
        isActive: distributor?.isActive ?? true,
      };

      const response = await apiService.put('/admin/distributor', updateBody);
      if (response.data?.success) {
        Alert.alert('Success 🎉', 'Distributor parameters updated.');
        setEditMode(false);
        fetchDistributor();
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to update configurations.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = () => {
    const nextActiveState = !distributor?.isActive;
    Alert.alert(
      nextActiveState ? 'Activate Wholesaler? 🔓' : 'Deactivate Wholesaler? 🚫',
      `Are you sure you want to ${nextActiveState ? 'activate' : 'deactivate'} the wholesaler ${distributor?.businessName}? This affects coverage mapping.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextActiveState ? 'Activate' : 'Deactivate',
          style: nextActiveState ? 'default' : 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              const response = await apiService.put('/admin/distributor', {
                businessName: distributor?.businessName || '',
                address: distributor?.address || '',
                pincodeCoverage: distributor?.pincodeCoverage || [],
                isActive: nextActiveState,
              });
              if (response.data?.success) {
                Alert.alert('Success', `Wholesaler is now ${nextActiveState ? 'ACTIVE' : 'INACTIVE'}.`);
                fetchDistributor();
              }
            } catch (e) {
              Alert.alert('Error', 'Failed to change wholesaler status.');
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c2185b" />
          <Text style={styles.loadingText}>Fetching wholesaler config...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#c2185b" colors={['#c2185b']} />}
      >
        <Text style={styles.sectionTitle}>Wholesaler Terminal Profile</Text>

        {/* Business Status Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <Text style={styles.profileBusinessName}>{distributor?.businessName || 'Capsulit Wholesalers'}</Text>
            <View style={[styles.statusBadge, distributor?.isActive ? styles.activeBadge : styles.inactiveBadge]}>
              <Text style={distributor?.isActive ? styles.activeBadgeText : styles.inactiveBadgeText}>
                {distributor?.isActive ? 'ACTIVE' : 'INACTIVE'}
              </Text>
            </View>
          </View>
          <Text style={styles.profileDetails}>GSTIN: {distributor?.gstin || '08CCCCC3333C3Z3'}</Text>
          <Text style={styles.profileDetails}>Drug License: {distributor?.drugLicenseNo || 'DL-12345-UDAIPUR'}</Text>
        </View>

        {/* Business Performance Stats */}
        <Text style={styles.sectionLabel}>Operations Performance Metrics</Text>
        <View style={styles.statsCard}>
          <View style={styles.statBox}>
            <Text style={styles.statEmoji}>📦</Text>
            <Text style={styles.statVal}>{distributor?.productCount || 0}</Text>
            <Text style={styles.statLabel}>Products</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statEmoji}>📥</Text>
            <Text style={styles.statVal}>{distributor?.totalOrders || 0}</Text>
            <Text style={styles.statLabel}>Total Orders</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statEmoji}>💰</Text>
            <Text style={styles.statVal}>₹{(distributor?.totalRevenue || 0).toLocaleString('en-IN')}</Text>
            <Text style={styles.statLabel}>Revenue</Text>
          </View>
        </View>

        {/* Edit / Details Form Toggle */}
        {!editMode ? (
          <View style={styles.detailsCard}>
            <Text style={styles.cardSectionTitle}>Distribution Details</Text>
            
            <Text style={styles.detailLabel}>Center Address</Text>
            <Text style={styles.detailVal}>{distributor?.address || '120, Bapu Bazaar, Udaipur, Rajasthan, 313001'}</Text>

            <Text style={styles.detailLabel}>Pincodes Covered</Text>
            <Text style={styles.detailVal}>
              {Array.isArray(distributor?.pincodeCoverage) && distributor.pincodeCoverage.length > 0
                ? distributor.pincodeCoverage.join(', ')
                : 'No coverage set.'}
            </Text>

            <TouchableOpacity style={styles.editBtn} onPress={() => setEditMode(true)}>
              <Text style={styles.editBtnText}>✏️ Edit Configuration</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toggleBtn, { backgroundColor: distributor?.isActive ? '#7f1d1d' : '#064e3b' }]}
              onPress={handleToggleActive}
              disabled={saving}
            >
              <Text style={[styles.toggleBtnText, { color: distributor?.isActive ? '#f87171' : '#34d399' }]}>
                {distributor?.isActive ? '🚫 Deactivate Wholesaler' : '🔓 Activate Wholesaler'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formCard}>
            <Text style={styles.cardSectionTitle}>Edit Wholesaler Parameters</Text>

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

            <Text style={styles.label}>Pincodes Covered (Comma separated) *</Text>
            <Controller
              control={control}
              name="pincodeCoverage"
              rules={{ required: 'Pincodes are required' }}
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 313001, 313002"
                  placeholderTextColor="#64748b"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
            />
            {errors.pincodeCoverage?.message && <Text style={styles.error}>{errors.pincodeCoverage.message as string}</Text>}

            <View style={styles.formActionButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditMode(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit(onSubmit)} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Settings</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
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
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 10,
  },
  profileCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 12,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  profileBusinessName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
    flex: 1,
    marginRight: 10,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeBadge: {
    backgroundColor: '#064e3b',
  },
  activeBadgeText: {
    color: '#34d399',
    fontSize: 9,
    fontWeight: '900',
  },
  inactiveBadge: {
    backgroundColor: '#7f1d1d',
  },
  inactiveBadgeText: {
    color: '#f87171',
    fontSize: 9,
    fontWeight: '900',
  },
  profileDetails: {
    fontSize: 13,
    color: '#cbd5e1',
    marginTop: 4,
    fontWeight: '600',
  },
  statsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statEmoji: {
    fontSize: 20,
  },
  statVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 6,
  },
  statLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  formCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#c2185b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 10,
  },
  detailVal: {
    fontSize: 14,
    color: '#cbd5e1',
    fontWeight: '600',
    marginTop: 4,
    lineHeight: 20,
  },
  editBtn: {
    backgroundColor: '#c2185b',
    borderRadius: 8,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  editBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  toggleBtn: {
    borderRadius: 8,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  toggleBtnText: {
    fontWeight: '700',
    fontSize: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#cbd5e1',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    color: '#ffffff',
    fontSize: 14,
    height: 44,
    paddingHorizontal: 12,
  },
  error: {
    color: '#f87171',
    fontSize: 11,
    marginTop: 4,
  },
  formActionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#334155',
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  cancelBtnText: {
    color: '#cbd5e1',
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1.5,
    backgroundColor: '#064e3b',
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  saveBtnText: {
    color: '#34d399',
    fontWeight: '700',
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#64748b',
    marginTop: 12,
    fontSize: 14,
  },
});
