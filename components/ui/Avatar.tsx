import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Colors from '../../constants/Colors';
import { getInitials, getRandomColor } from '../../utils/formatters';

interface AvatarProps {
    name: string;
    size?: number;
    imageUri?: string;
    backgroundColor?: string;
    style?: ViewStyle;
}

const Avatar: React.FC<AvatarProps> = ({
    name,
    size = 48,
    imageUri,
    backgroundColor,
    style,
}) => {
    const initials = getInitials(name);
    const bgColor = backgroundColor || getAvatarColor(name);

    const containerStyle: ViewStyle = {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bgColor,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    };

    const textSize = size * 0.4;

    return (
        <View style={[containerStyle, style]}>
            <Text
                style={[
                    styles.initials,
                    { fontSize: textSize, lineHeight: textSize * 1.2 },
                ]}
            >
                {initials}
            </Text>
        </View>
    );
};

// Generate consistent color based on name
const getAvatarColor = (name: string): string => {
    const colors = [
        Colors.primary[500],
        Colors.success[500],
        Colors.warning[500],
        Colors.danger[400],
        '#8B5CF6',
        '#EC4899',
        '#F97316',
        '#06B6D4',
        '#6366F1',
        '#14B8A6',
    ];

    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
};

const styles = StyleSheet.create({
    initials: {
        color: Colors.white,
        fontWeight: '700',
        textAlign: 'center',
    },
});

export default Avatar;
