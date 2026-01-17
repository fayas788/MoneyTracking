import React, { useCallback, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useAlert } from '../../context/AlertContext';
import {
    TrendingUp,
    TrendingDown,
    Calendar,
    Download,
    PieChart,
    BarChart3,
} from 'lucide-react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { PieChart as PieChartKit, BarChart } from 'react-native-chart-kit';
import Colors from '../../constants/Colors';
import {
    getFinancialSummary,
    getMonthlyExpensesSummary,
    getExpensesTrend,
    getBorrowsTrend,
    getBorrowsByType,
    getDailyExpensesSummary,
} from '../../services/database/queries';
import { formatCurrency } from '../../utils/formatters';

const screenWidth = Dimensions.get('window').width;

interface Summary {
    totalLent: number;
    totalBorrowed: number;
    pendingLent: number;
    pendingBorrowed: number;
    totalExpenses: number;
    netBalance: number;
}

export default function ReportsScreen() {
    const insets = useSafeAreaInsets();
    const { showAlert } = useAlert();
    const [summary, setSummary] = useState<Summary>({
        totalLent: 0,
        totalBorrowed: 0,
        pendingLent: 0,
        pendingBorrowed: 0,
        totalExpenses: 0,
        netBalance: 0,
    });
    const [categoryData, setCategoryData] = useState<
        { name: string; amount: number; color: string; legendFontColor: string }[]
    >([]);
    const [monthlyExpenses, setMonthlyExpenses] = useState<{ category: string; total: number; color: string }[]>([]);
    const [trendData, setTrendData] = useState<{ labels: string[]; data: number[] }>({
        labels: [],
        data: [],
    });
    const [borrowTrendData, setBorrowTrendData] = useState<{ labels: string[]; lent: number[]; borrowed: number[] }>({
        labels: [],
        lent: [],
        borrowed: [],
    });
    const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year' | 'daily'>('month');
    const [dailyExpenses, setDailyExpenses] = useState<{ day: string; total: number }[]>([]);

    const loadData = async () => {
        try {
            const financialSummary = await getFinancialSummary();
            setSummary({
                totalLent: financialSummary.total_lent,
                totalBorrowed: financialSummary.total_borrowed,
                pendingLent: financialSummary.total_lent_pending,
                pendingBorrowed: financialSummary.total_borrowed_pending,
                totalExpenses: financialSummary.total_expenses,
                netBalance: financialSummary.net_balance,
            });

            // Get current month expense breakdown
            const now = new Date();
            const expensesData = await getMonthlyExpensesSummary(
                now.getFullYear(),
                now.getMonth() + 1
            );
            setMonthlyExpenses(expensesData);

            const pieData = expensesData.slice(0, 5).map((item) => ({
                name: item.category,
                amount: item.total,
                color: item.color,
                legendFontColor: Colors.surface[600],
            }));
            setCategoryData(pieData);

            // Get expense trend
            const trend = await getExpensesTrend();
            const labels = trend.map((t) => t.month.slice(5)); // Get MM part
            const data = trend.map((t) => t.total);
            setTrendData({ labels, data });

            // Get borrow/lend trend
            const borrowTrend = await getBorrowsTrend();
            // Process borrow trend data
            const months = [...new Set(borrowTrend.map(b => b.month.slice(5)))].sort();
            const lentData = months.map(m => {
                const item = borrowTrend.find(b => b.month.slice(5) === m && b.type === 'LENT');
                return item ? item.total : 0;
            });
            const borrowedData = months.map(m => {
                const item = borrowTrend.find(b => b.month.slice(5) === m && b.type === 'BORROWED');
                return item ? item.total : 0;
            });

            setBorrowTrendData({
                labels: months,
                lent: lentData,
                borrowed: borrowedData,
            });

            // Get daily expenses
            const dailyData = await getDailyExpensesSummary(now.getFullYear(), now.getMonth() + 1);
            setDailyExpenses(dailyData);

        } catch (error) {
            console.error('Error loading report data:', error);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const StatCard = ({
        title,
        value,
        icon,
        gradientColors,
        trend,
    }: {
        title: string;
        value: string;
        icon: React.ReactNode;
        gradientColors: readonly [string, string, ...string[]];
        trend?: 'up' | 'down';
    }) => (
        <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.statCard}
        >
            <View style={styles.statIconContainer}>
                {icon}
            </View>
            <Text style={styles.statValueLight}>{value}</Text>
            <Text style={styles.statTitleLight}>{title}</Text>
            {trend && (
                <View style={styles.trendBadge}>
                    {trend === 'up' ? (
                        <TrendingUp size={12} color={Colors.white} />
                    ) : (
                        <TrendingDown size={12} color={Colors.white} />
                    )}
                </View>
            )}
        </LinearGradient>
    );

    const chartConfig = {
        backgroundColor: Colors.white,
        backgroundGradientFrom: Colors.white,
        backgroundGradientTo: Colors.white,
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
        style: {
            borderRadius: 16,
        },
        propsForDots: {
            r: '4',
            strokeWidth: '2',
            stroke: Colors.primary[500],
        },
    };

    const handleExport = () => {
        showAlert(
            'Export Report',
            'Select report type to export',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Expenses CSV', onPress: () => generateCSV('EXPENSE') },
                { text: 'Expenses PDF', onPress: () => generatePDF('EXPENSE') },
                { text: 'Borrows CSV', onPress: () => generateCSV('BORROWED') },
                { text: 'Borrows PDF', onPress: () => generatePDF('BORROWED') },
                { text: 'Lent CSV', onPress: () => generateCSV('LENT') },
                { text: 'Lent PDF', onPress: () => generatePDF('LENT') },
            ],
            { cancelable: true }
        );
    };

    const generateCSV = async (type: 'EXPENSE' | 'BORROWED' | 'LENT' = 'EXPENSE') => {
        try {
            let fileName = `MoneyTrack_Report_${new Date().toISOString().split('T')[0]}.csv`;
            let csvContent = '';

            if (type === 'EXPENSE') {
                csvContent = 'Category,Amount\n';
                monthlyExpenses.forEach(item => {
                    csvContent += `${item.category},${item.total}\n`;
                });
                csvContent += `\nTotal Expenses,${summary.totalExpenses}\n`;
                csvContent += `Net Balance,${summary.netBalance}\n`;
            } else {
                fileName = `MoneyTrack_${type}_Report_${new Date().toISOString().split('T')[0]}.csv`;
                const data = await getBorrowsByType(type);
                csvContent = 'Date,Person/Entity,Amount,Status,Balance\n';
                data.forEach(item => {
                    const balance = item.amount - item.paid_amount;
                    csvContent += `${item.borrow_date},${item.person_name},${item.amount},${item.status},${balance}\n`;
                });
                const total = data.reduce((sum, item) => sum + item.amount, 0);
                const pending = data.reduce((sum, item) => sum + (item.amount - item.paid_amount), 0);
                csvContent += `\nTotal ${type},${total}\n`;
                csvContent += `Pending Amount,${pending}\n`;
            }

            const fileUri = ((FileSystem as any).documentDirectory || (FileSystem as any).cacheDirectory) + fileName;

            await FileSystem.writeAsStringAsync(fileUri, csvContent);

            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri);
            } else {
                showAlert('Error', 'Sharing is not available');
            }
        } catch (error) {
            showAlert('Error', 'Failed to export CSV');
            console.error(error);
        }
    };

    const generatePDF = async (type: 'EXPENSE' | 'BORROWED' | 'LENT') => {
        try {
            let title = '';
            let content = '';

            if (type === 'EXPENSE') {
                title = 'Expenses Report';
                content = `
                    <h2>Financial Summary</h2>
                    <p><strong>Total Expenses:</strong> ${formatCurrency(summary.totalExpenses)}</p>
                    
                    <h2>Monthly Expenses Breakdown</h2>
                    <table>
                        <tr>
                            <th>Category</th>
                            <th>Amount</th>
                        </tr>
                        ${monthlyExpenses.map(item => `
                            <tr>
                                <td>${item.category}</td>
                                <td>${formatCurrency(item.total)}</td>
                            </tr>
                        `).join('')}
                    </table>
                `;
            } else {
                title = type === 'LENT' ? 'Lent Report' : 'Borrowed Report';
                const data = await getBorrowsByType(type);
                const total = data.reduce((sum, item) => sum + item.amount, 0);
                const pending = data.reduce((sum, item) => sum + (item.amount - item.paid_amount), 0);

                content = `
                    <h2>Summary</h2>
                    <p><strong>Total Amount:</strong> ${formatCurrency(total)}</p>
                    <p><strong>Pending Amount:</strong> ${formatCurrency(pending)}</p>
                    
                    <h2>Transactions</h2>
                    <table>
                        <tr>
                            <th>Date</th>
                            <th>Person</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Balance</th>
                        </tr>
                        ${data.map(item => `
                            <tr>
                                <td>${item.borrow_date}</td>
                                <td>${item.person_name}</td>
                                <td>${formatCurrency(item.amount)}</td>
                                <td>${item.status}</td>
                                <td>${formatCurrency(item.amount - item.paid_amount)}</td>
                            </tr>
                        `).join('')}
                    </table>
                `;
            }

            const html = `
                <html>
                    <head>
                        <style>
                            body { font-family: Helvetica; padding: 20px; }
                            h1 { color: #3B82F6; }
                            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                            th { background-color: #f2f2f2; }
                            tr:nth-child(even) { background-color: #f9f9f9; }
                        </style>
                    </head>
                    <body>
                        <h1>${title}</h1>
                        <p>Date: ${new Date().toLocaleDateString()}</p>
                        ${content}
                    </body>
                </html>
            `;

            const { uri } = await Print.printToFileAsync({ html });
            await Sharing.shareAsync(uri);
        } catch (error) {
            showAlert('Error', 'Failed to generate PDF');
            console.error(error);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* Header */}
            <LinearGradient
                colors={[Colors.primary[500], Colors.primary[600]]}
                style={[styles.header, { paddingTop: insets.top + 20 }]}
            >
                <View style={styles.headerRow}>
                    <View>
                        <Text style={styles.headerTitle}>Financial Reports</Text>
                        <Text style={styles.headerSubtitle}>Financial Analytics</Text>
                    </View>
                    <Pressable style={styles.exportButton} onPress={handleExport}>
                        <Download size={20} color={Colors.white} />
                    </Pressable>
                </View>
            </LinearGradient>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >

                {/* Period Selector */}
                <View style={styles.periodSelector}>
                    {(['daily', 'week', 'month', 'year'] as const).map((period) => (
                        <Pressable
                            key={period}
                            onPress={() => setSelectedPeriod(period)}
                            style={[
                                styles.periodButton,
                                selectedPeriod === period && styles.periodButtonActive,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.periodButtonText,
                                    selectedPeriod === period && styles.periodButtonTextActive,
                                ]}
                            >
                                {period.charAt(0).toUpperCase() + period.slice(1)}
                            </Text>
                        </Pressable>
                    ))}
                </View>

                {/* Overview Stats */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Overview</Text>
                    <View style={styles.statsGrid}>
                        <StatCard
                            title="Total Lent"
                            value={formatCurrency(summary.totalLent)}
                            icon={<TrendingUp size={20} color={Colors.white} />}
                            gradientColors={['#10B981', '#059669']} // Green Gradient
                        />
                        <StatCard
                            title="Total Borrowed"
                            value={formatCurrency(summary.totalBorrowed)}
                            icon={<TrendingDown size={20} color={Colors.white} />}
                            gradientColors={['#EF4444', '#DC2626']} // Red Gradient
                        />
                    </View>
                    <View style={[styles.statsGrid, { marginTop: 12 }]}>
                        <StatCard
                            title="Net Balance"
                            value={formatCurrency(summary.netBalance)}
                            icon={<BarChart3 size={20} color={Colors.white} />}
                            gradientColors={['#3B82F6', '#2563EB']} // Blue Gradient
                        />
                        <StatCard
                            title="Total Expenses"
                            value={formatCurrency(summary.totalExpenses)}
                            icon={<PieChart size={20} color={Colors.white} />}
                            gradientColors={['#F59E0B', '#D97706']} // Amber Gradient
                        />
                    </View>
                </View>

                {/* Pending Summary */}
                <View style={styles.pendingCard}>
                    <Text style={styles.pendingTitle}>Pending Amounts</Text>
                    <View style={styles.pendingRow}>
                        <View style={styles.pendingItem}>
                            <View style={[styles.pendingDot, { backgroundColor: Colors.success[500] }]} />
                            <View>
                                <Text style={styles.pendingLabel}>To Collect</Text>
                                <Text style={[styles.pendingValue, { color: Colors.success[600] }]}>
                                    {formatCurrency(summary.pendingLent)}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.pendingDivider} />
                        <View style={styles.pendingItem}>
                            <View style={[styles.pendingDot, { backgroundColor: Colors.danger[500] }]} />
                            <View>
                                <Text style={styles.pendingLabel}>To Pay</Text>
                                <Text style={[styles.pendingValue, { color: Colors.danger[600] }]}>
                                    {formatCurrency(summary.pendingBorrowed)}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Expense by Category Chart */}
                {categoryData.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Expenses by Category</Text>
                        <View style={styles.chartCard}>
                            <PieChartKit
                                data={categoryData}
                                width={screenWidth - 64}
                                height={200}
                                chartConfig={chartConfig}
                                accessor="amount"
                                backgroundColor="transparent"
                                paddingLeft="15"
                                absolute
                            />
                        </View>
                    </View>
                )}

                {/* Expense Trend Chart */}
                {trendData.labels.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Expense Trend</Text>
                        <View style={styles.chartCard}>
                            <BarChart
                                data={{
                                    labels: trendData.labels,
                                    datasets: [{ data: trendData.data.length > 0 ? trendData.data : [0] }],
                                }}
                                width={screenWidth - 64}
                                height={200}
                                chartConfig={chartConfig}
                                style={styles.chart}
                                showValuesOnTopOfBars
                                fromZero
                                yAxisLabel="₹"
                                yAxisSuffix=""
                            />
                        </View>
                    </View>
                )}

                {/* Daily Expenses Chart */}
                {selectedPeriod === 'daily' && dailyExpenses.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Daily Expenses (Current Month)</Text>
                        <View style={styles.chartCard}>
                            <BarChart
                                data={{
                                    labels: dailyExpenses.map(d => d.day),
                                    datasets: [{ data: dailyExpenses.map(d => d.total) }],
                                }}
                                width={screenWidth - 64}
                                height={200}
                                chartConfig={chartConfig}
                                style={styles.chart}
                                showValuesOnTopOfBars
                                fromZero
                                yAxisLabel="₹"
                                yAxisSuffix=""
                            />
                        </View>
                    </View>
                )}

                {/* Borrow/Lend Trend Chart */}
                {borrowTrendData.labels.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Lending vs Borrowing Trend</Text>
                        <View style={styles.chartCard}>
                            <BarChart
                                data={{
                                    labels: borrowTrendData.labels,
                                    datasets: [
                                        {
                                            data: borrowTrendData.lent,
                                            color: (opacity = 1) => Colors.success[500],
                                        },
                                        {
                                            data: borrowTrendData.borrowed,
                                            color: (opacity = 1) => Colors.danger[500],
                                        }
                                    ],
                                }}
                                width={screenWidth - 64}
                                height={220}
                                chartConfig={{
                                    ...chartConfig,
                                    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`, // Default text color
                                    // Override specific colors for dataset matching if needed, 
                                    // but BarChart handling of multi-dataset colors can be tricky in this lib.
                                    // We rely on dataset colors.
                                }}
                                style={styles.chart}
                                showValuesOnTopOfBars
                                fromZero
                                yAxisLabel="₹"
                                yAxisSuffix=""
                            />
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
    header: {
        paddingTop: 16,
        paddingBottom: 20,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
    exportButton: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingTop: 16,
    },
    periodSelector: {
        flexDirection: 'row',
        marginHorizontal: 16,
        backgroundColor: Colors.surface[100],
        borderRadius: 12,
        padding: 4,
    },
    periodButton: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
    },
    periodButtonActive: {
        backgroundColor: Colors.white,
        elevation: 2,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    periodButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[500],
    },
    periodButtonTextActive: {
        color: Colors.primary[500],
    },
    section: {
        marginTop: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.surface[900],
        marginBottom: 16,
        paddingHorizontal: 20,
    },
    statsGrid: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        gap: 12,
    },
    statCard: {
        flex: 1,
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        elevation: 4,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    statIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    statValueLight: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.white,
        marginBottom: 4,
    },
    statTitleLight: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.9)',
        textAlign: 'center',
    },
    trendBadge: {
        position: 'absolute',
        top: 12,
        right: 12,
    },
    pendingCard: {
        backgroundColor: Colors.white,
        marginHorizontal: 16,
        marginTop: 24,
        borderRadius: 20,
        padding: 20,
        elevation: 2,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
    },
    pendingTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.surface[900],
        marginBottom: 16,
    },
    pendingRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    pendingItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    pendingDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    pendingLabel: {
        fontSize: 13,
        color: Colors.surface[500],
    },
    pendingValue: {
        fontSize: 18,
        fontWeight: '700',
    },
    pendingDivider: {
        width: 1,
        height: 40,
        backgroundColor: Colors.surface[200],
        marginHorizontal: 16,
    },
    chartCard: {
        backgroundColor: Colors.white,
        marginHorizontal: 16,
        borderRadius: 20,
        padding: 16,
        elevation: 2,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        alignItems: 'center',
    },
    chart: {
        borderRadius: 16,
    },
});
