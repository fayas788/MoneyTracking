import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Colors from '../../constants/Colors';

interface QuickStatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    color?: string;
    onPress?: () => void;
}

const QuickStatCard: React.FC<QuickStatCardProps> = ({
    title,
    value,
    icon,
    color = Colors.primary[500],
    onPress,
}) => {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.container,
                pressed && onPress && styles.pressed,
            ]}
        >
            <View style={[styles.iconContainer, { backgroundColor: color + '15' }]}>
                {icon && React.isValidElement(icon)
                    ? React.cloneElement(icon as React.ReactElement<{ color?: string; size?: number }>, { color, size: 22 })
                    : icon}
            </View>
            <Text style={styles.value}>{value}</Text>
            <Text style={styles.title}>{title}</Text>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        flex: 1,
        elevation: 2,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
    },
    pressed: {
        opacity: 0.9,
        transform: [{ scale: 0.98 }],
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    value: {
        fontSize: 22,
        fontWeight: '800',
        color: Colors.surface[900],
        marginBottom: 4,
    },
    title: {
        fontSize: 12,
        color: Colors.surface[500],
        textAlign: 'center',
    },
});

export default QuickStatCard;
