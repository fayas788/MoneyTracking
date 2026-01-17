import React from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../constants/Colors';

interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'success' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    loading?: boolean;
    icon?: React.ReactNode;
    iconPosition?: 'left' | 'right';
    fullWidth?: boolean;
    style?: ViewStyle;
    textStyle?: TextStyle;
}

const Button: React.FC<ButtonProps> = ({
    title,
    onPress,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    icon,
    iconPosition = 'left',
    fullWidth = false,
    style,
    textStyle,
}) => {
    const getContainerStyle = (): ViewStyle => {
        const baseStyle: ViewStyle = {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 12,
            opacity: disabled ? 0.5 : 1,
        };

        // Size styles
        switch (size) {
            case 'sm':
                baseStyle.paddingVertical = 8;
                baseStyle.paddingHorizontal = 16;
                break;
            case 'lg':
                baseStyle.paddingVertical = 16;
                baseStyle.paddingHorizontal = 32;
                break;
            default:
                baseStyle.paddingVertical = 12;
                baseStyle.paddingHorizontal = 24;
        }

        if (fullWidth) {
            baseStyle.width = '100%';
        }

        // Variant styles
        switch (variant) {
            case 'outline':
                baseStyle.backgroundColor = 'transparent';
                baseStyle.borderWidth = 2;
                baseStyle.borderColor = Colors.primary[500];
                break;
            case 'ghost':
                baseStyle.backgroundColor = 'transparent';
                break;
            case 'danger':
                baseStyle.backgroundColor = Colors.danger[500];
                break;
            case 'success':
                baseStyle.backgroundColor = Colors.success[500];
                break;
            case 'secondary':
                baseStyle.backgroundColor = Colors.surface[100];
                break;
            default:
                baseStyle.backgroundColor = Colors.primary[500];
        }

        return baseStyle;
    };

    const getTextStyle = (): TextStyle => {
        const baseStyle: TextStyle = {
            fontWeight: '600',
        };

        // Size styles
        switch (size) {
            case 'sm':
                baseStyle.fontSize = 14;
                break;
            case 'lg':
                baseStyle.fontSize = 18;
                break;
            default:
                baseStyle.fontSize = 16;
        }

        // Variant styles
        switch (variant) {
            case 'outline':
            case 'ghost':
                baseStyle.color = Colors.primary[500];
                break;
            case 'secondary':
                baseStyle.color = Colors.surface[700];
                break;
            default:
                baseStyle.color = Colors.white;
        }

        return baseStyle;
    };

    const isPrimary = variant === 'primary';

    const content = (
        <View style={[getContainerStyle(), style]}>
            {icon && iconPosition === 'left' && <View style={{ marginRight: 8 }}>{icon}</View>}
            <Text style={[getTextStyle(), textStyle]}>
                {loading ? 'Loading...' : title}
            </Text>
            {icon && iconPosition === 'right' && <View style={{ marginLeft: 8 }}>{icon}</View>}
        </View>
    );

    if (isPrimary && !disabled) {
        return (
            <Pressable
                onPress={onPress}
                disabled={disabled || loading}
                style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
            >
                <LinearGradient
                    colors={[Colors.primary[500], Colors.primary[600]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[getContainerStyle(), style]}
                >
                    {icon && iconPosition === 'left' && <View style={{ marginRight: 8 }}>{icon}</View>}
                    <Text style={[getTextStyle(), textStyle]}>
                        {loading ? 'Loading...' : title}
                    </Text>
                    {icon && iconPosition === 'right' && <View style={{ marginLeft: 8 }}>{icon}</View>}
                </LinearGradient>
            </Pressable>
        );
    }

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || loading}
            style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
        >
            {content}
        </Pressable>
    );
};

export default Button;
