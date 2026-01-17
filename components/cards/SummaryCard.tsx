import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUpRight, ArrowDownLeft, TrendingUp } from 'lucide-react-native';
import Colors from '../../constants/Colors';
import { formatCurrency } from '../../utils/formatters';

interface SummaryCardProps {
    title: string;
    amount: number;
    type: 'lent' | 'borrowed' | 'net' | 'expense';
    subtitle?: string;
    onPress?: () => void;
    currency?: string;
}

const SummaryCard: React.FC<SummaryCardProps> = ({
    title,
    amount,
    type,
    subtitle,
    onPress,
    currency = '₹',
}) => {
    const getConfig = () => {
        switch (type) {
            case 'lent':
                return {
                    colors: [Colors.success[500], Colors.success[600]] as [string, string],
                    icon: <ArrowUpRight size={24} color={Colors.white} />,
                    lightBg: Colors.success[50],
                };
            case 'borrowed':
                return {
                    colors: [Colors.danger[500], Colors.danger[600]] as [string, string],
                    icon: <ArrowDownLeft size={24} color={Colors.white} />,
                    lightBg: Colors.danger[50],
                };
            case 'net':
                return {
                    colors: [Colors.primary[500], Colors.primary[600]] as [string, string],
                    icon: <TrendingUp size={24} color={Colors.white} />,
                    lightBg: Colors.primary[50],
                };
            case 'expense':
                return {
                    colors: [Colors.warning[500], Colors.warning[600]] as [string, string],
                    icon: <TrendingUp size={24} color={Colors.white} />,
                    lightBg: Colors.warning[50],
                };
        }
    };

    const config = getConfig();

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.container,
                pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
        >
            <LinearGradient
                colors={config.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradient}
            >
                <View style={styles.iconContainer}>
                    {config.icon}
                </View>
                <View style={styles.content}>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.amount}>
                        {currency}{Math.abs(amount).toLocaleString('en-IN')}
                    </Text>
                    {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
                </View>
            </LinearGradient>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: {
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 4,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
    },
    gradient: {
        padding: 20,
        minHeight: 120,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 14,
        fontWeight: '500',
        color: 'rgba(255, 255, 255, 0.85)',
        marginBottom: 4,
    },
    amount: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.white,
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.7)',
        marginTop: 4,
    },
});

export default SummaryCard;
