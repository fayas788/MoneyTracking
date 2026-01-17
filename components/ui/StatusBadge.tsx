import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { BORROW_STATUS } from '../../constants/config';

interface StatusBadgeProps {
    status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
    size?: 'sm' | 'md';
    style?: ViewStyle;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', style }) => {
    const config = BORROW_STATUS[status] || BORROW_STATUS.PENDING;

    return (
        <View
            style={[
                styles.container,
                {
                    backgroundColor: config.bgColor,
                    paddingVertical: size === 'sm' ? 2 : 4,
                    paddingHorizontal: size === 'sm' ? 8 : 12,
                },
                style,
            ]}
        >
            <View
                style={[
                    styles.dot,
                    { backgroundColor: config.color },
                    size === 'sm' && { width: 6, height: 6 },
                ]}
            />
            <Text
                style={[
                    styles.text,
                    { color: config.color },
                    size === 'sm' && { fontSize: 11 },
                ]}
            >
                {config.label}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        alignSelf: 'flex-start',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    text: {
        fontSize: 12,
        fontWeight: '600',
    },
});

export default StatusBadge;
