import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from '../../utils/translations';
import { apiService } from '../../api/client';
import appConfig from '../../../app.json';

export default function ProfileScreen({ navigation }: any) {
  const { language, logout } = useAuthStore();
  const t = useTranslation(language);

  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiService.get('/admin/distributor');
      if (response.data?.success) {
        setProfile(response.data.data);
      } else {
        setError('Failed to fetch distributor profile.');
      }
    } catch (err: any) {
      setError(err.message || 'Connection error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleEditProfile = () => {
    Alert.alert(
      'Modify Business Profile 📝',
      'Please submit profile modification updates to the licensing authority for regulatory verification.'
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#f57c00" />
      </View>
    );
  }

  if (error || !profile) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>{error || 'Profile not loaded'}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={fetchProfile}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Wholesaler Terminal</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile Card */}
        <View style={styles.card}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>🏢</Text>
          </View>
          <Text style={styles.businessName}>{profile?.businessName || appConfig.wholesalerName}</Text>
          <Text style={styles.subtitle}>Licensing Jurisdiction: Udaipur Division</Text>
        </View>

        {/* KYC Credentials */}
        <Text style={styles.sectionTitle}>Licensing & GSTIN Credentials</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>GSTIN</Text>
            <Text style={styles.value}>{profile?.gstin || '08CCCCC3333C3Z3'}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Drug License No</Text>
            <Text style={[styles.value, styles.statusVerified]}>{profile?.drugLicenseNo || 'DL-12345-UDAIPUR'}</Text>
          </View>
        </View>

        {/* Coverage details */}
        <Text style={styles.sectionTitle}>Warehousing & Logistics</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Warehouse Address</Text>
            <Text style={styles.addressText}>{profile?.address || '120, Bapu Bazaar, Udaipur, Rajasthan, 313001'}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>Pincodes Covered</Text>
            <Text style={styles.value}>{(profile?.pincodeCoverage || []).join(', ')}</Text>
          </View>
        </View>

        {/* Bank & Settlement Details */}
        <Text style={styles.sectionTitle}>Settlement Bank Account</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Corporate Account</Text>
            <Text style={styles.value}>************5678</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.label}>UPI Merchant ID</Text>
            <Text style={styles.value}>capsulitcorp@okaxis</Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.editBtn} onPress={handleEditProfile}>
            <Text style={styles.editBtnText}>Request Profile Modification</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.creditBtn}
            onPress={() => navigation.navigate('CreditManagement')}
          >
            <Text style={styles.creditBtnText}>💳 Manage Credit Limits</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Text style={styles.logoutBtnText}>{t('signOut')}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.versionFooter}>
          v{appConfig.version} (Build {appConfig.build})
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  header: {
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
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff3e0',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 30,
  },
  businessName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginTop: 16,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  label: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    flex: 1,
  },
  value: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '700',
    textAlign: 'right',
    flex: 1.5,
  },
  statusVerified: {
    color: '#388e3c',
    fontWeight: '800',
  },
  addressText: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1.5,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 12,
  },
  actions: {
    marginTop: 16,
  },
  creditBtn: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#10b981',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  creditBtnText: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '700',
  },
  editBtn: {
    backgroundColor: '#f57c00',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#f57c00',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  editBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  logoutBtn: {
    backgroundColor: '#fde8e8',
    borderWidth: 1,
    borderColor: '#fca5a5',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtnText: {
    color: '#d32f2f',
    fontSize: 14,
    fontWeight: '700',
  },
  versionFooter: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 24,
    fontWeight: '500',
  },
  errorText: {
    color: '#d32f2f',
    marginBottom: 12,
    fontWeight: '600',
  },
  retryBtn: {
    backgroundColor: '#d32f2f',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
