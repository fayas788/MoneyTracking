import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    FlatList,
    Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Check, Search } from 'lucide-react-native';
import Colors from '../../constants/Colors';
import { getUserProfile, updateCurrency } from '../../services/database/queries';

const CURRENCIES = [
    { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    { code: 'USD', symbol: '$', name: 'US Dollar' },
    { code: 'EUR', symbol: '€', name: 'Euro' },
    { code: 'GBP', symbol: '£', name: 'British Pound' },
    { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
    { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
    { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
    { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
    { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
];

export default function CurrencyScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [selectedCurrency, setSelectedCurrency] = useState('INR');

    useEffect(() => {
        loadCurrency();
    }, []);

    const loadCurrency = async () => {
        try {
            const profile = await getUserProfile();
            if (profile && profile.currency) {
                setSelectedCurrency(profile.currency);
            }
        } catch (error) {
            console.error('Error loading currency:', error);
        }
    };

    const handleSelectCurrency = async (code: string) => {
        try {
            await updateCurrency(code);
            setSelectedCurrency(code);
            Alert.alert('Success', `Currency updated to ${code}`, [
                { text: 'OK', onPress: () => router.back() }
            ]);
        } catch (error) {
            Alert.alert('Error', 'Failed to update currency');
        }
    };

    const renderItem = ({ item }: { item: typeof CURRENCIES[0] }) => {
        const isSelected = item.code === selectedCurrency;

        return (
            <Pressable
                style={({ pressed }) => [
                    styles.item,
                    pressed && styles.itemPressed,
                    isSelected && styles.itemSelected,
                ]}
                onPress={() => handleSelectCurrency(item.code)}
            >
                <View style={styles.itemLeft}>
                    <View style={[styles.symbolContainer, isSelected && styles.symbolContainerSelected]}>
                        <Text style={[styles.symbolText, isSelected && styles.symbolTextSelected]}>
                            {item.symbol}
                        </Text>
                    </View>
                    <View>
                        <Text style={[styles.itemCode, isSelected && styles.itemCodeSelected]}>
                            {item.code}
                        </Text>
                        <Text style={styles.itemName}>{item.name}</Text>
                    </View>
                </View>
                {isSelected && (
                    <View style={styles.checkContainer}>
                        <Check size={20} color={Colors.primary[500]} />
                    </View>
                )}
            </Pressable>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* Header */}
            <LinearGradient
                colors={[Colors.surface[800], Colors.surface[900]]}
                style={[styles.header, { paddingTop: insets.top + 10 }]}
            >
                <View style={styles.headerRow}>
                    <Pressable onPress={() => router.back()} style={styles.backButton}>
                        <ArrowLeft size={24} color={Colors.white} />
                    </Pressable>
                    <Text style={styles.headerTitle}>Select Currency</Text>
                    <View style={{ width: 24 }} />
                </View>
            </LinearGradient>

            <FlatList
                data={CURRENCIES}
                keyExtractor={(item) => item.code}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.surface[50],
    },
    header: {
        paddingBottom: 20,
        paddingHorizontal: 20,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: Colors.white,
    },
    listContent: {
        padding: 16,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: Colors.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.surface[200],
    },
    itemPressed: {
        backgroundColor: Colors.surface[50],
    },
    itemSelected: {
        borderColor: Colors.primary[500],
        backgroundColor: Colors.primary[50],
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    symbolContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: Colors.surface[100],
        justifyContent: 'center',
        alignItems: 'center',
    },
    symbolContainerSelected: {
        backgroundColor: Colors.primary[100],
    },
    symbolText: {
        fontSize: 20,
        fontWeight: '600',
        color: Colors.surface[600],
    },
    symbolTextSelected: {
        color: Colors.primary[600],
    },
    itemCode: {
        fontSize: 16,
        fontWeight: '700',
        color: Colors.surface[900],
        marginBottom: 2,
    },
    itemCodeSelected: {
        color: Colors.primary[700],
    },
    itemName: {
        fontSize: 14,
        color: Colors.surface[500],
    },
    checkContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: Colors.white,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.primary[200],
    },
    separator: {
        height: 12,
    },
});
