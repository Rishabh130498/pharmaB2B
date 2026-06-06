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
  Modal,
  TextInput,
  Image,
} from 'react-native';
import { apiService } from '../../api/client';
import appConfig from '../../../app.json';

export default function PendingRetailersScreen({ navigation }: any) {
  const [pendingRetailers, setPendingRetailers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Reject Modal State
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Document Viewer Modal State
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewingUrl, setViewingUrl] = useState<string | null>(null);

  const fetchPendingRetailers = async () => {
    try {
      const response = await apiService.get('/admin/retailers');
      if (response.data?.success && response.data?.data) {
        const list = response.data.data.retailers || [];
        // Filter for pending status
        const pending = list.filter((r: any) => r.accountStatus === 'PENDING');
        setPendingRetailers(pending);
      }
    } catch (err) {
      console.warn('Failed to load pending retailers list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingRetailers();
  }, []);

  const handleApprove = async (retailerId: string, storeName: string) => {
    Alert.alert(
      'Approve Retailer ✅',
      `Are you sure you want to approve ${storeName}? This will unlock ordering and assign a ₹30,000 credit limit.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: async () => {
            setActionLoading(true);
            try {
              const response = await apiService.post(`/distributor/retailer/${retailerId}/approve`);
              if (response.data?.success) {
                Alert.alert('Approved! 🎉', `${storeName} has been approved.`);
                fetchPendingRetailers();
              }
            } catch (err) {
              Alert.alert('Error', 'Failed to approve retailer.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const triggerRejectModal = (retailerId: string) => {
    setRejectingId(retailerId);
    setRejectReason('');
    setRejectModalVisible(true);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      Alert.alert('Error', 'Please provide a rejection reason.');
      return;
    }

    setActionLoading(true);
    try {
      const response = await apiService.post(`/distributor/retailer/${rejectingId}/reject`, {
        reason: rejectReason,
      });
      if (response.data?.success) {
        Alert.alert('Rejected ❌', 'Retailer registration request rejected.');
        setRejectModalVisible(false);
        setRejectingId(null);
        fetchPendingRetailers();
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to reject retailer.');
    } finally {
      setActionLoading(false);
    }
  };

  const viewDocument = (url: string) => {
    // If relative path, prefix it with base URL
    const fullUrl = url.startsWith('http') ? url : `http://10.0.2.2:5000${url}`;
    setViewingUrl(fullUrl);
    setViewerVisible(true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pending Approvals</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#10b981" />
        </View>
      ) : (
        <FlatList
          data={pendingRetailers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.storeName}>{item.storeName}</Text>
                <Text style={styles.pendingBadge}>PENDING Approval</Text>
              </View>

              <Text style={styles.proprietor}>{item.proprietorName} • {item.mobile}</Text>
              <Text style={styles.infoLine}>📍 <Text style={{ fontWeight: '600' }}>Address:</Text> {item.address} ({item.pincode})</Text>
              <Text style={styles.infoLine}>📜 <Text style={{ fontWeight: '600' }}>Drug License:</Text> {item.drugLicenseNo}</Text>

              <View style={styles.docRow}>
                <TouchableOpacity
                  testID={`view_doc_button_${item.id}`}
                  style={styles.viewDocBtn}
                  onPress={() => viewDocument(item.drugLicenseUrl)}
                >
                  <Text style={styles.viewDocText}>📄 View Drug License Document</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  testID={`approve_button_${item.id}`}
                  style={[styles.actionBtn, styles.approveBtn]}
                  onPress={() => handleApprove(item.id, item.storeName)}
                  disabled={actionLoading}
                >
                  <Text style={styles.actionBtnText}>Approve ✅</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  testID={`reject_button_${item.id}`}
                  style={[styles.actionBtn, styles.rejectBtn]}
                  onPress={() => triggerRejectModal(item.id)}
                  disabled={actionLoading}
                >
                  <Text style={[styles.actionBtnText, { color: '#f87171' }]}>Reject ❌</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyEmoji}>🎉</Text>
              <Text style={styles.emptyText}>All caught up! No pending retailer approvals.</Text>
            </View>
          }
        />
      )}

      {/* Rejection Modal */}
      <Modal
        visible={rejectModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setRejectModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reject Registration ❌</Text>
            <Text style={styles.modalSubTitle}>Provide a reason for rejecting this pharmacy request:</Text>
            <TextInput
              style={styles.modalInput}
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="e.g. Expired drug license or blurry document details."
              placeholderTextColor="#64748b"
              multiline={true}
              numberOfLines={3}
              autoFocus={true}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancelBtn]}
                onPress={() => setRejectModalVisible(false)}
              >
                <Text style={styles.modalBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalSaveBtn]}
                onPress={handleReject}
              >
                <Text style={styles.modalBtnText}>Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Document Viewer Modal */}
      <Modal
        visible={viewerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={styles.viewerOverlay}>
          <View style={styles.viewerContent}>
            <View style={styles.viewerHeader}>
              <Text style={styles.viewerTitle}>Drug License Document</Text>
              <TouchableOpacity onPress={() => setViewerVisible(false)} style={styles.viewerCloseBtn}>
                <Text style={styles.viewerCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.viewerBody}>
              {viewingUrl ? (
                // In production, render Image or WebView depending on document type
                <View style={styles.simulatedDocument}>
                  <Text style={styles.simulatedDocText}>📜 [Simulated Document Viewer]</Text>
                  <Text style={styles.simulatedDocSubText}>Path: {viewingUrl}</Text>
                </View>
              ) : (
                <Text style={{ color: '#fff' }}>No document selected.</Text>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    backgroundColor: '#0f172a',
  },
  backBtn: {
    marginRight: 16,
  },
  backBtnText: {
    color: '#10b981',
    fontSize: 15,
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  list: {
    padding: 20,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  storeName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    flex: 1,
    marginRight: 10,
  },
  pendingBadge: {
    fontSize: 9,
    fontWeight: '800',
    backgroundColor: '#78350f',
    color: '#fbbf24',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  proprietor: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 12,
  },
  infoLine: {
    color: '#cbd5e1',
    fontSize: 13,
    lineHeight: 18,
    marginVertical: 2,
  },
  docRow: {
    marginVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#334155',
    paddingVertical: 8,
  },
  viewDocBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    backgroundColor: '#0f172a',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  viewDocText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  approveBtn: {
    backgroundColor: '#064e3b',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  rejectBtn: {
    backgroundColor: '#7f1d1d',
    borderWidth: 1,
    borderColor: '#f87171',
  },
  actionBtnText: {
    color: '#34d399',
    fontSize: 13,
    fontWeight: '800',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 8,
  },
  modalSubTitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    color: '#ffffff',
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    height: 80,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginLeft: 12,
    minWidth: 80,
    alignItems: 'center',
  },
  modalCancelBtn: {
    backgroundColor: '#334155',
  },
  modalSaveBtn: {
    backgroundColor: '#ef4444',
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  viewerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  viewerContent: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    width: '100%',
    height: '70%',
    borderWidth: 1,
    borderColor: '#334155',
    overflow: 'hidden',
  },
  viewerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  viewerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  viewerCloseBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#334155',
    borderRadius: 6,
  },
  viewerCloseText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  viewerBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  simulatedDocument: {
    alignItems: 'center',
  },
  simulatedDocText: {
    color: '#fbbf24',
    fontSize: 18,
    fontWeight: '800',
  },
  simulatedDocSubText: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 8,
    textAlign: 'center',
  },
});
