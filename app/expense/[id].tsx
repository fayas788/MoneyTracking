import React, { useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
    ArrowLeft,
    Calendar,
    Trash2,
    Edit3,
    FileText,
    Repeat,
    Receipt,
} from 'lucide-react-native';
import Colors from '../../constants/Colors';
import { useExpenseStore } from '../../stores/expenseStore';
import AmountDisplay from '../../components/ui/AmountDisplay';
import { formatDate } from '../../utils/formatters';

export default function ExpenseDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { currentExpense, fetchExpenseById, deleteExpense, isLoading } = useExpenseStore();

    useFocusEffect(
        useCallback(() => {
            if (id) {
                fetchExpenseById(parseInt(id));
            }
        }, [id])
    );

    const handleDelete = () => {
        Alert.alert(
            'Delete Expense',
            'Are you sure you want to delete this expense? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteExpense(parseInt(id!));
                            router.back();
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete expense');
                        }
                    },
                },
            ]
        );
    };

    if (!currentExpense) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Loading...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header */}
            <LinearGradient
                colors={[Colors.warning[500], Colors.warning[600]]}
                style={[styles.header, { paddingTop: insets.top }]}
            >
                <View style={styles.headerTop}>
                    <Pressable onPress={() => router.back()} style={styles.backButton}>
                        <ArrowLeft size={24} color={Colors.white} />
                    </Pressable>
                    <View style={styles.headerActions}>
                        <Pressable style={styles.headerActionButton}>
                            <Edit3 size={20} color={Colors.white} />
                        </Pressable>
                        <Pressable style={styles.headerActionButton} onPress={handleDelete}>
                            <Trash2 size={20} color={Colors.white} />
                        </Pressable>
                    </View>
                </View>

                <View style={styles.amountSection}>
                    <Text style={styles.amountLabel}>Amount Spent</Text>
                    <Text style={styles.amount}>₹{currentExpense.amount.toLocaleString('en-IN')}</Text>
                </View>
            </LinearGradient>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* Details Card */}
                <View style={styles.detailsCard}>
                    {/* Category */}
                    <View style={styles.detailRow}>
                        <View
                            style={[
                                styles.categoryIcon,
                                { backgroundColor: (currentExpense.category_color || Colors.surface[500]) + '20' },
                            ]}
                        >
                            <View
                                style={[
                                    styles.categoryDot,
                                    { backgroundColor: currentExpense.category_color || Colors.surface[500] },
                                ]}
                            />
                        </View>
                        <View style={styles.detailInfo}>
                            <Text style={styles.detailLabel}>Category</Text>
                            <Text style={styles.detailValue}>
                                {currentExpense.category_name || 'Uncategorized'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    {/* Date */}
                    <View style={styles.detailRow}>
                        <View style={styles.detailIcon}>
                            <Calendar size={20} color={Colors.surface[500]} />
                        </View>
                        <View style={styles.detailInfo}>
                            <Text style={styles.detailLabel}>Date</Text>
                            <Text style={styles.detailValue}>
                                {formatDate(currentExpense.expense_date, 'EEEE, dd MMMM yyyy')}
                            </Text>
                        </View>
                    </View>

                    {/* Description */}
                    {currentExpense.description && (
                        <>
                            <View style={styles.divider} />
                            <View style={styles.detailRow}>
                                <View style={styles.detailIcon}>
                                    <FileText size={20} color={Colors.surface[500]} />
                                </View>
                                <View style={styles.detailInfo}>
                                    <Text style={styles.detailLabel}>Description</Text>
                                    <Text style={styles.detailValue}>{currentExpense.description}</Text>
                                </View>
                            </View>
                        </>
                    )}

                    {/* Recurring */}
                    {currentExpense.is_recurring === 1 && (
                        <>
                            <View style={styles.divider} />
                            <View style={styles.detailRow}>
                                <View style={[styles.detailIcon, { backgroundColor: Colors.primary[50] }]}>
                                    <Repeat size={20} color={Colors.primary[500]} />
                                </View>
                                <View style={styles.detailInfo}>
                                    <Text style={styles.detailLabel}>Recurring</Text>
                                    <Text style={styles.detailValue}>
                                        {(currentExpense.recurring_type?.charAt(0) || '') +
                                            (currentExpense.recurring_type?.slice(1).toLowerCase() || '')}
                                    </Text>
                                </View>
                            </View>
                        </>
                    )}
                </View>

                {/* Receipt Section */}
                {currentExpense.photo_uri && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Receipt</Text>
                        <View style={styles.receiptCard}>
                            <Receipt size={40} color={Colors.surface[300]} />
                            <Text style={styles.receiptText}>Receipt Attached</Text>
                        </View>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.surface[50],
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 16,
        color: Colors.surface[500],
    },
    header: {
        paddingTop: 8,
        paddingBottom: 32,
        paddingHorizontal: 16,
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerActions: {
        flexDirection: 'row',
        gap: 8,
    },
    headerActionButton: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    amountSection: {
        alignItems: 'center',
    },
    amountLabel: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        marginBottom: 8,
    },
    amount: {
        fontSize: 42,
        fontWeight: '800',
        color: Colors.white,
        letterSpacing: -1,
    },
    scrollView: {
        flex: 1,
    },
    detailsCard: {
        backgroundColor: Colors.white,
        margin: 16,
        borderRadius: 20,
        padding: 8,
        elevation: 2,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    categoryIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    categoryDot: {
        width: 20,
        height: 20,
        borderRadius: 10,
    },
    detailIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: Colors.surface[50],
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailInfo: {
        flex: 1,
        marginLeft: 16,
    },
    detailLabel: {
        fontSize: 13,
        color: Colors.surface[500],
        marginBottom: 4,
    },
    detailValue: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.surface[900],
    },
    divider: {
        height: 1,
        backgroundColor: Colors.surface[100],
        marginLeft: 80,
    },
    section: {
        marginTop: 8,
        paddingHorizontal: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.surface[900],
        marginBottom: 12,
    },
    receiptCard: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 32,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: Colors.surface[100],
        borderStyle: 'dashed',
    },
    receiptText: {
        fontSize: 14,
        color: Colors.surface[500],
        marginTop: 12,
    },
});
