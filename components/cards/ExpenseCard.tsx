import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import * as LucideIcons from 'lucide-react-native';
import Colors from '../../constants/Colors';
import AmountDisplay from '../ui/AmountDisplay';
import { formatDate } from '../../utils/formatters';
import type { Expense } from '../../services/database/queries';

interface ExpenseCardProps {
    expense: Expense;
    onPress: () => void;
}

const ExpenseCard: React.FC<ExpenseCardProps> = ({ expense, onPress }) => {
    // Get icon component dynamically
    const getIcon = () => {
        const iconName = expense.category_icon || 'circle';
        const IconComponent = (LucideIcons as any)[
            iconName.split('-').map((word: string, i: number) =>
                i === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
            ).join('')
        ] || LucideIcons.Circle;

        return <IconComponent size={20} color={expense.category_color || Colors.surface[500]} />;
    };

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.container,
                pressed && styles.pressed,
            ]}
        >
            <View
                style={[
                    styles.iconContainer,
                    { backgroundColor: (expense.category_color || Colors.surface[500]) + '15' },
                ]}
            >
                {getIcon()}
            </View>

            <View style={styles.content}>
                <View style={styles.mainInfo}>
                    <Text style={styles.categoryName} numberOfLines={1}>
                        {expense.category_name || 'Other'}
                    </Text>
                    {expense.description && (
                        <Text style={styles.description} numberOfLines={1}>
                            {expense.description}
                        </Text>
                    )}
                </View>
                <View style={styles.rightSection}>
                    <AmountDisplay amount={expense.amount} type="negative" size="md" />
                    <Text style={styles.date}>
                        {formatDate(expense.expense_date, 'dd MMM')}
                    </Text>
                </View>
            </View>

            <ChevronRight size={20} color={Colors.surface[300]} />
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 14,
        marginHorizontal: 16,
        marginBottom: 10,
        elevation: 1,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    pressed: {
        opacity: 0.95,
        backgroundColor: Colors.surface[50],
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginLeft: 12,
        marginRight: 8,
    },
    mainInfo: {
        flex: 1,
        marginRight: 12,
    },
    categoryName: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.surface[900],
    },
    description: {
        fontSize: 13,
        color: Colors.surface[500],
        marginTop: 2,
    },
    rightSection: {
        alignItems: 'flex-end',
    },
    date: {
        fontSize: 12,
        color: Colors.surface[400],
        marginTop: 4,
    },
});

export default ExpenseCard;
