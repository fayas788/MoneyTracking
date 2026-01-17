import React from 'react';
import { View, StyleSheet, Animated, Easing, ViewStyle } from 'react-native';
import Colors from '../../constants/Colors';

interface SkeletonProps {
    width?: number | string;
    height?: number;
    borderRadius?: number;
    style?: ViewStyle;
}

const Skeleton: React.FC<SkeletonProps> = ({
    width = '100%',
    height = 20,
    borderRadius = 8,
    style,
}) => {
    const animatedValue = React.useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(animatedValue, {
                    toValue: 1,
                    duration: 1000,
                    easing: Easing.ease,
                    useNativeDriver: true,
                }),
                Animated.timing(animatedValue, {
                    toValue: 0,
                    duration: 1000,
                    easing: Easing.ease,
                    useNativeDriver: true,
                }),
            ])
        );
        animation.start();
        return () => animation.stop();
    }, []);

    const opacity = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [0.3, 0.7],
    });

    return (
        <Animated.View
            style={[
                styles.skeleton,
                {
                    width,
                    height,
                    borderRadius,
                    opacity,
                },
                style,
            ]}
        />
    );
};

// Card skeleton for loading states
export const CardSkeleton: React.FC = () => (
    <View style={styles.card}>
        <View style={styles.cardHeader}>
            <Skeleton width={48} height={48} borderRadius={24} />
            <View style={styles.cardHeaderText}>
                <Skeleton width={120} height={16} />
                <Skeleton width={80} height={12} style={{ marginTop: 8 }} />
            </View>
        </View>
        <View style={styles.cardBody}>
            <Skeleton width="60%" height={14} />
            <Skeleton width="40%" height={14} style={{ marginTop: 8 }} />
        </View>
        <Skeleton width="100%" height={8} borderRadius={4} style={{ marginTop: 12 }} />
    </View>
);

// List skeleton
export const ListSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
    <View>
        {Array.from({ length: count }).map((_, index) => (
            <CardSkeleton key={index} />
        ))}
    </View>
);

const styles = StyleSheet.create({
    skeleton: {
        backgroundColor: Colors.surface[200],
    },
    card: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        marginHorizontal: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cardHeaderText: {
        marginLeft: 12,
        flex: 1,
    },
    cardBody: {
        marginTop: 16,
    },
});

export default Skeleton;
