import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import Colors from '../../constants/Colors';

interface AmountDisplayProps {
    amount: number;
    currency?: string;
    type?: 'positive' | 'negative' | 'neutral';
    size?: 'sm' | 'md' | 'lg' | 'xl';
    showSign?: boolean;
    style?: ViewStyle;
    textStyle?: TextStyle;
}

const AmountDisplay: React.FC<AmountDisplayProps> = ({
    amount,
    currency = '₹',
    type = 'neutral',
    size = 'md',
    showSign = false,
    style,
    textStyle,
}) => {
    const getColor = (): string => {
        switch (type) {
            case 'positive':
                return Colors.success[500];
            case 'negative':
                return Colors.danger[500];
            default:
                return Colors.surface[900];
        }
    };

    const getSize = (): number => {
        switch (size) {
            case 'sm':
                return 14;
            case 'lg':
                return 24;
            case 'xl':
                return 32;
            default:
                return 18;
        }
    };

    const formatAmount = (value: number): string => {
        const absValue = Math.abs(value);
        return absValue.toLocaleString('en-IN', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        });
    };

    const sign = showSign ? (amount >= 0 ? '+' : '-') : (amount < 0 ? '-' : '');
    const formattedAmount = formatAmount(amount);
    const fontSize = getSize();
    const color = getColor();

    return (
        <View style={[styles.container, style]}>
            <Text
                style={[
                    styles.amount,
                    {
                        color,
                        fontSize: fontSize,
                        lineHeight: fontSize * 1.3,
                    },
                    textStyle,
                ]}
            >
                {sign}{currency}{formattedAmount}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    amount: {
        fontWeight: '700',
    },
});

export default AmountDisplay;
