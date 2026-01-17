import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Phone, MessageCircle, ChevronRight } from 'lucide-react-native';
import Colors from '../../constants/Colors';
import Avatar from '../ui/Avatar';
import StatusBadge from '../ui/StatusBadge';
import ProgressBar from '../ui/ProgressBar';
import AmountDisplay from '../ui/AmountDisplay';
import { formatDate, getDueDateStatus, calculatePercentage } from '../../utils/formatters';
import type { Borrow } from '../../services/database/queries';

interface BorrowCardProps {
    borrow: Borrow;
    onPress: () => void;
    onPaymentPress?: () => void;
}

const BorrowCard: React.FC<BorrowCardProps> = ({
    borrow,
    onPress,
    onPaymentPress,
}) => {
    const progress = calculatePercentage(borrow.paid_amount, borrow.amount);
    const remaining = borrow.amount - borrow.paid_amount;
    const dueStatus = getDueDateStatus(borrow.due_date);
    const isLent = borrow.type === 'LENT';

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.container,
                pressed && styles.pressed,
            ]}
        >
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.personInfo}>
                    <Avatar name={borrow.person_name} size={48} />
                    <View style={styles.personDetails}>
                        <Text style={styles.personName} numberOfLines={1}>
                            {borrow.person_name}
                        </Text>
                        <Text style={styles.typeLabel}>
                            {isLent ? 'You lent' : 'You borrowed'}
                        </Text>
                    </View>
                </View>
                <StatusBadge status={borrow.status} size="sm" />
            </View>

            {/* Amount Section */}
            <View style={styles.amountSection}>
                <View style={styles.amountRow}>
                    <Text style={styles.label}>Total Amount</Text>
                    <AmountDisplay
                        amount={borrow.amount}
                        type={isLent ? 'positive' : 'negative'}
                        size="lg"
                    />
                </View>
                {remaining > 0 && (
                    <View style={styles.amountRow}>
                        <Text style={styles.label}>Remaining</Text>
                        <AmountDisplay amount={remaining} type="neutral" size="md" />
                    </View>
                )}
            </View>

            {/* Progress Bar */}
            <View style={styles.progressSection}>
                <View style={styles.progressHeader}>
                    <Text style={styles.progressLabel}>Payment Progress</Text>
                    <Text style={styles.progressValue}>{progress}%</Text>
                </View>
                <ProgressBar progress={progress} height={6} />
            </View>

            {/* Footer */}
            <View style={styles.footer}>
                {borrow.due_date && (
                    <View style={styles.dueDate}>
                        <View
                            style={[
                                styles.dueDateDot,
                                { backgroundColor: dueStatus.color },
                            ]}
                        />
                        <Text style={[styles.dueDateText, { color: dueStatus.color }]}>
                            {dueStatus.text}
                        </Text>
                    </View>
                )}
                <View style={styles.actions}>
                    {borrow.person_phone && (
                        <>
                            <Pressable style={styles.actionButton}>
                                <Phone size={18} color={Colors.surface[400]} />
                            </Pressable>
                            <Pressable style={styles.actionButton}>
                                <MessageCircle size={18} color={Colors.surface[400]} />
                            </Pressable>
                        </>
                    )}
                    <ChevronRight size={20} color={Colors.surface[400]} />
                </View>
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 16,
        marginHorizontal: 16,
        marginBottom: 12,
        elevation: 2,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
    },
    pressed: {
        opacity: 0.95,
        transform: [{ scale: 0.99 }],
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    personInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    personDetails: {
        marginLeft: 12,
        flex: 1,
    },
    personName: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.surface[900],
        marginBottom: 2,
    },
    typeLabel: {
        fontSize: 13,
        color: Colors.surface[500],
    },
    amountSection: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: Colors.surface[100],
    },
    amountRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    label: {
        fontSize: 14,
        color: Colors.surface[500],
    },
    progressSection: {
        marginTop: 12,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    progressLabel: {
        fontSize: 12,
        color: Colors.surface[500],
    },
    progressValue: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.primary[500],
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 16,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: Colors.surface[100],
    },
    dueDate: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dueDateDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    dueDateText: {
        fontSize: 13,
        fontWeight: '500',
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    actionButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.surface[50],
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default BorrowCard;
