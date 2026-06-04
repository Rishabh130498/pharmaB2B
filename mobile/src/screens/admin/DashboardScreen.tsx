import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { apiService } from '../../api/client';
import { useAuthStore } from '../../store/authStore';

export default function DashboardScreen({ navigation }: any) {
  const { logout } = useAuthStore();
  const [kpi, setKpi] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchKpis = async () => {
    try {
      const response = await apiService.get('/admin/dashboard');
      if (response.data?.success && response.data?.data) {
        setKpi(response.data.data);
      }
    } catch (err) {
      console.warn('Failed to load admin KPIs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKpis();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#f59e0b" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Admin Panel</Text>
          <Text style={styles.subtitle}>Capsulit Udaipur Operations Hub</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* KPI Metrics Matrix */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiEmoji}>🏢</Text>
            <Text style={styles.kpiVal}>{kpi?.totalRetailers || 0}</Text>
            <Text style={styles.kpiLabel}>Total Retailers</Text>
          </View>

          <View style={[styles.kpiCard, (kpi?.pendingVerifications || 0) > 0 && styles.alertCard]}>
            <Text style={styles.kpiEmoji}>📋</Text>
            <Text style={[styles.kpiVal, (kpi?.pendingVerifications || 0) > 0 && { color: '#fbbf24' }]}>
              {kpi?.pendingVerifications || 0}
            </Text>
            <Text style={styles.kpiLabel}>Pending KYC</Text>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiEmoji}>📥</Text>
            <Text style={styles.kpiVal}>{kpi?.todayOrders || 0}</Text>
            <Text style={styles.kpiLabel}>Today's Orders</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiEmoji}>⚡</Text>
            <Text style={styles.kpiVal}>{kpi?.activeOrders || 0}</Text>
            <Text style={styles.kpiLabel}>Active Orders</Text>
          </View>
        </View>

        <View style={styles.kpiGrid}>
          <View style={[styles.kpiCard, { backgroundColor: '#064e3b' }]}>
            <Text style={styles.kpiEmoji}>💰</Text>
            <Text style={[styles.kpiVal, { color: '#34d399' }]}>₹{kpi?.totalRevenue || 0}</Text>
            <Text style={[styles.kpiLabel, { color: '#a7f3d0' }]}>Monthly Revenue</Text>
          </View>

          <View style={[styles.kpiCard, { backgroundColor: '#7f1d1d' }]}>
            <Text style={styles.kpiEmoji}>⚠️</Text>
            <Text style={[styles.kpiVal, { color: '#f87171' }]}>₹{kpi?.overdueAmount || 0}</Text>
            <Text style={[styles.kpiLabel, { color: '#fca5a5' }]}>Overdue Debts</Text>
          </View>
        </View>

        {/* Administrative Quick Actions */}
        <Text style={styles.sectionTitle}>Operations Shortcuts</Text>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('RetailersList')}
        >
          <View style={styles.rowLeft}>
            <Text style={styles.rowEmoji}>🛡️</Text>
            <View>
              <Text style={styles.rowTitle}>Retailer KYC Queue</Text>
              <Text style={styles.rowDesc}>Verify Udaipur drug licenses and GST numbers</Text>
            </View>
          </View>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('Overdue')}
        >
          <View style={styles.rowLeft}>
            <Text style={styles.rowEmoji}>⚖️</Text>
            <View>
              <Text style={styles.rowTitle}>Overdue Dues Tracker</Text>
              <Text style={styles.rowDesc}>Audit payment term dates and ledger balances</Text>
            </View>
          </View>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('DistributorProfile')}
        >
          <View style={styles.rowLeft}>
            <Text style={styles.rowEmoji}>⚙️</Text>
            <View>
              <Text style={styles.rowTitle}>Wholesaler coverage settings</Text>
              <Text style={styles.rowDesc}>Configure cover pincodes and drug license parameters</Text>
            </View>
          </View>
          <Text style={styles.arrow}>→</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  logoutBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  logoutText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '700',
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  kpiGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  alertCard: {
    borderColor: '#fbbf24',
    backgroundColor: '#3b2505',
  },
  kpiEmoji: {
    fontSize: 22,
    marginBottom: 8,
  },
  kpiVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#ffffff',
  },
  kpiLabel: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#e2e8f0',
    marginTop: 24,
    marginBottom: 12,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rowEmoji: {
    fontSize: 24,
    marginRight: 16,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  rowDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  arrow: {
    fontSize: 18,
    color: '#64748b',
    fontWeight: 'bold',
  },
  center: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
