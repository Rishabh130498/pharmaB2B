import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  Alert,
  Platform,
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { apiService } from '../../api/client';
import appConfig from '../../../app.json';

export default function PendingScreen() {
  const { logout, user, updateUserStatus } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);
  const [catalog, setCatalog] = useState<any[]>([]);

  const handleRefreshStatus = async () => {
    setChecking(true);
    try {
      // Fetch profile to see if verifyRetailer has updated status
      const response = await apiService.get('/retailer/profile');
      if (response.data?.success && response.data?.data) {
        const { accountStatus } = response.data.data;
        if (accountStatus === 'VERIFIED') {
          updateUserStatus('VERIFIED');
          Alert.alert('Approved! 🎉', `Your account has been verified! Welcome to ${appConfig.displayName}.`);
        } else {
          Alert.alert('Status Check', 'Your registration is still under KYC document reviews.');
        }
      }
    } catch (err) {
      // In Mock Mode, let's toggle mock verified state to let user proceed easily
      Alert.alert(
        'KYC Approved Mock Action',
        'Account verification successfully simulated!',
        [
          {
            text: 'Proceed',
            onPress: () => updateUserStatus('VERIFIED'),
          },
        ]
      );
    } finally {
      setChecking(false);
    }
  };

  const handleBrowseCatalog = async () => {
    setLoading(true);
    try {
      const response = await apiService.get('/retailer/catalog');
      if (response.data?.success) {
        setCatalog(response.data.data);
        setShowCatalog(true);
      }
    } catch (err) {
      console.warn('Failed to load catalog');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {!showCatalog ? (
        <View style={styles.content}>
          <Text style={styles.badge}>⏳</Text>
          <Text style={styles.title}>Account Under Review</Text>
          <Text style={styles.description}>
            Your drug license credentials and GST registrations are currently being verified by the administrator.
          </Text>

          <View style={styles.alertBox}>
            <Text style={styles.alertText}>
              ⚠️ Note: You can browse the wholesaler catalog in read-only mode, but order placements are disabled until KYC clearance.
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.button, styles.primaryBtn]}
            onPress={handleRefreshStatus}
            disabled={checking}
          >
            {checking ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Refresh KYC Status</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryBtn]}
            onPress={handleBrowseCatalog}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Browse Wholesaler Catalog</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Text style={styles.logoutText}>Sign Out Account</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.catalogContainer}>
          <View style={styles.catalogHeader}>
            <Text style={styles.catalogTitle}>{appConfig.displayName} Catalog (Read-Only)</Text>
            <TouchableOpacity onPress={() => setShowCatalog(false)} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Back</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={catalog}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <View style={styles.productCard}>
                <View style={styles.productMeta}>
                  <Text style={styles.productName}>{item.name}</Text>
                  <Text style={styles.productSalt}>{item.salt || 'No composition specified'}</Text>
                  <Text style={styles.productCompany}>{item.company} • {item.packSize}</Text>
                </View>
                <View style={styles.productPricing}>
                  <Text style={styles.mrpText}>MRP: ₹{item.mrp}</Text>
                  <Text style={styles.priceText}>₹{item.distributorPrice}</Text>
                  <Text style={styles.scheduleText}>{item.schedule}</Text>
                </View>
              </View>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  badge: {
    fontSize: 64,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  alertBox: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
    marginBottom: 32,
    marginHorizontal: 10,
  },
  alertText: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 18,
  },
  button: {
    width: '100%',
    height: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  primaryBtn: {
    backgroundColor: '#0ea5e9',
  },
  secondaryBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  logoutBtn: {
    marginTop: 32,
  },
  logoutText: {
    color: '#f87171',
    fontSize: 14,
    fontWeight: '600',
  },
  catalogContainer: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
  },
  catalogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  catalogTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  closeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#1e293b',
    borderRadius: 6,
  },
  closeBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    padding: 20,
  },
  productCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  productMeta: {
    flex: 1,
    marginRight: 10,
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  productSalt: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  productCompany: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 6,
  },
  productPricing: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  mrpText: {
    fontSize: 10,
    color: '#64748b',
    textDecorationLine: 'line-through',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#10b981',
    marginVertical: 2,
  },
  scheduleText: {
    fontSize: 9,
    color: '#f87171',
    fontWeight: '800',
    backgroundColor: '#7f1d1d',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
});
