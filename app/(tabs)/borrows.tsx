import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Pressable,
    TextInput,
    RefreshControl,
    Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
    Plus,
    Search,
    Filter,
    ArrowDownLeft,
    ArrowUpRight,
    X,
} from 'lucide-react-native';
import Colors from '../../constants/Colors';
import BorrowCard from '../../components/cards/BorrowCard';
import EmptyState from '../../components/ui/EmptyState';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useBorrowStore } from '../../stores/borrowStore';

type FilterType = 'ALL' | 'LENT' | 'BORROWED';
type StatusFilter = 'ALL' | 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';

export default function BorrowsScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ filter?: string; status?: string }>();
    const {
        borrows,
        fetchBorrows,
        isLoading,
        filter,
        statusFilter,
        searchQuery,
        setFilter,
        setStatusFilter,
        setSearchQuery,
        getFilteredBorrows,
    } = useBorrowStore();

    const [refreshing, setRefreshing] = useState(false);
    const [showFilters, setShowFilters] = useState(false);

    useFocusEffect(
        useCallback(() => {
            fetchBorrows();

            // Handle URL params
            if (params.filter === 'LENT' || params.filter === 'BORROWED') {
                setFilter(params.filter);
            }
            if (params.status) {
                setStatusFilter(params.status as StatusFilter);
            }
        }, [params.filter, params.status])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchBorrows();
        setRefreshing(false);
    };

    const filteredBorrows = getFilteredBorrows();

    const FilterChip = ({
        label,
        active,
        onPress,
        color,
    }: {
        label: string;
        active: boolean;
        onPress: () => void;
        color?: string;
    }) => (
        <Pressable
            onPress={onPress}
            style={[
                styles.filterChip,
                active && { backgroundColor: color || Colors.primary[500] },
            ]}
        >
            <Text
                style={[
                    styles.filterChipText,
                    active && { color: Colors.white },
                ]}
            >
                {label}
            </Text>
        </Pressable>
    );

    const renderHeader = () => (
        <View style={styles.headerContainer}>
            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <Search size={20} color={Colors.surface[400]} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search by name..."
                    placeholderTextColor={Colors.surface[400]}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
                {searchQuery ? (
                    <Pressable onPress={() => setSearchQuery('')}>
                        <X size={20} color={Colors.surface[400]} />
                    </Pressable>
                ) : null}
            </View>

            {/* Type Filter Tabs */}
            <View style={styles.tabContainer}>
                <Pressable
                    style={[styles.tab, filter === 'ALL' && styles.tabActive]}
                    onPress={() => setFilter('ALL')}
                >
                    <Text style={[styles.tabText, filter === 'ALL' && styles.tabTextActive]}>
                        All
                    </Text>
                </Pressable>
                <Pressable
                    style={[styles.tab, filter === 'LENT' && styles.tabActiveLent]}
                    onPress={() => setFilter('LENT')}
                >
                    <ArrowUpRight
                        size={16}
                        color={filter === 'LENT' ? Colors.white : Colors.success[500]}
                    />
                    <Text
                        style={[
                            styles.tabText,
                            { color: filter === 'LENT' ? Colors.white : Colors.success[500] },
                        ]}
                    >
                        Lent
                    </Text>
                </Pressable>
                <Pressable
                    style={[styles.tab, filter === 'BORROWED' && styles.tabActiveBorrowed]}
                    onPress={() => setFilter('BORROWED')}
                >
                    <ArrowDownLeft
                        size={16}
                        color={filter === 'BORROWED' ? Colors.white : Colors.danger[500]}
                    />
                    <Text
                        style={[
                            styles.tabText,
                            { color: filter === 'BORROWED' ? Colors.white : Colors.danger[500] },
                        ]}
                    >
                        Borrowed
                    </Text>
                </Pressable>
            </View>

            {/* Status Filters */}
            <View style={styles.statusFilters}>
                <FilterChip
                    label="All"
                    active={statusFilter === 'ALL'}
                    onPress={() => setStatusFilter('ALL')}
                />
                <FilterChip
                    label="Pending"
                    active={statusFilter === 'PENDING'}
                    onPress={() => setStatusFilter('PENDING')}
                    color={Colors.warning[500]}
                />
                <FilterChip
                    label="Partial"
                    active={statusFilter === 'PARTIAL'}
                    onPress={() => setStatusFilter('PARTIAL')}
                    color={Colors.primary[500]}
                />
                <FilterChip
                    label="Paid"
                    active={statusFilter === 'PAID'}
                    onPress={() => setStatusFilter('PAID')}
                    color={Colors.success[500]}
                />
                <FilterChip
                    label="Overdue"
                    active={statusFilter === 'OVERDUE'}
                    onPress={() => setStatusFilter('OVERDUE')}
                    color={Colors.danger[500]}
                />
            </View>

            {/* Results count */}
            <Text style={styles.resultsCount}>
                {filteredBorrows.length} {filteredBorrows.length === 1 ? 'record' : 'records'}
            </Text>
        </View>
    );

    const insets = useSafeAreaInsets();

    return (
        <View style={styles.container}>
            {/* Header */}
            <LinearGradient
                colors={[Colors.primary[500], Colors.primary[600]]}
                style={[styles.header, { paddingTop: insets.top + 16 }]}
            >
                <Text style={styles.headerTitle}>Borrows</Text>
                <Text style={styles.headerSubtitle}>
                    Manage your lending and borrowing
                </Text>
            </LinearGradient>

            {isLoading && !refreshing ? (
                <ListSkeleton count={5} />
            ) : (
                <FlatList
                    data={filteredBorrows}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={({ item }) => (
                        <BorrowCard
                            borrow={item}
                            onPress={() => router.push(`/borrow/${item.id}`)}
                        />
                    )}
                    ListHeaderComponent={renderHeader}
                    ListEmptyComponent={
                        <EmptyState
                            title="No Records Found"
                            message={
                                searchQuery || statusFilter !== 'ALL'
                                    ? "Try adjusting your filters"
                                    : "Start by adding a borrow or loan"
                            }
                            icon={<ArrowUpRight size={64} color={Colors.surface[300]} />}
                        />
                    }
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* FAB */}
            <Pressable style={styles.fab} onPress={() => router.push('/borrow/add')}>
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

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.surface[50],
    },
    header: {
        paddingTop: 16,
        paddingBottom: 20,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: '800',
        color: Colors.white,
        marginBottom: 4,
    },
    headerSubtitle: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    headerContainer: {
        paddingTop: 16,
        paddingBottom: 8,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        borderRadius: 14,
        paddingHorizontal: 16,
        marginHorizontal: 16,
        height: 48,
        elevation: 2,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
    },
    searchInput: {
        flex: 1,
        marginLeft: 12,
        fontSize: 16,
        color: Colors.surface[900],
    },
    tabContainer: {
        flexDirection: 'row',
        marginTop: 16,
        marginHorizontal: 16,
        backgroundColor: Colors.surface[100],
        borderRadius: 12,
        padding: 4,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        gap: 6,
    },
    tabActive: {
        backgroundColor: Colors.primary[500],
    },
    tabActiveLent: {
        backgroundColor: Colors.success[500],
    },
    tabActiveBorrowed: {
        backgroundColor: Colors.danger[500],
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[600],
    },
    tabTextActive: {
        color: Colors.white,
    },
    statusFilters: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginTop: 16,
        gap: 8,
        flexWrap: 'wrap',
    },
    filterChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.surface[200],
    },
    filterChipText: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.surface[600],
    },
    resultsCount: {
        fontSize: 13,
        color: Colors.surface[500],
        marginTop: 16,
        marginLeft: 20,
    },
    listContent: {
        paddingBottom: 120,
    },
    fab: {
        position: 'absolute',
        bottom: Platform.OS === 'ios' ? 90 : 70,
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
