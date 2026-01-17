import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

import {
  Plus,
  Clock,
  AlertCircle,
  TrendingUp,
  Users,
  ArrowRight,
  Bell,
} from 'lucide-react-native';
import Colors from '../../constants/Colors';
import SummaryCard from '../../components/cards/SummaryCard';
import QuickStatCard from '../../components/cards/QuickStatCard';
import BorrowCard from '../../components/cards/BorrowCard';
import EmptyState from '../../components/ui/EmptyState';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useBorrowStore } from '../../stores/borrowStore';
import { getFinancialSummary, getPendingBorrowsCount, getOverdueBorrows } from '../../services/database/queries';
import { formatCurrency } from '../../utils/formatters';

interface DashboardStats {
  totalLent: number;
  totalBorrowed: number;
  pendingLent: number;
  pendingBorrowed: number;
  netBalance: number;
  pendingCount: { borrowed: number; lent: number };
  overdueCount: number;
}

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { borrows, fetchBorrows, isLoading } = useBorrowStore();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    totalLent: 0,
    totalBorrowed: 0,
    pendingLent: 0,
    pendingBorrowed: 0,
    netBalance: 0,
    pendingCount: { borrowed: 0, lent: 0 },
    overdueCount: 0,
  });

  const loadData = async () => {
    try {
      await fetchBorrows();
      const summary = await getFinancialSummary();
      const pendingCount = await getPendingBorrowsCount();
      const overdue = await getOverdueBorrows();

      setStats({
        totalLent: summary.total_lent,
        totalBorrowed: summary.total_borrowed,
        pendingLent: summary.total_lent_pending,
        pendingBorrowed: summary.total_borrowed_pending,
        netBalance: summary.net_balance,
        pendingCount,
        overdueCount: overdue.length,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const recentBorrows = borrows.slice(0, 3);
  const totalPending = stats.pendingCount.borrowed + stats.pendingCount.lent;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {/* Header */}
      <LinearGradient
        colors={[Colors.primary[500], Colors.primary[600]]}
        style={[styles.header, { paddingTop: insets.top + 20 }]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>Hello! 👋</Text>
            <Text style={styles.headerTitle}>Your Dashboard</Text>
          </View>
          <Pressable style={styles.notificationButton}>
            <Bell size={22} color={Colors.white} />
            {stats.overdueCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {stats.overdueCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Summary Cards */}
        <View style={styles.summarySection}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryCardWrapper}>
              <SummaryCard
                title="Total Lent"
                amount={stats.totalLent}
                type="lent"
                subtitle={`Pending: ₹${stats.pendingLent.toLocaleString('en-IN')}`}
                onPress={() => router.push('/(tabs)/borrows?filter=LENT')}
              />
            </View>
            <View style={styles.summaryCardWrapper}>
              <SummaryCard
                title="Total Borrowed"
                amount={stats.totalBorrowed}
                type="borrowed"
                subtitle={`Pending: ₹${stats.pendingBorrowed.toLocaleString('en-IN')}`}
                onPress={() => router.push('/(tabs)/borrows?filter=BORROWED')}
              />
            </View>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Overview</Text>
          <View style={styles.statsGrid}>
            <QuickStatCard
              title="Pending"
              value={totalPending}
              icon={<Clock />}
              color={Colors.warning[500]}
              onPress={() => router.push('/(tabs)/borrows?status=PENDING')}
            />
            <QuickStatCard
              title="Overdue"
              value={stats.overdueCount}
              icon={<AlertCircle />}
              color={Colors.danger[500]}
              onPress={() => router.push('/(tabs)/borrows?status=OVERDUE')}
            />
          </View>
          <View style={[styles.statsGrid, { marginTop: 12 }]}>
            <QuickStatCard
              title="Net Balance"
              value={formatCurrency(stats.netBalance)}
              icon={<TrendingUp />}
              color={stats.netBalance >= 0 ? Colors.success[500] : Colors.danger[500]}
            />
            <QuickStatCard
              title="People"
              value={new Set(borrows.map(b => b.person_name)).size}
              icon={<Users />}
              color={Colors.primary[500]}
            />
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            {borrows.length > 0 && (
              <Pressable
                onPress={() => router.push('/(tabs)/borrows')}
                style={styles.viewAllButton}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <ArrowRight size={16} color={Colors.primary[500]} />
              </Pressable>
            )}
          </View>

          {isLoading ? (
            <ListSkeleton count={3} />
          ) : recentBorrows.length > 0 ? (
            recentBorrows.map((borrow) => (
              <BorrowCard
                key={borrow.id}
                borrow={borrow}
                onPress={() => router.push(`/borrow/${borrow.id}`)}
              />
            ))
          ) : (
            <EmptyState
              title="No Transactions Yet"
              message="Start by adding a borrow or lend transaction"
              icon={<HandCoins size={64} color={Colors.surface[300]} />}
            />
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/borrow/add')}
      >
        <LinearGradient
          colors={[Colors.primary[500], Colors.primary[600]]}
          style={styles.fabGradient}
        >
          <Plus size={28} color={Colors.white} strokeWidth={2.5} />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const HandCoins = ({ size, color }: { size: number; color: string }) => {
  const Lucide = require('lucide-react-native');
  const Icon = Lucide.HandCoins || Lucide.Wallet; // Fallback to Wallet if HandCoins is missing
  return <Icon size={size} color={color} />;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface[50],
  },
  header: {
    paddingTop: 16,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.white,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: Colors.danger[500],
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
  },
  summarySection: {
    paddingHorizontal: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  summaryCardWrapper: {
    flex: 1,
  },
  section: {
    marginTop: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.surface[900],
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 14,
    color: Colors.primary[500],
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    elevation: 8,
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  fabGradient: {
    width: 60,
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
