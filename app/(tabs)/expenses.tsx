import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Pressable,
    RefreshControl,
    ScrollView,
    Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus, Calendar, TrendingDown, Wallet } from 'lucide-react-native';
import Colors from '../../constants/Colors';
import ExpenseCard from '../../components/cards/ExpenseCard';
import EmptyState from '../../components/ui/EmptyState';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useExpenseStore } from '../../stores/expenseStore';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function ExpensesScreen() {
    const router = useRouter();
    const {
        expenses,
        categories,
        fetchExpenses,
        fetchCategories,
        isLoading,
        selectedCategory,
        setSelectedCategory,
        getFilteredExpenses,
        getTotalExpenses,
        getExpensesByCategory,
    } = useExpenseStore();

    const [refreshing, setRefreshing] = useState(false);

    useFocusEffect(
        useCallback(() => {
            fetchExpenses();
            fetchCategories();
        }, [])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchExpenses();
        await fetchCategories();
        setRefreshing(false);
    };

    const filteredExpenses = getFilteredExpenses();
    const totalExpenses = getTotalExpenses();
    const expensesByCategory = getExpensesByCategory();

    // Get current month expenses
    const currentMonth = new Date().toISOString().slice(0, 7);
    const currentMonthExpenses = expenses.filter(
        (e) => e.expense_date.startsWith(currentMonth)
    );
    const currentMonthTotal = currentMonthExpenses.reduce(
        (sum, e) => sum + e.amount,
        0
    );

    const CategoryChip = ({
        category,
        active,
        onPress,
    }: {
        category: { id: number; name: string; color: string };
        active: boolean;
        onPress: () => void;
    }) => (
        <Pressable
            onPress={onPress}
            style={[
                styles.categoryChip,
                active && { backgroundColor: category.color },
            ]}
        >
            <View
                style={[
                    styles.categoryDot,
                    { backgroundColor: active ? Colors.white : category.color },
                ]}
            />
            <Text
                style={[
                    styles.categoryChipText,
                    active && { color: Colors.white },
                ]}
                numberOfLines={1}
            >
                {category.name}
            </Text>
        </Pressable>
    );

    const renderHeader = () => (
        <View style={styles.headerContainer}>
            {/* Monthly Summary */}
            <View style={styles.summaryCard}>
                <View style={styles.summaryHeader}>
                    <View style={styles.summaryIconContainer}>
                        <Wallet size={20} color={Colors.warning[500]} />
                    </View>
                    <View>
                        <Text style={styles.summaryLabel}>This Month</Text>
                        <Text style={styles.summaryDate}>
                            {formatDate(new Date().toISOString(), 'MMMM yyyy')}
                        </Text>
                    </View>
                </View>
                <Text style={styles.summaryAmount}>
                    {formatCurrency(currentMonthTotal)}
                </Text>
                <Text style={styles.summarySubtext}>
                    {currentMonthExpenses.length} transactions
                </Text>
            </View>

            {/* Category Breakdown Mini Chart */}
            {expensesByCategory.length > 0 && (
                <View style={styles.breakdownCard}>
                    <Text style={styles.breakdownTitle}>Category Breakdown</Text>
                    <View style={styles.breakdownBars}>
                        {expensesByCategory.slice(0, 4).map((item, index) => (
                            <View key={index} style={styles.breakdownItem}>
                                <View style={styles.breakdownInfo}>
                                    <View
                                        style={[styles.breakdownDot, { backgroundColor: item.color }]}
                                    />
                                    <Text style={styles.breakdownCategory} numberOfLines={1}>
                                        {item.category}
                                    </Text>
                                </View>
                                <Text style={styles.breakdownAmount}>
                                    {formatCurrency(item.total)}
                                </Text>
                                <View style={styles.breakdownBarTrack}>
                                    <View
                                        style={[
                                            styles.breakdownBarFill,
                                            {
                                                width: `${(item.total / totalExpenses) * 100}%`,
                                                backgroundColor: item.color,
                                            },
                                        ]}
                                    />
                                </View>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Category Filter */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoriesContainer}
            >
                <Pressable
                    onPress={() => setSelectedCategory(null)}
                    style={[
                        styles.categoryChip,
                        !selectedCategory && { backgroundColor: Colors.primary[500] },
                    ]}
                >
                    <Text
                        style={[
                            styles.categoryChipText,
                            !selectedCategory && { color: Colors.white },
                        ]}
                    >
                        All
                    </Text>
                </Pressable>
                {categories.map((category) => (
                    <CategoryChip
                        key={category.id}
                        category={category}
                        active={selectedCategory === category.id}
                        onPress={() =>
                            setSelectedCategory(
                                selectedCategory === category.id ? null : category.id
                            )
                        }
                    />
                ))}
            </ScrollView>

            <Text style={styles.resultsCount}>
                {filteredExpenses.length} expenses
            </Text>
        </View>
    );

    const insets = useSafeAreaInsets();

    return (
        <View style={styles.container}>
            {/* Header */}
            <LinearGradient
                colors={[Colors.warning[500], Colors.warning[600]]}
                style={[styles.header, { paddingTop: insets.top + 16 }]}
            >
                <Text style={styles.headerTitle}>Expenses</Text>
                <Text style={styles.headerSubtitle}>Track your spending</Text>
            </LinearGradient>

            {isLoading && !refreshing ? (
                <ListSkeleton count={5} />
            ) : (
                <FlatList
                    data={filteredExpenses}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={({ item }) => (
                        <ExpenseCard
                            expense={item}
                            onPress={() => router.push(`/expense/${item.id}`)}
                        />
                    )}
                    ListHeaderComponent={renderHeader}
                    ListEmptyComponent={
                        <EmptyState
                            title="No Expenses Found"
                            message={
                                selectedCategory
                                    ? 'No expenses in this category'
                                    : 'Start tracking your expenses'
                            }
                            icon={<TrendingDown size={64} color={Colors.surface[300]} />}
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
            <Pressable style={styles.fab} onPress={() => router.push('/expense/add')}>
                <LinearGradient
                    colors={[Colors.warning[500], Colors.warning[600]]}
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
    summaryCard: {
        backgroundColor: Colors.white,
        marginHorizontal: 16,
        borderRadius: 20,
        padding: 20,
        elevation: 2,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
    },
    summaryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    summaryIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: Colors.warning[50],
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    summaryLabel: {
        fontSize: 14,
        color: Colors.surface[500],
    },
    summaryDate: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.surface[900],
    },
    summaryAmount: {
        fontSize: 36,
        fontWeight: '800',
        color: Colors.surface[900],
        letterSpacing: -1,
    },
    summarySubtext: {
        fontSize: 14,
        color: Colors.surface[500],
        marginTop: 4,
    },
    breakdownCard: {
        backgroundColor: Colors.white,
        marginHorizontal: 16,
        marginTop: 12,
        borderRadius: 16,
        padding: 16,
        elevation: 1,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
    },
    breakdownTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[700],
        marginBottom: 12,
    },
    breakdownBars: {
        gap: 10,
    },
    breakdownItem: {
        gap: 4,
    },
    breakdownInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    breakdownDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    breakdownCategory: {
        fontSize: 13,
        color: Colors.surface[600],
        flex: 1,
    },
    breakdownAmount: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.surface[900],
        position: 'absolute',
        right: 0,
    },
    breakdownBarTrack: {
        height: 4,
        backgroundColor: Colors.surface[100],
        borderRadius: 2,
        overflow: 'hidden',
    },
    breakdownBarFill: {
        height: '100%',
        borderRadius: 2,
    },
    categoriesContainer: {
        paddingHorizontal: 16,
        paddingTop: 16,
        gap: 8,
    },
    categoryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.surface[200],
        marginRight: 8,
        gap: 6,
    },
    categoryDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    categoryChipText: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.surface[600],
        maxWidth: 100,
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
        bottom: Platform.OS === 'ios' ? 120 : 100,
        right: 20,
        elevation: 8,
        shadowColor: Colors.warning[500],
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
