import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    TextInput,
    Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAlert } from '../../context/AlertContext';
import {
    ArrowLeft,
    Phone,
    MessageCircle,
    MoreVertical,
    Plus,
    Clock,
    Calendar,
    Trash2,
    Edit3,
    CreditCard,
    Check,
    X,
    Bell,
    BellPlus,
} from 'lucide-react-native';
import { Alert } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Colors from '../../constants/Colors';
import { useBorrowStore } from '../../stores/borrowStore';
import Avatar from '../../components/ui/Avatar';
import StatusBadge from '../../components/ui/StatusBadge';
import ProgressBar from '../../components/ui/ProgressBar';
import AmountDisplay from '../../components/ui/AmountDisplay';
import Button from '../../components/ui/Button';
import {
    formatDate,
    formatRelativeDate,
    getDueDateStatus,
    calculatePercentage,
    formatCurrency,
} from '../../utils/formatters';
import { PAYMENT_METHODS } from '../../constants/config';
import type { Payment } from '../../services/database/queries';

export default function BorrowDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { showAlert } = useAlert();
    const {
        currentBorrow,
        payments,
        fetchBorrowById,
        fetchPayments,
        addPayment,
        deleteBorrow,
        isLoading,
    } = useBorrowStore();

    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [paymentNotes, setPaymentNotes] = useState('');
    const [showReminderPicker, setShowReminderPicker] = useState(false);
    const [reminderDate, setReminderDate] = useState(new Date());

    useFocusEffect(
        useCallback(() => {
            if (id) {
                fetchBorrowById(parseInt(id));
                fetchPayments(parseInt(id));
            }
        }, [id])
    );

    const handleDelete = () => {
        showAlert(
            'Delete Transaction',
            'Are you sure you want to delete this transaction? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteBorrow(parseInt(id!));
                            router.back();
                        } catch (error) {
                            showAlert('Error', 'Failed to delete transaction');
                        }
                    },
                },
            ],
            { cancelable: true }
        );
    };

    const handleAddPayment = async () => {
        if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
            showAlert('Error', 'Please enter a valid amount');
            return;
        }

        const amount = parseFloat(paymentAmount);
        const remaining = (currentBorrow?.amount || 0) - (currentBorrow?.paid_amount || 0);

        if (amount > remaining) {
            showAlert('Error', `Amount cannot exceed remaining balance (₹${remaining})`);
            return;
        }

        try {
            await addPayment({
                borrow_id: parseInt(id!),
                amount,
                payment_date: new Date().toISOString().split('T')[0],
                payment_method: paymentMethod,
                notes: paymentNotes.trim() || undefined,
            });

            setShowPaymentModal(false);
            setPaymentAmount('');
            setPaymentNotes('');

            if (amount >= remaining) {
                showAlert('🎉 Congratulations!', 'This transaction has been fully paid!');
            }
        } catch (error) {
            showAlert('Error', 'Failed to add payment');
        }
    };

    const handleSetReminder = async () => {
        try {
            const { createReminder } = require('../../services/database/queries');
            await createReminder(parseInt(id!), reminderDate.toISOString());
            setShowReminderPicker(false);
            showAlert('Success', 'Reminder set successfully!');
        } catch (error) {
            showAlert('Error', 'Failed to set reminder');
        }
    };

    if (!currentBorrow) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <Text style={styles.loadingText}>Loading...</Text>
                </View>
            </SafeAreaView>
        );
    }

    const isLent = currentBorrow.type === 'LENT';
    const progress = calculatePercentage(currentBorrow.paid_amount, currentBorrow.amount);
    const remaining = currentBorrow.amount - currentBorrow.paid_amount;
    const dueStatus = getDueDateStatus(currentBorrow.due_date);

    return (
        <View style={styles.container}>
            {/* Header */}
            <LinearGradient
                colors={isLent ? [Colors.success[500], Colors.success[600]] : [Colors.danger[500], Colors.danger[600]]}
                style={[styles.header, { paddingTop: insets.top + 8 }]}
            >
                <View style={styles.headerTop}>
                    <Pressable onPress={() => router.back()} style={styles.backButton}>
                        <ArrowLeft size={24} color={Colors.white} />
                    </Pressable>
                    <View style={styles.headerActions}>
                        <Pressable
                            style={styles.headerActionButton}
                            onPress={() => router.push({ pathname: '/borrow/add', params: { id: currentBorrow.id, isEditing: 'true' } })}
                        >
                            <Edit3 size={20} color={Colors.white} />
                        </Pressable>
                        <Pressable style={styles.headerActionButton} onPress={handleDelete}>
                            <Trash2 size={20} color={Colors.white} />
                        </Pressable>
                    </View>
                </View>

                <View style={styles.personSection}>
                    <Avatar name={currentBorrow.person_name} size={64} backgroundColor="rgba(255,255,255,0.2)" />
                    <View style={styles.personInfo}>
                        <Text style={styles.personName}>{currentBorrow.person_name}</Text>
                        <Text style={styles.transactionType}>
                            {isLent ? 'You lent money' : 'You borrowed money'}
                        </Text>
                    </View>
                </View>

                {currentBorrow.person_phone && (
                    <View style={styles.contactActions}>
                        <Pressable style={styles.contactButton}>
                            <Phone size={18} color={Colors.white} />
                            <Text style={styles.contactButtonText}>Call</Text>
                        </Pressable>
                        <Pressable style={styles.contactButton}>
                            <MessageCircle size={18} color={Colors.white} />
                            <Text style={styles.contactButtonText}>Message</Text>
                        </Pressable>
                        <Pressable style={styles.contactButton} onPress={() => setShowReminderPicker(true)}>
                            <BellPlus size={18} color={Colors.white} />
                            <Text style={styles.contactButtonText}>Reminder</Text>
                        </Pressable>
                    </View>
                )}

                {/* Reminder Picker */}
                {showReminderPicker && (
                    <DateTimePicker
                        value={reminderDate}
                        mode="datetime"
                        display="default"
                        minimumDate={new Date()}
                        onChange={(event, date) => {
                            setShowReminderPicker(false);
                            if (date && event.type !== 'dismissed') {
                                setReminderDate(date);
                                // We need a slight delay or a confirmation way because onChange fires immediately on some android versions
                                // Ideally we show a modal to confirm, but for now lets auto-set or show alert
                                // Re-opening picker logic can be tricky. Let's assume user confirms by selecting.
                                // Better UX: Update state, then call a confirmation function.
                                // For simplicity in this flow, let's call the handler directly if platform is iOS, 
                                // or use a separate state to trigger the API call.
                                // Let's just set state here and show a confirmationAlert?
                                // Actually, let's use the handler directly
                                // check handleSetReminder implementation
                                // Ideally we'd have a separate "Set" button but typical DatePicker pattern is immediate or "Done"
                                Alert.alert("Set Reminder", `Set reminder for ${date.toLocaleString()}?`, [
                                    { text: "Cancel", style: "cancel" },
                                    {
                                        text: "Set", onPress: async () => {
                                            try {
                                                const { createReminder } = require('../../services/database/queries');
                                                await createReminder(parseInt(id!), date.toISOString());
                                                showAlert('Success', 'Reminder set successfully!');
                                            } catch (e) { showAlert('Error', 'Failed'); }
                                        }
                                    }
                                ])
                            }
                        }}
                    />
                )}
            </LinearGradient>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                {/* Amount Card */}
                <View style={styles.amountCard}>
                    <View style={styles.amountHeader}>
                        <StatusBadge status={currentBorrow.status} />
                        {currentBorrow.due_date && (
                            <View style={styles.dueInfo}>
                                <View style={[styles.dueDot, { backgroundColor: dueStatus.color }]} />
                                <Text style={[styles.dueText, { color: dueStatus.color }]}>
                                    {dueStatus.text}
                                </Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.amountRow}>
                        <View>
                            <Text style={styles.amountLabel}>Total Amount</Text>
                            <AmountDisplay
                                amount={currentBorrow.amount}
                                type={isLent ? 'positive' : 'negative'}
                                size="xl"
                            />
                        </View>
                        <View style={styles.amountDivider} />
                        <View>
                            <Text style={styles.amountLabel}>Remaining</Text>
                            <AmountDisplay amount={remaining} size="lg" />
                        </View>
                    </View>

                    <View style={styles.progressSection}>
                        <View style={styles.progressHeader}>
                            <Text style={styles.progressLabel}>Payment Progress</Text>
                            <Text style={styles.progressValue}>{progress}%</Text>
                        </View>
                        <ProgressBar progress={progress} height={10} />
                    </View>

                    <View style={styles.infoGrid}>
                        <View style={styles.infoItem}>
                            <Calendar size={16} color={Colors.surface[400]} />
                            <View>
                                <Text style={styles.infoLabel}>Date</Text>
                                <Text style={styles.infoValue}>
                                    {formatDate(currentBorrow.borrow_date)}
                                </Text>
                            </View>
                        </View>
                        {currentBorrow.due_date && (
                            <View style={styles.infoItem}>
                                <Clock size={16} color={Colors.surface[400]} />
                                <View>
                                    <Text style={styles.infoLabel}>Due Date</Text>
                                    <Text style={styles.infoValue}>
                                        {formatDate(currentBorrow.due_date)}
                                    </Text>
                                </View>
                            </View>
                        )}
                    </View>

                    {/* Description removed as per request */}
                </View>

                {/* Payment History */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Payment History</Text>
                        {remaining > 0 && (
                            <Pressable onPress={() => setShowPaymentModal(true)} style={styles.addButton}>
                                <Plus size={18} color={Colors.primary[500]} />
                                <Text style={styles.addButtonText}>Add Payment</Text>
                            </Pressable>
                        )}
                    </View>

                    {payments.length > 0 ? (
                        <View style={styles.paymentList}>
                            {payments.map((payment, index) => (
                                <View key={payment.id} style={styles.paymentItem}>
                                    <View style={styles.paymentIcon}>
                                        <CreditCard size={18} color={Colors.primary[500]} />
                                    </View>
                                    <View style={styles.paymentInfo}>
                                        <Text style={styles.paymentAmount}>
                                            {formatCurrency(payment.amount)}
                                        </Text>
                                        <Text style={styles.paymentDate}>
                                            {formatDate(payment.payment_date)} · {payment.payment_method}
                                        </Text>
                                        {payment.notes && (
                                            <Text style={styles.paymentNotes}>{payment.notes}</Text>
                                        )}
                                    </View>
                                    <Check size={18} color={Colors.success[500]} />
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.emptyPayments}>
                            <Text style={styles.emptyText}>No payments recorded yet</Text>
                        </View>
                    )}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Add Payment Button */}
            {remaining > 0 && (
                <View style={styles.footer}>
                    <Button
                        title="Record Payment"
                        onPress={() => setShowPaymentModal(true)}
                        fullWidth
                        size="lg"
                        icon={<Plus size={20} color={Colors.white} />}
                    />
                </View>
            )}

            {/* Payment Modal */}
            <Modal
                visible={showPaymentModal}
                animationType="slide"
                transparent
                onRequestClose={() => setShowPaymentModal(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setShowPaymentModal(false)}
                >
                    <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Record Payment</Text>
                            <Pressable onPress={() => setShowPaymentModal(false)}>
                                <X size={24} color={Colors.surface[500]} />
                            </Pressable>
                        </View>

                        <View style={styles.modalBody}>
                            <Text style={styles.remainingInfo}>
                                Remaining: {formatCurrency(remaining)}
                            </Text>

                            <View style={styles.modalInputGroup}>
                                <Text style={styles.modalLabel}>Amount *</Text>
                                <View style={styles.amountInputContainer}>
                                    <Text style={styles.currencySymbol}>₹</Text>
                                    <TextInput
                                        style={styles.amountInput}
                                        placeholder="0.00"
                                        placeholderTextColor={Colors.surface[400]}
                                        value={paymentAmount}
                                        onChangeText={setPaymentAmount}
                                        keyboardType="numeric"
                                    />
                                    <Pressable
                                        onPress={() => setPaymentAmount(remaining.toString())}
                                        style={styles.fullPayButton}
                                    >
                                        <Text style={styles.fullPayButtonText}>Full</Text>
                                    </Pressable>
                                </View>
                            </View>

                            <View style={styles.modalInputGroup}>
                                <Text style={styles.modalLabel}>Payment Method</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                    <View style={styles.methodOptions}>
                                        {PAYMENT_METHODS.map((method) => (
                                            <Pressable
                                                key={method.value}
                                                onPress={() => setPaymentMethod(method.value)}
                                                style={[
                                                    styles.methodChip,
                                                    paymentMethod === method.value && styles.methodChipActive,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.methodChipText,
                                                        paymentMethod === method.value && styles.methodChipTextActive,
                                                    ]}
                                                >
                                                    {method.label}
                                                </Text>
                                            </Pressable>
                                        ))}
                                    </View>
                                </ScrollView>
                            </View>

                            <View style={styles.modalInputGroup}>
                                <Text style={styles.modalLabel}>Notes (Optional)</Text>
                                <TextInput
                                    style={styles.notesInput}
                                    placeholder="Add a note..."
                                    placeholderTextColor={Colors.surface[400]}
                                    value={paymentNotes}
                                    onChangeText={setPaymentNotes}
                                    multiline
                                />
                            </View>
                        </View>

                        <View style={styles.modalFooter}>
                            <Button
                                title="Save Payment"
                                onPress={handleAddPayment}
                                fullWidth
                                size="lg"
                                loading={isLoading}
                            />
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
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
        paddingBottom: 24,
        paddingHorizontal: 16,
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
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
    personSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    personInfo: {
        marginLeft: 16,
    },
    personName: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.white,
    },
    transactionType: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 4,
    },
    contactActions: {
        flexDirection: 'row',
        marginTop: 20,
        gap: 12,
    },
    contactButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 12,
        gap: 8,
    },
    contactButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.white,
    },
    scrollView: {
        flex: 1,
    },
    amountCard: {
        backgroundColor: Colors.white,
        margin: 16,
        borderRadius: 20,
        padding: 20,
        elevation: 3,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
    },
    amountHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    dueInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dueDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    dueText: {
        fontSize: 13,
        fontWeight: '600',
    },
    amountRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    amountLabel: {
        fontSize: 13,
        color: Colors.surface[500],
        marginBottom: 4,
    },
    amountDivider: {
        width: 1,
        height: 50,
        backgroundColor: Colors.surface[200],
        marginHorizontal: 24,
    },
    progressSection: {
        marginTop: 24,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: Colors.surface[100],
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    progressLabel: {
        fontSize: 14,
        color: Colors.surface[500],
    },
    progressValue: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.primary[500],
    },
    infoGrid: {
        flexDirection: 'row',
        marginTop: 20,
        gap: 24,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    infoLabel: {
        fontSize: 12,
        color: Colors.surface[400],
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[800],
    },
    descriptionSection: {
        marginTop: 20,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: Colors.surface[100],
    },
    descriptionLabel: {
        fontSize: 13,
        color: Colors.surface[500],
        marginBottom: 6,
    },
    descriptionText: {
        fontSize: 15,
        color: Colors.surface[700],
        lineHeight: 22,
    },
    section: {
        marginTop: 8,
        paddingHorizontal: 16,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.surface[900],
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    addButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.primary[500],
    },
    paymentList: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        overflow: 'hidden',
    },
    paymentItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: Colors.surface[50],
    },
    paymentIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: Colors.primary[50],
        justifyContent: 'center',
        alignItems: 'center',
    },
    paymentInfo: {
        flex: 1,
        marginLeft: 12,
    },
    paymentAmount: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.surface[900],
    },
    paymentDate: {
        fontSize: 13,
        color: Colors.surface[500],
        marginTop: 2,
    },
    paymentNotes: {
        fontSize: 13,
        color: Colors.surface[600],
        marginTop: 4,
        fontStyle: 'italic',
    },
    emptyPayments: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 32,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
        color: Colors.surface[500],
    },
    footer: {
        padding: 16,
        paddingBottom: 24,
        backgroundColor: Colors.white,
        borderTopWidth: 1,
        borderTopColor: Colors.surface[100],
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.surface[100],
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.surface[900],
    },
    modalBody: {
        padding: 20,
    },
    remainingInfo: {
        fontSize: 14,
        color: Colors.surface[500],
        marginBottom: 20,
        textAlign: 'center',
        backgroundColor: Colors.surface[50],
        padding: 12,
        borderRadius: 10,
    },
    modalInputGroup: {
        marginBottom: 20,
    },
    modalLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[700],
        marginBottom: 10,
    },
    amountInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface[50],
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 60,
    },
    currencySymbol: {
        fontSize: 24,
        fontWeight: '700',
        color: Colors.surface[500],
    },
    amountInput: {
        flex: 1,
        fontSize: 28,
        fontWeight: '800',
        color: Colors.surface[900],
        marginLeft: 8,
    },
    fullPayButton: {
        backgroundColor: Colors.primary[100],
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    fullPayButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.primary[600],
    },
    methodOptions: {
        flexDirection: 'row',
        gap: 8,
    },
    methodChip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: Colors.surface[100],
    },
    methodChipActive: {
        backgroundColor: Colors.primary[500],
    },
    methodChipText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[600],
    },
    methodChipTextActive: {
        color: Colors.white,
    },
    notesInput: {
        backgroundColor: Colors.surface[50],
        borderRadius: 14,
        padding: 16,
        fontSize: 16,
        color: Colors.surface[900],
        minHeight: 80,
        textAlignVertical: 'top',
    },
    modalFooter: {
        padding: 20,
        paddingBottom: 32,
    },
});
