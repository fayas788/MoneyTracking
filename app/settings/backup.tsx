import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    Alert,
    ActivityIndicator,
    ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Upload, Download, Database, AlertCircle, CheckCircle2 } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import Colors from '../../constants/Colors';
import { getDatabase } from '../../services/database/schema';
import { getAllBorrows, getAllExpenses, getAllCategories, getPendingReminders, getUserProfile } from '../../services/database/queries';
import { useAlert } from '../../context/AlertContext';

export default function BackupScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { showAlert } = useAlert();
    const [isLoading, setIsLoading] = useState(false);
    const [status, setStatus] = useState<string | null>(null);

    const handleExport = async () => {
        setIsLoading(true);
        setStatus('Generating backup file...');
        try {
            // Fetch all data
            const db = getDatabase();

            // We'll gather everything into a massive object
            // Note: In a real large app, streaming would be better, but for personal finance this is likely fine.
            const borrows = await db.getAllAsync('SELECT * FROM borrows');
            const payments = await db.getAllAsync('SELECT * FROM payments');
            const categories = await db.getAllAsync('SELECT * FROM categories');
            const expenses = await db.getAllAsync('SELECT * FROM expenses');
            const reminders = await db.getAllAsync('SELECT * FROM reminders');
            const user = await db.getFirstAsync('SELECT * FROM users');

            const backupData = {
                metadata: {
                    version: '1.0',
                    timestamp: new Date().toISOString(),
                    type: 'MoneyTrackPro_Backup'
                },
                data: {
                    user,
                    borrows,
                    payments,
                    categories,
                    expenses,
                    reminders
                }
            };

            const fileName = `MoneyTrack_Backup_${new Date().toISOString().split('T')[0]}.json`;
            const fileUri = FileSystem.documentDirectory + fileName;

            await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(backupData, null, 2));

            setStatus('Sharing backup file...');
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri);
                showAlert('Success', 'Backup exported successfully!');
            } else {
                showAlert('Error', 'Sharing is not available on this device');
            }
        } catch (error) {
            console.error('Export error:', error);
            showAlert('Error', 'Failed to export data');
        } finally {
            setIsLoading(false);
            setStatus(null);
        }
    };

    const handleImport = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/json',
                copyToCacheDirectory: true,
            });

            if (result.canceled) return;

            const fileUri = result.assets[0].uri;

            showAlert(
                'Confirm Restore',
                'This will OVERWRITE your current data with the backup. This action cannot be undone. Are you sure?',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Restore', style: 'destructive', onPress: () => processImport(fileUri) }
                ],
                { cancelable: true }
            );
        } catch (error) {
            showAlert('Error', 'Failed to pick file');
        }
    };

    const processImport = async (fileUri: string) => {
        setIsLoading(true);
        setStatus('Reading backup file...');
        const db = getDatabase();

        try {
            const content = await FileSystem.readAsStringAsync(fileUri);
            const backup = JSON.parse(content);

            if (!backup.metadata || backup.metadata.type !== 'MoneyTrackPro_Backup') {
                throw new Error('Invalid backup file format');
            }

            setStatus('Restoring data...');

            // Transaction for safety
            await db.withTransactionAsync(async () => {
                // Clear existing tables
                await db.execAsync(`
                    DELETE FROM expenses;
                    DELETE FROM payments;
                    DELETE FROM reminders;
                    DELETE FROM borrows;
                    DELETE FROM categories;
                    -- We keep the user table mostly, but might update non-auth fields
                    -- Actually, simpler to just update the profile fields from backup if needed
                `);

                // Restore Categories
                if (backup.data.categories) {
                    for (const cat of backup.data.categories) {
                        await db.runAsync(
                            'INSERT INTO categories (id, name, icon, color, budget_limit, is_default) VALUES (?, ?, ?, ?, ?, ?)',
                            [cat.id, cat.name, cat.icon, cat.color, cat.budget_limit, cat.is_default]
                        );
                    }
                }

                // Restore Borrows
                if (backup.data.borrows) {
                    for (const row of backup.data.borrows) {
                        await db.runAsync(
                            `INSERT INTO borrows (id, type, person_name, person_phone, amount, paid_amount, interest_rate, description, borrow_date, due_date, status, photo_uri, created_at, updated_at) 
                             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                            [row.id, row.type, row.person_name, row.person_phone, row.amount, row.paid_amount, row.interest_rate, row.description, row.borrow_date, row.due_date, row.status, row.photo_uri, row.created_at, row.updated_at]
                        );
                    }
                }

                // Restore Payments
                if (backup.data.payments) {
                    for (const row of backup.data.payments) {
                        await db.runAsync(
                            'INSERT INTO payments (id, borrow_id, amount, payment_date, payment_method, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                            [row.id, row.borrow_id, row.amount, row.payment_date, row.payment_method, row.notes, row.created_at]
                        );
                    }
                }

                // Restore Expenses
                if (backup.data.expenses) {
                    for (const row of backup.data.expenses) {
                        await db.runAsync(
                            `INSERT INTO expenses (id, category_id, amount, description, expense_date, photo_uri, is_recurring, recurring_type, created_at, updated_at)
                             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                            [row.id, row.category_id, row.amount, row.description, row.expense_date, row.photo_uri, row.is_recurring, row.recurring_type, row.created_at, row.updated_at]
                        );
                    }
                }

                // Restore Reminders
                if (backup.data.reminders) {
                    for (const row of backup.data.reminders) {
                        await db.runAsync(
                            'INSERT INTO reminders (id, borrow_id, reminder_date, is_sent, created_at) VALUES (?, ?, ?, ?, ?)',
                            [row.id, row.borrow_id, row.reminder_date, row.is_sent, row.created_at]
                        );
                    }
                }
            });

            showAlert('Success', 'Data restored successfully. Please restart the app for changes to fully take effect.');
        } catch (error) {
            console.error('Import error:', error);
            showAlert('Error', 'Failed to restore data. The file might be corrupted.');
        } finally {
            setIsLoading(false);
            setStatus(null);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* Header */}
            <LinearGradient
                colors={[Colors.surface[800], Colors.surface[900]]}
                style={[styles.header, { paddingTop: insets.top + 10 }]}
            >
                <View style={styles.headerRow}>
                    <Pressable onPress={() => router.back()} style={styles.backButton}>
                        <ArrowLeft size={24} color={Colors.white} />
                    </Pressable>
                    <Text style={styles.headerTitle}>Backup & Restore</Text>
                    <View style={{ width: 24 }} />
                </View>
            </LinearGradient>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.infoCard}>
                    <Database size={32} color={Colors.primary[500]} />
                    <Text style={styles.infoTitle}>Keep your data safe</Text>
                    <Text style={styles.infoText}>
                        Create a backup of your expenses, borrows, and categories to keep them safe. You can restore this file later.
                    </Text>
                    <Text style={[styles.infoText, { marginTop: 8, fontSize: 13, fontStyle: 'italic', color: Colors.surface[500] }]}>
                        Note: Images are not included in the JSON backup.
                    </Text>
                </View>

                {isLoading && (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={Colors.primary[500]} />
                        <Text style={styles.loadingText}>{status}</Text>
                    </View>
                )}

                <View style={styles.actions}>
                    <Pressable
                        style={[styles.actionButton, styles.exportButton, isLoading && styles.disabledButton]}
                        onPress={handleExport}
                        disabled={isLoading}
                    >
                        <View style={styles.actionIcon}>
                            <Upload size={24} color={Colors.white} />
                        </View>
                        <View style={styles.actionContent}>
                            <Text style={styles.actionTitle}>Export Backup</Text>
                            <Text style={styles.actionSubtitle}>Save to file</Text>
                        </View>
                    </Pressable>

                    <Pressable
                        style={[styles.actionButton, styles.importButton, isLoading && styles.disabledButton]}
                        onPress={handleImport}
                        disabled={isLoading}
                    >
                        <View style={styles.actionIcon}>
                            <Download size={24} color={Colors.surface[800]} />
                        </View>
                        <View style={styles.actionContent}>
                            <Text style={[styles.actionTitle, { color: Colors.surface[900] }]}>Import Backup</Text>
                            <Text style={styles.actionSubtitle}>Restore from file</Text>
                        </View>
                    </Pressable>
                </View>

                <View style={styles.warningContainer}>
                    <AlertCircle size={20} color={Colors.warning[600]} />
                    <Text style={styles.warningText}>
                        Restoring data will replace all your current records. Make sure to export your current data first if you're unsure.
                    </Text>
                </View>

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
        paddingBottom: 20,
        paddingHorizontal: 20,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: Colors.white,
    },
    content: {
        padding: 24,
    },
    infoCard: {
        backgroundColor: Colors.white,
        padding: 24,
        borderRadius: 16,
        alignItems: 'center',
        marginBottom: 32,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    infoTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.surface[900],
        marginTop: 16,
        marginBottom: 8,
    },
    infoText: {
        fontSize: 14,
        color: Colors.surface[600],
        textAlign: 'center',
        lineHeight: 20,
    },
    actions: {
        gap: 16,
        marginBottom: 32,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        borderRadius: 16,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    exportButton: {
        backgroundColor: Colors.primary[500],
    },
    importButton: {
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.surface[200],
    },
    disabledButton: {
        opacity: 0.6,
    },
    actionIcon: {
        marginRight: 16,
    },
    actionContent: {
        flex: 1,
    },
    actionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.white,
        marginBottom: 4,
    },
    actionSubtitle: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.8)',
    },
    loadingContainer: {
        alignItems: 'center',
        marginBottom: 24,
    },
    loadingText: {
        marginTop: 8,
        color: Colors.surface[600],
        fontSize: 14,
    },
    warningContainer: {
        flexDirection: 'row',
        backgroundColor: Colors.warning[50],
        padding: 16,
        borderRadius: 12,
        gap: 12,
    },
    warningText: {
        flex: 1,
        fontSize: 13,
        color: Colors.warning[800],
        lineHeight: 18,
    },
});
