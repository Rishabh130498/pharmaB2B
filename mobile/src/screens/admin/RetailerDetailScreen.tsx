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
  Image,
  Modal,
  Dimensions,
  StatusBar,
} from 'react-native';
import { apiService } from '../../api/client';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function RetailerDetailScreen({ route, navigation }: any) {
  const { retailerId } = route.params || {};

  const [retailer, setRetailer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState(false);
  const [docModalVisible, setDocModalVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRetailerDetail = async () => {
    setError(null);
    try {
      const response = await apiService.get(`/admin/retailer/${retailerId}`);
      if (response.data?.success && response.data?.data) {
        setRetailer(response.data.data);
      } else {
        setError('Failed to fetch retailer dossier.');
      }
    } catch (err: any) {
      setError(err?.message || 'Connection error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (retailerId) {
      fetchRetailerDetail();
    }
  }, [retailerId]);

  const handleVerify = () => {
    Alert.alert(
      'Approve Retailer KYC? 🔓',
      `This will verify ${retailer?.storeName} and configure a default credit limit of ₹30,000. Do you want to proceed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve & Verify',
          style: 'default',
          onPress: async () => {
            setActioning(true);
            try {
              const response = await apiService.post(`/admin/retailer/${retailerId}/verify`);
              if (response.data?.success) {
                Alert.alert('KYC Verified! 🎉', 'Retailer has been verified.');
                fetchRetailerDetail();
              }
            } catch (err) {
              Alert.alert('Error', 'Failed to verify retailer.');
            } finally {
              setActioning(false);
            }
          },
        },
      ]
    );
  };

  const handleReject = () => {
    Alert.prompt(
      'Reject Onboarding ❌',
      'Provide a reason for rejection (LICENSE_EXPIRED, GST_MISMATCH, BLURRY_DOCUMENT, OTHER):',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject Account',
          style: 'destructive',
          onPress: async (reasonText) => {
            let reason = reasonText?.toUpperCase() || 'OTHER';
            const valid = ['LICENSE_EXPIRED', 'GST_MISMATCH', 'BLURRY_DOCUMENT', 'OTHER'];
            if (!valid.includes(reason)) reason = 'OTHER';

            setActioning(true);
            try {
              const response = await apiService.post(`/admin/retailer/${retailerId}/reject`, {
                reason,
                customMessage: 'Verification failed: ' + reasonText,
              });
              if (response.data?.success) {
                Alert.alert('Rejected', 'Retailer account has been rejected.');
                fetchRetailerDetail();
              }
            } catch (err) {
              Alert.alert('Error', 'Failed to record rejection.');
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

  const handleCreditOverride = () => {
    Alert.prompt(
      'Credit Limit Override ⚙️',
      `Enter new credit limit for ${retailer?.storeName} (Max: ₹5,00,000):`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Apply Override',
          onPress: async (limitStr) => {
            const limit = Number(limitStr);
            if (isNaN(limit) || limit < 0 || limit > 500000) {
              Alert.alert('Error', 'Invalid limit amount entered. Limit must be between ₹0 and ₹5,00,000.');
              return;
            }

            setActioning(true);
            try {
              const response = await apiService.put(`/admin/retailer/${retailerId}/credit-override`, {
                creditLimit: limit,
                isBlocked: retailer?.creditLimit?.isBlocked ?? false,
              });
              if (response.data?.success) {
                Alert.alert('Success 🎉', 'Credit limit has been overridden.');
                fetchRetailerDetail();
              }
            } catch (err) {
              Alert.alert('Error', 'Failed to override credit limit.');
            } finally {
              setActioning(false);
            }
          },
        },
      ],
      'plain-text',
      (retailer?.creditLimit?.creditLimit ? String(Number(retailer.creditLimit.creditLimit)) : '30000')
    );
  };

  const handleToggleBlockStatus = () => {
    const isBlocked = retailer?.creditLimit?.isBlocked ?? false;
    Alert.alert(
      isBlocked ? 'Unlock Credit Account? 🔓' : 'Block Credit Account? 🚫',
      `Are you sure you want to ${isBlocked ? 'unlock' : 'block'} purchases for ${retailer?.storeName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isBlocked ? 'Unlock' : 'Block Account',
          style: isBlocked ? 'default' : 'destructive',
          onPress: async () => {
            setActioning(true);
            try {
              const limitAmount = retailer?.creditLimit?.creditLimit ? Number(retailer.creditLimit.creditLimit) : 30000;
              const response = await apiService.put(`/admin/retailer/${retailerId}/credit-override`, {
                creditLimit: limitAmount,
                isBlocked: !isBlocked,
              });
              if (response.data?.success) {
                Alert.alert('Success', `Retailer credit account ${!isBlocked ? 'blocked' : 'unlocked'}.`);
                fetchRetailerDetail();
              }
            } catch (err) {
              Alert.alert('Error', 'Action failed.');
            } finally {
              setActioning(false);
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
          <Text style={styles.loadingText}>Retrieving retailer dossier...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !retailer) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.center}>
          <Text style={styles.errorText}>⚠️ Failed to load dossier</Text>
          <Text style={styles.errorSub}>{error || 'Retailer not found'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchRetailerDetail}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const creditLimit = retailer?.creditLimit?.creditLimit ? Number(retailer.creditLimit.creditLimit) : 0;
  const outstanding = retailer?.outstandingAmount || 0;
  const availableCredit = Math.max(0, creditLimit - outstanding);
  const isBlocked = retailer?.creditLimit?.isBlocked ?? false;

  const mockGSTCertUrl = 'https://via.placeholder.com/600x800.png?text=GST+Certificate';
  const drugLicenseUrl = retailer?.drugLicenseUrl || 'https://via.placeholder.com/600x800.png?text=Drug+License';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <TouchableOpacity 
          testID="retailer_detail_back_btn"
          style={styles.backBtn} 
          onPress={() => {
            console.log('[DEBUG] Admin RetailerDetail back button pressed, navigation exists:', !!navigation);
            navigation.goBack();
          }}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
        >
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{retailer?.storeName || 'Dossier'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Section 1: Store Details */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Store Information</Text>
          <Text style={styles.storeName}>{retailer?.storeName}</Text>
          <Text style={styles.metaLabel}>Proprietor</Text>
          <Text style={styles.metaVal}>{retailer?.proprietorName}</Text>
          
          <Text style={styles.metaLabel}>Contact Mobile</Text>
          <Text style={styles.metaVal}>+91 {retailer?.user?.mobile || retailer?.mobile || 'N/A'}</Text>

          <Text style={styles.metaLabel}>Address</Text>
          <Text style={styles.metaVal}>{retailer?.address}, Udaipur - {retailer?.pincode}</Text>

          <View style={styles.divider} />
          
          <Text style={styles.metaLabel}>GSTIN (Registered Scheme)</Text>
          <Text style={styles.metaVal}>{retailer?.gstin || 'N/A'}</Text>
          
          <Text style={styles.metaLabel}>Legal Business Name</Text>
          <Text style={styles.metaVal}>{retailer?.storeName} Private Limited</Text>
        </View>

        {/* Section 2: Documents */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Verification Documents</Text>
          
          <View style={styles.docRow}>
            <View style={styles.docContainer}>
              <Text style={styles.docTitle}>Drug License</Text>
              <TouchableOpacity style={styles.docBox} onPress={() => setDocModalVisible(true)}>
                <Image source={{ uri: drugLicenseUrl }} style={styles.docImage} resizeMode="cover" />
                <View style={styles.docOverlay}>
                  <Text style={styles.docOverlayText}>🔍 Zoom</Text>
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.docContainer}>
              <Text style={styles.docTitle}>GST Registration</Text>
              <TouchableOpacity style={styles.docBox} onPress={() => Alert.alert('Doc Viewer', 'GST certificate loaded successfully.')}>
                <Image source={{ uri: mockGSTCertUrl }} style={styles.docImage} resizeMode="cover" />
                <View style={styles.docOverlay}>
                  <Text style={styles.docOverlayText}>🔍 View</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Section 3: Verification Actions */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Account Verification</Text>
          
          {retailer?.accountStatus === 'PENDING' && (
            <View>
              <Text style={styles.statusHelper}>Review GSTIN scheme and Drug License documents before onboarding.</Text>
              {actioning ? (
                <ActivityIndicator color="#c2185b" />
              ) : (
                <View style={styles.actionBtnRow}>
                  <TouchableOpacity style={styles.rejectBtn} onPress={handleReject}>
                    <Text style={styles.rejectBtnText}>Reject Registration</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.approveBtn} onPress={handleVerify}>
                    <Text style={styles.approveBtnText}>Approve & Verify</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {retailer?.accountStatus === 'REJECTED' && (
            <View style={styles.rejectBox}>
              <Text style={styles.rejectTitle}>🚫 Onboarding Rejected</Text>
              <Text style={styles.rejectReasonLabel}>Reason:</Text>
              <Text style={styles.rejectReasonVal}>{retailer?.drugLicenseRejectReason || 'Incomplete or blurry documentation.'}</Text>
              <TouchableOpacity style={[styles.approveBtn, { marginTop: 12 }]} onPress={handleVerify} disabled={actioning}>
                <Text style={styles.approveBtnText}>Re-verify & Approve</Text>
              </TouchableOpacity>
            </View>
          )}

          {retailer?.accountStatus === 'VERIFIED' && (
            <View style={styles.verifiedBox}>
              <Text style={styles.verifiedTitle}>✅ KYC Active & Approved</Text>
              <Text style={styles.verifiedMeta}>Verified Date: {retailer?.verifiedAt ? new Date(retailer.verifiedAt).toLocaleDateString() : 'N/A'}</Text>
              <Text style={styles.verifiedMeta}>Audited By: Admin Terminal</Text>
            </View>
          )}
        </View>

        {/* Section 4: Credit Info */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Credit Parameters</Text>
          
          <View style={styles.creditStats}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Limit</Text>
              <Text style={styles.statVal}>₹{creditLimit.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Outstanding</Text>
              <Text style={[styles.statVal, { color: '#f87171' }]}>₹{outstanding.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Available</Text>
              <Text style={[styles.statVal, { color: '#34d399' }]}>₹{availableCredit.toLocaleString('en-IN')}</Text>
            </View>
          </View>

          {isBlocked && (
            <View style={styles.blockedAlert}>
              <Text style={styles.blockedAlertText}>🚫 Credit account is manually BLOCKED by Admin.</Text>
            </View>
          )}

          <View style={styles.actionBtnRow}>
            <TouchableOpacity style={styles.blockToggleBtn} onPress={handleToggleBlockStatus} disabled={actioning}>
              <Text style={styles.blockToggleText}>
                {isBlocked ? '🔓 Unblock Account' : '🚫 Block Account'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.overrideBtn} onPress={handleCreditOverride} disabled={actioning}>
              <Text style={styles.overrideBtnText}>⚙️ Override Limit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section 5: Recent Orders */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>Recent B2B Orders</Text>
          
          {(!retailer?.orders || retailer.orders.length === 0) ? (
            <Text style={styles.emptyOrders}>No orders placed yet.</Text>
          ) : (
            (retailer?.orders || []).slice(0, 5).map((ord: any) => {
              const shortId = ord.id ? ord.id.slice(-6).toUpperCase() : 'UNKNOWN';
              return (
                <TouchableOpacity
                  key={ord.id}
                  style={styles.orderItemRow}
                  onPress={() => navigation.navigate('OrderDetail', { orderId: ord.id })}
                >
                  <View>
                    <Text style={styles.orderId}>Order #{shortId}</Text>
                    <Text style={styles.orderDate}>{new Date(ord.createdAt).toLocaleDateString()}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.orderAmount}>₹{Number(ord.totalAmount).toLocaleString('en-IN')}</Text>
                    <Text style={styles.orderStatus}>{ord.status}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Document Zoom Modal */}
      <Modal visible={docModalVisible} transparent={true} animationType="fade">
        <SafeAreaView style={styles.modalBg}>
          <TouchableOpacity style={styles.closeModalBtn} onPress={() => setDocModalVisible(false)}>
            <Text style={styles.closeModalText}>✕ Close Document</Text>
          </TouchableOpacity>
          <View style={styles.modalZoomContainer}>
            <Image source={{ uri: drugLicenseUrl }} style={styles.modalZoomImage} resizeMode="contain" />
          </View>
        </SafeAreaView>
      </Modal>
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
    zIndex: 15,
    elevation: 6,
  },
  backBtnText: {
    color: '#c2185b',
    fontSize: 14,
    fontWeight: '700',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    flex: 1,
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#c2185b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  storeName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 12,
  },
  metaLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 8,
  },
  metaVal: {
    fontSize: 14,
    color: '#cbd5e1',
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  docRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  docContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  docTitle: {
    fontSize: 12,
    color: '#cbd5e1',
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  docBox: {
    height: 120,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
  },
  docImage: {
    width: '100%',
    height: '100%',
  },
  docOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingVertical: 4,
    alignItems: 'center',
  },
  docOverlayText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  statusHelper: {
    color: '#94a3b8',
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  actionBtnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#7f1d1d',
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  rejectBtnText: {
    color: '#f87171',
    fontWeight: '700',
    fontSize: 13,
  },
  approveBtn: {
    flex: 1.2,
    backgroundColor: '#064e3b',
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  approveBtnText: {
    color: '#34d399',
    fontWeight: '700',
    fontSize: 13,
  },
  rejectBox: {
    backgroundColor: '#450a0a',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  rejectTitle: {
    color: '#ef4444',
    fontWeight: '800',
    fontSize: 13,
    marginBottom: 6,
  },
  rejectReasonLabel: {
    color: '#fca5a5',
    fontSize: 11,
    fontWeight: '700',
  },
  rejectReasonVal: {
    color: '#cbd5e1',
    fontSize: 13,
    marginTop: 2,
  },
  verifiedBox: {
    backgroundColor: '#064e3b',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  verifiedTitle: {
    color: '#34d399',
    fontWeight: '800',
    fontSize: 14,
    marginBottom: 4,
  },
  verifiedMeta: {
    color: '#a7f3d0',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  creditStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
  },
  blockedAlert: {
    backgroundColor: '#7f1d1d',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  blockedAlertText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  blockToggleBtn: {
    flex: 1,
    backgroundColor: '#334155',
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  blockToggleText: {
    color: '#cbd5e1',
    fontWeight: '700',
    fontSize: 12,
  },
  overrideBtn: {
    flex: 1,
    backgroundColor: '#c2185b',
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  overrideBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  emptyOrders: {
    color: '#64748b',
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 13,
  },
  orderItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  orderId: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  orderDate: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  orderAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: '#10b981',
  },
  orderStatus: {
    fontSize: 10,
    fontWeight: '700',
    color: '#e2e8f0',
    marginTop: 2,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    justifyContent: 'center',
  },
  closeModalBtn: {
    alignSelf: 'flex-end',
    marginHorizontal: 20,
    marginVertical: 12,
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  closeModalText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  modalZoomContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalZoomImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - 200,
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#64748b',
    marginTop: 12,
    fontSize: 14,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '800',
  },
  errorSub: {
    color: '#64748b',
    marginTop: 4,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#c2185b',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 16,
  },
  retryText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
