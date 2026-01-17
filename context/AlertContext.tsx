import React, { createContext, useContext, useState, useCallback } from 'react';
import { StyleSheet, View, Text, Modal, Pressable, Animated } from 'react-native';
import { BlurView } from 'expo-blur';
import Colors from '../constants/Colors';

type AlertButton = {
    text: string;
    onPress?: () => void;
    style?: 'default' | 'cancel' | 'destructive';
};

type AlertOptions = {
    cancelable?: boolean;
};

interface AlertContextType {
    showAlert: (title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) => void;
    hideAlert: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const useAlert = () => {
    const context = useContext(AlertContext);
    if (!context) {
        throw new Error('useAlert must be used within an AlertProvider');
    }
    return context;
};

export const AlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [visible, setVisible] = useState(false);
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [buttons, setButtons] = useState<AlertButton[]>([]);
    const [options, setOptions] = useState<AlertOptions>({});

    const [fadeAnim] = useState(new Animated.Value(0));
    const [scaleAnim] = useState(new Animated.Value(0.9));

    const showAlert = useCallback((
        title: string,
        message: string = '',
        buttons: AlertButton[] = [{ text: 'OK', style: 'default' }],
        options: AlertOptions = { cancelable: false }
    ) => {
        setTitle(title);
        setMessage(message);
        setButtons(buttons);
        setOptions(options);
        setVisible(true);

        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 8,
                tension: 40,
                useNativeDriver: true,
            }),
        ]).start();
    }, [fadeAnim, scaleAnim]);

    const hideAlert = useCallback(() => {
        Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
        }).start(() => {
            setVisible(false);
            scaleAnim.setValue(0.9);
        });
    }, [fadeAnim, scaleAnim]);

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert }}>
            {children}
            <Modal
                transparent
                visible={visible}
                animationType="none"
                statusBarTranslucent
                onRequestClose={() => options.cancelable && hideAlert()}
            >
                <View style={styles.overlay}>
                    <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
                        <View style={styles.backdropFill} />
                    </Animated.View>

                    <Animated.View
                        style={[
                            styles.alertContainer,
                            {
                                opacity: fadeAnim,
                                transform: [{ scale: scaleAnim }]
                            }
                        ]}
                    >
                        <View style={styles.contentContainer}>
                            <Text style={styles.title}>{title}</Text>
                            {message ? <Text style={styles.message}>{message}</Text> : null}
                        </View>

                        <View style={[
                            styles.buttonContainer,
                            buttons.length > 2 && styles.buttonContainerVertical
                        ]}>
                            {buttons.map((btn, index) => (
                                <Pressable
                                    key={index}
                                    style={({ pressed }) => [
                                        styles.button,
                                        buttons.length > 2 ? styles.buttonVertical : styles.buttonHorizontal,
                                        btn.style === 'destructive' && styles.buttonDestructive,
                                        btn.style === 'cancel' && styles.buttonCancel,
                                        pressed && styles.buttonPressed,
                                        // Add separator border if horizontal and not last
                                        index < buttons.length - 1 && buttons.length <= 2 && styles.buttonBorderRight,
                                        // Add separator border if vertical and not last
                                        index < buttons.length - 1 && buttons.length > 2 && styles.buttonBorderBottom,
                                    ]}
                                    onPress={() => {
                                        hideAlert();
                                        if (btn.onPress) btn.onPress();
                                    }}
                                >
                                    <Text style={[
                                        styles.buttonText,
                                        btn.style === 'destructive' && styles.textDestructive,
                                        btn.style === 'cancel' && styles.textCancel,
                                        btn.style === 'default' && styles.textDefault
                                    ]}>
                                        {btn.text}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>
                    </Animated.View>
                </View>
            </Modal>
        </AlertContext.Provider>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    backdropFill: {
        flex: 1,
        backgroundColor: 'black',
        opacity: 0.5,
    },
    alertContainer: {
        width: '85%',
        maxWidth: 340,
        backgroundColor: Colors.white,
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
    },
    contentContainer: {
        padding: 24,
        alignItems: 'center',
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.surface[900],
        marginBottom: 8,
        textAlign: 'center',
    },
    message: {
        fontSize: 14,
        color: Colors.surface[600],
        textAlign: 'center',
        lineHeight: 20,
    },
    buttonContainer: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: Colors.surface[200],
    },
    buttonContainerVertical: {
        flexDirection: 'column',
    },
    button: {
        paddingVertical: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonHorizontal: {
        flex: 1,
    },
    buttonVertical: {
        width: '100%',
    },
    buttonDestructive: {
        // backgroundColor: Colors.danger[50],
    },
    buttonCancel: {
        // backgroundColor: Colors.surface[50],
    },
    buttonPressed: {
        backgroundColor: Colors.surface[100],
    },
    buttonBorderRight: {
        borderRightWidth: 1,
        borderRightColor: Colors.surface[200],
    },
    buttonBorderBottom: {
        borderBottomWidth: 1,
        borderBottomColor: Colors.surface[200],
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    textDefault: {
        color: Colors.primary[600],
    },
    textDestructive: {
        color: Colors.danger[600],
    },
    textCancel: {
        color: Colors.surface[500],
        fontWeight: '500',
    },
});
