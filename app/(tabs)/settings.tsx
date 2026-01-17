import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    Switch,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import {
    User,
    Lock,
    Fingerprint,
    Bell,
    Palette,
    Globe,
    Database,
    Download,
    Upload,
    Trash2,
    ChevronRight,
    Shield,
    CircleDollarSign,
    Moon,
    Info,
    HelpCircle,
    Star,
} from 'lucide-react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useAuthStore } from '../../stores/authStore';
import Colors from '../../constants/Colors';
import { useAlert } from '../../context/AlertContext';

interface SettingItemProps {
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    rightElement?: React.ReactNode;
    danger?: boolean;
}

const SettingItem: React.FC<SettingItemProps> = ({
    icon,
    title,
    subtitle,
    onPress,
    rightElement,
    danger,
}) => (
    <Pressable
        onPress={onPress}
        style={({ pressed }) => [
            styles.settingItem,
            pressed && onPress && styles.settingItemPressed,
        ]}
    >
        <View
            style={[
                styles.settingIcon,
                { backgroundColor: danger ? Colors.danger[50] : Colors.primary[50] },
            ]}
        >
            {React.cloneElement(icon as React.ReactElement<{ size?: number; color?: string }>, {
                size: 20,
                color: danger ? Colors.danger[500] : Colors.primary[500],
            })}
        </View>
        <View style={styles.settingContent}>
            <Text style={[styles.settingTitle, danger && { color: Colors.danger[500] }]}>
                {title}
            </Text>
            {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
        {rightElement || (onPress && <ChevronRight size={20} color={Colors.surface[400]} />)}
    </Pressable>
);

export default function SettingsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { isBiometricEnabled, enableBiometric, disableBiometric, logout } = useAuthStore();
    const { showAlert } = useAlert();
    const { colorScheme, toggleColorScheme } = useColorScheme();

    const [notifications, setNotifications] = useState(true);

    const handleBiometricToggle = async (value: boolean) => {
        if (value) {
            const hasHardware = await LocalAuthentication.hasHardwareAsync();
            const isEnrolled = await LocalAuthentication.isEnrolledAsync();

            if (!hasHardware) {
                showAlert('Not Supported', 'Your device does not support biometric authentication.');
                return;
            }

            if (!isEnrolled) {
                showAlert('Not Set Up', 'Please set up fingerprint or face ID in your device settings first.');
                return;
            }

            const success = await enableBiometric();
            if (!success) {
                showAlert('Failed', 'Could not enable biometric authentication.');
            }
        } else {
            await disableBiometric();
        }
    };

    const handleClearData = () => {
        showAlert(
            'Clear All Data',
            'This will permanently delete all your data. This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const { clearAllData } = require('../../services/database/queries');
                            await clearAllData();
                            showAlert('Success', 'All data has been cleared.');
                            // Optionally reload app or state? For now just alert.
                        } catch (error) {
                            showAlert('Error', 'Failed to clear data.');
                            console.error(error);
                        }
                    },
                },
            ]
        );
    };

    const handleLogout = () => {
        showAlert(
            'Lock App',
            'Are you sure you want to lock the app?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Lock',
                    onPress: () => {
                        logout();
                        router.replace('/(auth)/login');
                    },
                },
            ]
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <StatusBar style="light" />
            {/* Header */}
            <LinearGradient
                colors={[Colors.surface[800], Colors.surface[900]]}
                style={[styles.header, { paddingTop: insets.top + 20 }]}
            >
                <Text style={styles.headerTitle}>Settings</Text>
                <Text style={styles.headerSubtitle}>Customize your experience</Text>
            </LinearGradient>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Account Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Account</Text>
                    <View style={styles.sectionCard}>
                        <SettingItem
                            icon={<User />}
                            title="Profile"
                            subtitle="Manage your profile info"
                            onPress={() => router.push('/settings/profile')}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<Lock />}
                            title="Change PIN"
                            subtitle="Update your security PIN"
                            onPress={() => router.push({ pathname: '/setup-pin', params: { isChangeMode: 'true' } })}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<Fingerprint />}
                            title="Biometric Login"
                            subtitle={isBiometricEnabled ? 'Enabled' : 'Disabled'}
                            rightElement={
                                <Switch
                                    value={isBiometricEnabled}
                                    onValueChange={handleBiometricToggle}
                                    trackColor={{ false: Colors.surface[200], true: Colors.primary[200] }}
                                    thumbColor={isBiometricEnabled ? Colors.primary[500] : Colors.surface[400]}
                                />
                            }
                        />
                    </View>
                </View>

                {/* Preferences Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Preferences</Text>
                    <View style={styles.sectionCard}>
                        <SettingItem
                            icon={<CircleDollarSign />}
                            title="Currency"
                            subtitle="Choose your currency"
                            onPress={() => router.push('/settings/currency')}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<Bell />}
                            title="Notifications"
                            subtitle={notifications ? 'Enabled' : 'Disabled'}
                            rightElement={
                                <Switch
                                    value={notifications}
                                    onValueChange={setNotifications}
                                    trackColor={{ false: Colors.surface[200], true: Colors.primary[200] }}
                                    thumbColor={notifications ? Colors.primary[500] : Colors.surface[400]}
                                />
                            }
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<Moon />}
                            title="Dark Mode"
                            subtitle={colorScheme === 'dark' ? 'Enabled' : 'Disabled'}
                            rightElement={
                                <Switch
                                    value={colorScheme === 'dark'}
                                    onValueChange={toggleColorScheme}
                                    trackColor={{ false: Colors.surface[200], true: Colors.primary[200] }}
                                    thumbColor={colorScheme === 'dark' ? Colors.primary[500] : Colors.surface[400]}
                                />
                            }
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<Palette />}
                            title="Categories"
                            subtitle="Manage expense categories"
                            onPress={() => router.push('/settings/categories')}
                        />
                    </View>
                </View>

                {/* Data Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Data Management</Text>
                    <View style={styles.sectionCard}>
                        <SettingItem
                            icon={<Database />}
                            title="Data Backup"
                            subtitle="Export or import data"
                            onPress={() => router.push('/settings/backup')}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<Upload />}
                            title="Restore Data"
                            subtitle="Import from backup file"
                            onPress={() => { }}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<Trash2 />}
                            title="Clear All Data"
                            subtitle="Delete all records"
                            onPress={handleClearData}
                            danger
                        />
                    </View>
                </View>

                {/* About Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>About</Text>
                    <View style={styles.sectionCard}>
                        <SettingItem
                            icon={<Info />}
                            title="App Version"
                            subtitle="1.0.0"
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<HelpCircle />}
                            title="Help & Support"
                            onPress={() => { }}
                        />
                        <View style={styles.divider} />
                        <SettingItem
                            icon={<Star />}
                            title="Rate App"
                            onPress={() => { }}
                        />
                    </View>
                </View>

                {/* Lock App Button */}
                <Pressable style={styles.lockButton} onPress={handleLogout}>
                    <Shield size={20} color={Colors.danger[500]} />
                    <Text style={styles.lockButtonText}>Lock App</Text>
                </Pressable>

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.surface[50],
    },
    header: {
        paddingTop: 16,
        paddingBottom: 20,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: '800',
        color: Colors.white,
        marginBottom: 4,
    },
    headerSubtitle: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingTop: 16,
    },
    section: {
        marginTop: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[500],
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
        paddingHorizontal: 20,
    },
    sectionCard: {
        backgroundColor: Colors.white,
        marginHorizontal: 16,
        borderRadius: 16,
        elevation: 1,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    settingItemPressed: {
        backgroundColor: Colors.surface[50],
    },
    settingIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingContent: {
        flex: 1,
        marginLeft: 12,
    },
    settingTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.surface[900],
    },
    settingSubtitle: {
        fontSize: 13,
        color: Colors.surface[500],
        marginTop: 2,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.surface[100],
        marginLeft: 68,
    },
    lockButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 16,
        marginTop: 32,
        paddingVertical: 16,
        backgroundColor: Colors.danger[50],
        borderRadius: 14,
        gap: 8,
    },
    lockButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.danger[500],
    },
});
