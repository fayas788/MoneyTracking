import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import Colors from '../../constants/Colors';

interface EmptyStateProps {
    title: string;
    message: string;
    icon?: React.ReactNode;
    action?: React.ReactNode;
}

const EmptyState: React.FC<EmptyStateProps> = ({
    title,
    message,
    icon,
    action,
}) => {
    return (
        <View style={styles.container}>
            {icon && <View style={styles.iconContainer}>{icon}</View>}
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            {action && <View style={styles.actionContainer}>{action}</View>}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32,
    },
    iconContainer: {
        marginBottom: 24,
        opacity: 0.6,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.surface[800],
        textAlign: 'center',
        marginBottom: 8,
    },
    message: {
        fontSize: 14,
        color: Colors.surface[500],
        textAlign: 'center',
        lineHeight: 22,
        maxWidth: 280,
    },
    actionContainer: {
        marginTop: 24,
    },
});

export default EmptyState;
