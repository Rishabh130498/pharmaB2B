import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { apiService } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { useAdminStore } from '../../store/adminStore';

export default function DashboardScreen({ navigation }: any) {
  const { logout } = useAuthStore();
  const { setPendingKycCount } = useAdminStore();
  
  const [kpi, setKpi] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchKpis = async () => {
    setError(null);
    try {
      const response = await apiService.get('/admin/dashboard');
      if (response.data?.success && response.data?.data) {
        const data = response.data.data;
        setKpi(data);
        setPendingKycCount(data.pendingVerifications || 0);
      } else {
        setError('Failed to fetch dashboard metrics.');
      }
    } catch (err: any) {
      setError(err?.message || 'Connection error.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchKpis();
    });
    return unsubscribe;
  }, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchKpis();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c2185b" />
          <Text style={styles.loadingText}>Compiling operations data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.center}>
          <Text style={styles.errorTitle}>⚠️ Operations Outage</Text>
          <Text style={styles.errorSub}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => { setLoading(true); fetchKpis(); }}>
            <Text style={styles.retryText}>Retry Link</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const kpisList = [
    {
      key: 'retailers',
      title: 'Total Retailers',
      value: kpi?.totalRetailers ?? 0,
      icon: '🏢',
      trend: '↑ +8% this month',
      trendColor: '#10b981',
      action: () => navigation.navigate('RetailersList', { initialFilter: 'ALL' }),
    },
    {
      key: 'pending',
      title: 'Pending KYC',
      value: kpi?.pendingVerifications ?? 0,
      icon: '📋',
      trend: (kpi?.pendingVerifications ?? 0) > 0 ? 'Action Required' : 'All Clear',
      trendColor: (kpi?.pendingVerifications ?? 0) > 0 ? '#ef4444' : '#10b981',
      badge: (kpi?.pendingVerifications ?? 0) > 0,
      action: () => navigation.navigate('RetailersList', { initialFilter: 'PENDING' }),
    },
    {
      key: 'today_orders',
      title: "Today's Orders",
      value: kpi?.todayOrders ?? 0,
      icon: '📥',
      trend: '↑ +15% vs yesterday',
      trendColor: '#10b981',
      action: () => navigation.navigate('OrdersTab', { screen: 'AdminOrders' }),
    },
    {
      key: 'active_orders',
      title: 'Active Orders',
      value: kpi?.activeOrders ?? 0,
      icon: '⚡',
      trend: 'Fulfillment queue',
      trendColor: '#38bdf8',
      action: () => navigation.navigate('OrdersTab', { screen: 'AdminOrders' }),
    },
    {
      key: 'revenue',
      title: 'Monthly Revenue',
      value: `₹${(kpi?.totalRevenue ?? 0).toLocaleString('en-IN')}`,
      icon: '💰',
      trend: 'Target: ₹5L',
      trendColor: '#a7f3d0',
      action: () => navigation.navigate('CreditTab', { screen: 'LedgerAudit' }),
    },
    {
      key: 'overdue',
      title: 'Overdue Dues',
      value: `₹${(kpi?.overdueAmount ?? 0).toLocaleString('en-IN')}`,
      icon: '⚠️',
      trend: (kpi?.overdueAmount ?? 0) > 0 ? 'Risk Highlighted' : 'No Risk',
      trendColor: (kpi?.overdueAmount ?? 0) > 0 ? '#ef4444' : '#10b981',
      badgeColor: '#7f1d1d',
      alert: (kpi?.overdueAmount ?? 0) > 0,
      action: () => navigation.navigate('CreditTab', { screen: 'Overdue' }),
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Capsulit Terminal</Text>
          <Text style={styles.subtitle}>Administrative Operations Hub</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#c2185b" colors={['#c2185b']} />}
      >
        <Text style={styles.sectionTitle}>Key Performance Indicators</Text>
        
        {/* Horizontal Scroll of KPI Cards */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
          contentContainerStyle={styles.horizontalContent}
        >
          {kpisList.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.kpiCard,
                item.alert && styles.kpiAlertCard,
                item.badge && styles.kpiBadgeCard,
              ]}
              onPress={item.action}
              activeOpacity={0.8}
            >
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiIcon}>{item.icon}</Text>
                {item.badge && <View style={styles.redDot} />}
              </View>
              <Text style={styles.kpiVal} numberOfLines={1}>{item.value}</Text>
              <Text style={styles.kpiLabel}>{item.title}</Text>
              <Text style={[styles.kpiTrend, { color: item.trendColor }]}>{item.trend}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Shortcuts / Detailed Directories */}
        <Text style={styles.sectionTitle}>Administrative Functions</Text>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('RetailersList', { initialFilter: 'ALL' })}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: '#db2777' }]}>
              <Text style={styles.rowIcon}>📋</Text>
            </View>
            <View style={styles.rowDetails}>
              <Text style={styles.rowTitle}>Retailer Directory</Text>
              <Text style={styles.rowDesc}>Verify Udaipur drug licenses & onboarding files</Text>
            </View>
          </View>
          <View style={styles.arrowContainer}>
            {kpi?.pendingVerifications > 0 && (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingBadgeText}>{kpi.pendingVerifications} NEW</Text>
              </View>
            )}
            <Text style={styles.arrow}>→</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('OrdersTab', { screen: 'AdminOrders' })}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: '#2563eb' }]}>
              <Text style={styles.rowIcon}>📦</Text>
            </View>
            <View style={styles.rowDetails}>
              <Text style={styles.rowTitle}>Order Auditing Desk</Text>
              <Text style={styles.rowDesc}>Track placed, packed, and delivered shipments</Text>
            </View>
          </View>
          <View style={styles.arrowContainer}>
            <Text style={styles.arrow}>→</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('CreditTab', { screen: 'LedgerAudit' })}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: '#059669' }]}>
              <Text style={styles.rowIcon}>⚖️</Text>
            </View>
            <View style={styles.rowDetails}>
              <Text style={styles.rowTitle}>Ledgers Registry</Text>
              <Text style={styles.rowDesc}>Monitor outstanding balances and limits</Text>
            </View>
          </View>
          <View style={styles.arrowContainer}>
            <Text style={styles.arrow}>→</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('CreditTab', { screen: 'Overdue' })}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: '#dc2626' }]}>
              <Text style={styles.rowIcon}>⚠️</Text>
            </View>
            <View style={styles.rowDetails}>
              <Text style={styles.rowTitle}>Overdue Dues Tracker</Text>
              <Text style={styles.rowDesc}>Calculate credit risk & send reminders</Text>
            </View>
          </View>
          <View style={styles.arrowContainer}>
            {kpi?.overdueAmount > 0 && (
              <View style={[styles.pendingBadge, { backgroundColor: '#7f1d1d' }]}>
                <Text style={styles.pendingBadgeText}>RISK</Text>
              </View>
            )}
            <Text style={styles.arrow}>→</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('DistributorTab', { screen: 'DistributorProfile' })}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: '#7c3aed' }]}>
              <Text style={styles.rowIcon}>🏢</Text>
            </View>
            <View style={styles.rowDetails}>
              <Text style={styles.rowTitle}>Distributor Configuration</Text>
              <Text style={styles.rowDesc}>Update covers, address, and credentials</Text>
            </View>
          </View>
          <View style={styles.arrowContainer}>
            <Text style={styles.arrow}>→</Text>
          </View>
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
    backgroundColor: '#0f172a',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  logoutBtn: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutText: {
    color: '#f87171',
    fontSize: 12,
    fontWeight: '700',
  },
  scroll: {
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 24,
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  horizontalScroll: {
    paddingLeft: 20,
  },
  horizontalContent: {
    paddingRight: 40,
  },
  kpiCard: {
    width: 140,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  kpiAlertCard: {
    borderColor: '#ef4444',
    backgroundColor: '#450a0a',
  },
  kpiBadgeCard: {
    borderColor: '#c2185b',
    backgroundColor: '#3b0712',
  },
  kpiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  kpiIcon: {
    fontSize: 20,
  },
  redDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  kpiVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
  },
  kpiLabel: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
    marginTop: 4,
  },
  kpiTrend: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 8,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  rowIcon: {
    fontSize: 18,
  },
  rowDetails: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  rowDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    lineHeight: 16,
  },
  arrowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingBadge: {
    backgroundColor: '#c2185b',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 10,
  },
  pendingBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
  arrow: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: 'bold',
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
    fontWeight: '500',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ef4444',
  },
  errorSub: {
    color: '#64748b',
    marginTop: 4,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  retryBtn: {
    backgroundColor: '#c2185b',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  retryText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
