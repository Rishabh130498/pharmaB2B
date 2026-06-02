import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, SafeAreaView } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { apiService } from '../../api/client';

export default function ProfileScreen() {
  const { logout, user } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        let url = '/retailer/profile';
        if (user?.role === 'DISTRIBUTOR') {
          url = '/admin/distributor'; // Fetch wholesaler profile details
        }
        const response = await apiService.get(url);
        if (response.data?.success) {
          setProfile(response.data.data);
        }
      } catch (err) {
        console.warn('Failed to load profile details');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  const isRetailer = user?.role === 'RETAILER';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <View style={styles.avatarBox}>
          <Text style={styles.avatarText}>{isRetailer ? '🛒' : '🏢'}</Text>
        </View>
        
        <Text style={styles.title}>
          {isRetailer ? profile?.storeName || 'Store Profile' : profile?.businessName || 'Wholesale Center'}
        </Text>
        <Text style={styles.roleLabel}>{user?.role} ACCOUNT</Text>

        <View style={styles.divider} />

        <View style={styles.metaRow}>
          <Text style={styles.label}>Proprietor / Contact</Text>
          <Text style={styles.value}>{isRetailer ? profile?.proprietorName : 'Capsulix Owner'}</Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.label}>Registered Phone</Text>
          <Text style={styles.value}>+91 {user?.mobile}</Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.label}>GSTIN Registration</Text>
          <Text style={styles.value}>{profile?.gstin || 'No GST registered'}</Text>
        </View>

        {isRetailer && (
          <View style={styles.metaRow}>
            <Text style={styles.label}>Drug License Status</Text>
            <Text style={[styles.value, { color: '#10b981', fontWeight: 'bold' }]}>
              {profile?.accountStatus || 'VERIFIED'}
            </Text>
          </View>
        )}

        <View style={styles.metaRow}>
          <Text style={styles.label}>Physical Address</Text>
          <Text style={styles.value}>{profile?.address || 'Udaipur, Rajasthan'}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out Session</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 20,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  avatarBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
  },
  roleLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#38bdf8',
    backgroundColor: '#0369a1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 8,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    width: '100%',
    marginVertical: 20,
  },
  metaRow: {
    width: '100%',
    marginVertical: 8,
  },
  label: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  value: {
    fontSize: 14,
    color: '#cbd5e1',
    marginTop: 2,
    fontWeight: '500',
  },
  logoutBtn: {
    backgroundColor: '#7f1d1d',
    borderWidth: 1,
    borderColor: '#f87171',
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  logoutText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
