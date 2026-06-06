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
} from 'react-native';
import { apiService } from '../../api/client';

export default function CreditManagementScreen({ navigation }: any) {
  const [retailers, setRetailers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRetailer, setEditingRetailer] = useState<any>(null);
  const [newLimit, setNewLimit] = useState('');

  const fetchRetailers = async () => {
    try {
      const response = await apiService.get('/admin/retailers'); // Reuse admin lists
      if (response.data?.success && response.data?.data) {
        setRetailers(response.data.data.retailers || []);
      }
    } catch (err) {
      console.warn('Failed to load retailers list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRetailers();
  }, []);

  const handleUpdateCredit = (retailer: any) => {
    setEditingRetailer(retailer);
    setNewLimit((retailer?.creditLimit ?? 0).toString());
    setModalVisible(true);
  };

  const saveCreditLimit = async () => {
    const creditLimit = Number(newLimit);
    if (isNaN(creditLimit) || creditLimit < 0) {
      Alert.alert('Error', 'Invalid limit amount.');
      return;
    }

    try {
      const response = await apiService.post(`/distributor/retailer/${editingRetailer?.id}/credit`, {
        creditLimit,
        paymentTermDays: 15, // default
        isBlocked: editingRetailer?.isBlocked ?? false,
      });

      if (response.data?.success) {
        Alert.alert('Success 🎉', 'Retailer credit limit updated.');
        setModalVisible(false);
        setEditingRetailer(null);
        fetchRetailers();
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to configure credit settings.');
    }
  };

  const handleToggleBlock = async (retailer: any) => {
    const nextBlockState = !retailer?.isBlocked;
    Alert.alert(
      nextBlockState ? 'Block Retailer 🚫' : 'Unblock Retailer 🔓',
      `Are you sure you want to change status for ${retailer?.storeName || 'Retailer'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Proceed',
          onPress: async () => {
            try {
              await apiService.post(`/distributor/retailer/${retailer?.id}/credit`, {
                creditLimit: retailer?.creditLimit ?? 0,
                paymentTermDays: 15,
                isBlocked: nextBlockState,
              });
              Alert.alert('Success', 'Status updated successfully.');
              fetchRetailers();
            } catch (err) {
              Alert.alert('Error', 'Action failed.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#10b981" />
        </View>
      ) : (
        <FlatList
          data={retailers}
          keyExtractor={(item) => item?.id || Math.random().toString()}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <TouchableOpacity
              testID="pending_approvals_banner"
              style={styles.pendingBanner}
              onPress={() => navigation.navigate('PendingRetailers')}
            >
              <Text style={styles.pendingBannerText}>⏳ Review Pending Retailer Approvals</Text>
            </TouchableOpacity>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.headerRow}>
                <Text style={styles.storeName}>{item?.storeName || 'Store'}</Text>
                <Text style={[styles.blockBadge, item?.isBlocked ? styles.blocked : styles.active]}>
                  {item?.isBlocked ? 'BLOCKED' : 'ACTIVE'}
                </Text>
              </View>

              <Text style={styles.proprietor}>{(item?.proprietorName || 'Proprietor')} • {item?.mobile || 'N/A'}</Text>
              
              <View style={styles.metrics}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Credit Limit</Text>
                  <Text style={styles.metricVal}>₹{item?.creditLimit ?? 0}</Text>
                </View>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>Outstanding</Text>
                  <Text style={[styles.metricVal, { color: '#f87171' }]}>₹{item?.outstandingAmount || 0}</Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => navigation.navigate('DistributorLedger', { retailerId: item?.id })}
                >
                  <Text style={styles.actionBtnText}>🔍 View Ledger</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#334155' }]}
                  onPress={() => handleUpdateCredit(item)}
                >
                  <Text style={[styles.actionBtnText, { color: '#38bdf8' }]}>⚙️ Limit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: item?.isBlocked ? '#064e3b' : '#7f1d1d' }]}
                  onPress={() => handleToggleBlock(item)}
                >
                  <Text style={[styles.actionBtnText, { color: item?.isBlocked ? '#34d399' : '#f87171' }]}>
                    {item?.isBlocked ? 'Unlock' : 'Block'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No retailers registered in coverage maps.</Text>
            </View>
          }
        />
      )}

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setModalVisible(false);
          setEditingRetailer(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Modify Credit Limit ⚙️</Text>
            <Text style={styles.modalSubTitle}>
              Enter new credit limit amount for {editingRetailer?.storeName || 'Retailer'}:
            </Text>
            <TextInput
              style={styles.modalInput}
              value={newLimit}
              onChangeText={setNewLimit}
              keyboardType="numeric"
              placeholder="e.g. 30000"
              placeholderTextColor="#475569"
              autoFocus={true}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancelBtn]}
                onPress={() => {
                  setModalVisible(false);
                  setEditingRetailer(null);
                }}
              >
                <Text style={styles.modalBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalSaveBtn]}
                onPress={saveCreditLimit}
              >
                <Text style={styles.modalBtnText}>Set Limit</Text>
              </TouchableOpacity>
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
  list: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  storeName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
    flex: 1,
    marginRight: 10,
  },
  blockBadge: {
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  blocked: {
    backgroundColor: '#7f1d1d',
    color: '#f87171',
  },
  active: {
    backgroundColor: '#064e3b',
    color: '#34d399',
  },
  proprietor: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 12,
  },
  metrics: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metricVal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionBtn: {
    flex: 1.2,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    height: 36,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 3,
  },
  actionBtnText: {
    color: '#cbd5e1',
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
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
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
    marginBottom: 20,
  },
  modalInput: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 24,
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
    minWidth: 90,
    alignItems: 'center',
  },
  modalCancelBtn: {
    backgroundColor: '#334155',
  },
  modalSaveBtn: {
    backgroundColor: '#10b981',
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  pendingBanner: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#fbbf24',
    borderRadius: 8,
    padding: 14,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingBannerText: {
    color: '#fbbf24',
    fontWeight: '750',
    fontSize: 14,
  },
});
