import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import Colors from '../../constants/Colors';

interface ProgressBarProps {
    progress: number; // 0-100
    height?: number;
    showLabel?: boolean;
    color?: string;
    backgroundColor?: string;
    animated?: boolean;
}

const ProgressBar: React.FC<ProgressBarProps> = ({
    progress,
    height = 8,
    showLabel = false,
    color = Colors.primary[500],
    backgroundColor = Colors.surface[200],
    animated = true,
}) => {
    const clampedProgress = Math.min(100, Math.max(0, progress));
    const animatedWidth = React.useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
        if (animated) {
            Animated.spring(animatedWidth, {
                toValue: clampedProgress,
                useNativeDriver: false,
                friction: 8,
                tension: 40,
            }).start();
        } else {
            animatedWidth.setValue(clampedProgress);
        }
    }, [clampedProgress, animated]);

    const getProgressColor = () => {
        if (clampedProgress >= 100) return Colors.success[500];
        if (clampedProgress >= 75) return Colors.success[400];
        if (clampedProgress >= 50) return Colors.primary[500];
        if (clampedProgress >= 25) return Colors.warning[500];
        return color;
    };

    return (
        <View style={styles.container}>
            <View
                style={[
                    styles.track,
                    {
                        height,
                        backgroundColor,
                        borderRadius: height / 2,
                    },
                ]}
            >
                <Animated.View
                    style={[
                        styles.fill,
                        {
                            height,
                            backgroundColor: getProgressColor(),
                            borderRadius: height / 2,
                            width: animatedWidth.interpolate({
                                inputRange: [0, 100],
                                outputRange: ['0%', '100%'],
                            }),
                        },
                    ]}
                />
            </View>
            {showLabel && (
                <Text style={styles.label}>{Math.round(clampedProgress)}%</Text>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    track: {
        width: '100%',
        overflow: 'hidden',
    },
    fill: {
        position: 'absolute',
        left: 0,
        top: 0,
    },
    label: {
        marginTop: 4,
        fontSize: 12,
        fontWeight: '600',
        color: Colors.surface[500],
        textAlign: 'right',
    },
});

export default ProgressBar;
