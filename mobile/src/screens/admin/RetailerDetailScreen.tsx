import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { apiService } from '../../api/client';

export default function RetailerDetailScreen({ route, navigation }: any) {
  const { retailerId } = route.params || {};
  const [retailer, setRetailer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState(false);

  const fetchRetailerDetail = async () => {
    setLoading(true);
    try {
      const response = await apiService.get(`/admin/retailer/${retailerId}`);
      if (response.data?.success && response.data?.data) {
        setRetailer(response.data.data);
      }
    } catch (err) {
      console.warn('Failed to load retailer details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (retailerId) {
      fetchRetailerDetail();
    }
  }, [retailerId]);

  const handleVerify = async () => {
    setActioning(true);
    try {
      const response = await apiService.post(`/admin/retailer/${retailerId}/verify`);
      if (response.data?.success) {
        Alert.alert('KYC Verified! 🎉', 'Retailer account has been successfully approved.');
        fetchRetailerDetail();
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to approve retailer.');
    } finally {
      setActioning(false);
    }
  };

  const handleReject = () => {
    Alert.prompt(
      'Reject KYC Verification ❌',
      'Select rejection reason (LICENSE_EXPIRED, GST_MISMATCH, BLURRY_DOCUMENT, OTHER):',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit Rejection',
          onPress: async (reasonStr) => {
            let reason = reasonStr?.toUpperCase() || 'OTHER';
            const validReasons = ['LICENSE_EXPIRED', 'GST_MISMATCH', 'BLURRY_DOCUMENT', 'OTHER'];
            if (!validReasons.includes(reason)) reason = 'OTHER';

            setActioning(true);
            try {
              const response = await apiService.post(`/admin/retailer/${retailerId}/reject`, {
                reason,
                customMessage: 'Rejection message: ' + reasonStr,
              });
              if (response.data?.success) {
                Alert.alert('Rejection Confirmed', 'Account status updated to REJECTED.');
                fetchRetailerDetail();
              }
            } catch (err) {
              Alert.alert('Error', 'Rejection call failed.');
            } finally {
              setActioning(false);
            }
          },
        },
      ],
      'plain-text',
      'GST_MISMATCH'
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

  if (!retailer) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Retailer dossier not found.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Queue</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Retailer Dossier</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Card Metadata */}
        <View style={styles.card}>
          <Text style={styles.storeName}>{retailer?.storeName || 'N/A'}</Text>
          <Text style={styles.proprietor}>Proprietor: {retailer?.proprietorName || 'N/A'}</Text>
          <Text style={styles.mobile}>Mobile: +91 {retailer?.mobile || retailer?.user?.mobile || 'N/A'}</Text>

          <View style={styles.divider} />

          <View style={styles.section}>
            <Text style={styles.secLabel}>GSTIN REGISTERED</Text>
            <Text style={styles.secVal}>{retailer?.gstin || 'N/A'}</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.secLabel}>DRUG LICENSE RECORD Link</Text>
            <TouchableOpacity onPress={() => Alert.alert('Presigned URL', retailer?.drugLicenseUrl || 'No URL stored.')}>
              <Text style={styles.linkText}>{retailer?.drugLicenseUrl ? 'View Uploaded Document' : 'No document uploaded'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.secLabel}>ACCOUNT STATUS</Text>
            <Text style={[styles.secVal, { color: retailer?.accountStatus === 'VERIFIED' ? '#34d399' : '#fbbf24' }]}>
              {retailer?.accountStatus || 'PENDING'}
            </Text>
          </View>
        </View>

        {/* KYC Verification Actions */}
        {retailer?.accountStatus === 'PENDING' && (
          <View style={styles.actionCard}>
            <Text style={styles.actionTitle}>Review KYC Action Required</Text>
            {actioning ? (
              <ActivityIndicator color="#f59e0b" />
            ) : (
              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.rejectBtn} onPress={handleReject}>
                  <Text style={styles.rejectBtnText}>Reject KYC</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.verifyBtn} onPress={handleVerify}>
                  <Text style={styles.verifyBtnText}>Approve KYC</Text>
                </TouchableOpacity>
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
    backgroundColor: '#0f172a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  backBtn: {
    marginRight: 16,
  },
  backBtnText: {
    color: '#cbd5e1',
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
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 20,
  },
  storeName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  proprietor: {
    fontSize: 13,
    color: '#cbd5e1',
    marginTop: 4,
  },
  mobile: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 16,
  },
  section: {
    marginVertical: 10,
  },
  secLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
  },
  secVal: {
    fontSize: 14,
    color: '#ffffff',
    marginTop: 4,
    fontWeight: '500',
  },
  linkText: {
    color: '#38bdf8',
    fontSize: 14,
    marginTop: 4,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  actionCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#9ca3af',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 16,
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#7f1d1d',
    height: 44,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  rejectBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  verifyBtn: {
    flex: 1,
    backgroundColor: '#064e3b',
    height: 44,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  verifyBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: '#f87171',
    fontSize: 14,
  },
});
