import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Pressable,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAlert } from '../../context/AlertContext';
import {
    X,
    DollarSign,
    FileText,
    Calendar,
    Camera,
    Check,
    Repeat,
} from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useExpenseStore } from '../../stores/expenseStore';
import Colors from '../../constants/Colors';
import Button from '../../components/ui/Button';

export default function AddExpenseScreen() {
    const router = useRouter();
    const { addExpense, categories, fetchCategories, isLoading } = useExpenseStore();

    const [amount, setAmount] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
    const [description, setDescription] = useState('');
    const [expenseDate, setExpenseDate] = useState(new Date());
    const [isRecurring, setIsRecurring] = useState(false);
    const [recurringType, setRecurringType] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('MONTHLY');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const { showAlert } = useAlert();

    useEffect(() => {
        fetchCategories();
    }, []);

    const handlePickImage = async () => {
        try {
            const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (permissionResult.granted === false) {
                showAlert('Permission Required', 'Permission to access camera roll is required!');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [4, 5],
                quality: 0.5,
            });

            if (!result.canceled) {
                setPhotoUri(result.assets[0].uri);
            }
        } catch (error) {
            showAlert('Error', 'Error picking image');
        }
    };

    const handleSubmit = async () => {
        if (!amount || parseFloat(amount) <= 0) {
            showAlert('Error', 'Please enter a valid amount');
            return;
        }
        if (!selectedCategory) {
            showAlert('Error', 'Please select a category');
            return;
        }

        try {
            await addExpense({
                category_id: selectedCategory,
                amount: parseFloat(amount),
                description: description.trim() || undefined,
                expense_date: expenseDate.toISOString().split('T')[0],
                is_recurring: isRecurring,
                recurring_type: isRecurring ? recurringType : undefined,
                photo_uri: photoUri || undefined,
            });

            router.back();
        } catch (error) {
            showAlert('Error', 'Failed to add expense. Please try again.');
            console.error(error);
        }
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable onPress={() => router.back()} style={styles.closeButton}>
                    <X size={24} color={Colors.surface[700]} />
                </Pressable>
                <Text style={styles.headerTitle}>Add Expense</Text>
                <View style={{ width: 40 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Amount Input */}
                    <View style={styles.amountSection}>
                        <Text style={styles.amountLabel}>Amount</Text>
                        <View style={styles.amountInputContainer}>
                            <Text style={styles.currencySymbol}>₹</Text>
                            <TextInput
                                style={styles.amountInput}
                                placeholder="0.00"
                                placeholderTextColor={Colors.surface[300]}
                                value={amount}
                                onChangeText={setAmount}
                                keyboardType="numeric"
                            />
                        </View>
                    </View>

                    {/* Category Selection */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Category *</Text>
                        <View style={styles.categoryGrid}>
                            {categories.map((category) => (
                                <Pressable
                                    key={category.id}
                                    onPress={() => setSelectedCategory(category.id)}
                                    style={[
                                        styles.categoryItem,
                                        selectedCategory === category.id && {
                                            borderColor: category.color,
                                            backgroundColor: category.color + '15',
                                        },
                                    ]}
                                >
                                    <View
                                        style={[
                                            styles.categoryIcon,
                                            { backgroundColor: category.color + '20' },
                                        ]}
                                    >
                                        <View
                                            style={[
                                                styles.categoryDot,
                                                { backgroundColor: category.color },
                                            ]}
                                        />
                                    </View>
                                    <Text
                                        style={[
                                            styles.categoryName,
                                            selectedCategory === category.id && { color: category.color },
                                        ]}
                                        numberOfLines={1}
                                    >
                                        {category.name}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>
                    </View>

                    {/* Date */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Date</Text>
                        <Pressable
                            style={styles.dateButton}
                            onPress={() => setShowDatePicker(true)}
                        >
                            <Calendar size={20} color={Colors.surface[500]} />
                            <Text style={styles.dateText}>{formatDate(expenseDate)}</Text>
                        </Pressable>
                    </View>

                    {/* Description */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Description</Text>
                        <View style={styles.inputContainer}>
                            <FileText size={20} color={Colors.surface[400]} />
                            <TextInput
                                style={styles.input}
                                placeholder="What was this expense for?"
                                placeholderTextColor={Colors.surface[400]}
                                value={description}
                                onChangeText={setDescription}
                            />
                        </View>
                    </View>

                    {/* Recurring Toggle */}
                    <View style={styles.section}>
                        <Pressable
                            style={styles.recurringToggle}
                            onPress={() => setIsRecurring(!isRecurring)}
                        >
                            <View style={styles.recurringInfo}>
                                <View
                                    style={[
                                        styles.recurringIcon,
                                        isRecurring && { backgroundColor: Colors.primary[100] },
                                    ]}
                                >
                                    <Repeat
                                        size={20}
                                        color={isRecurring ? Colors.primary[500] : Colors.surface[400]}
                                    />
                                </View>
                                <View>
                                    <Text style={styles.recurringTitle}>Recurring Expense</Text>
                                    <Text style={styles.recurringSubtitle}>
                                        Repeat this expense automatically
                                    </Text>
                                </View>
                            </View>
                            <View
                                style={[
                                    styles.checkbox,
                                    isRecurring && styles.checkboxActive,
                                ]}
                            >
                                {isRecurring && <Check size={16} color={Colors.white} />}
                            </View>
                        </Pressable>

                        {isRecurring && (
                            <View style={styles.recurringOptions}>
                                {(['DAILY', 'WEEKLY', 'MONTHLY'] as const).map((type) => (
                                    <Pressable
                                        key={type}
                                        onPress={() => setRecurringType(type)}
                                        style={[
                                            styles.recurringChip,
                                            recurringType === type && styles.recurringChipActive,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.recurringChipText,
                                                recurringType === type && styles.recurringChipTextActive,
                                            ]}
                                        >
                                            {type.charAt(0) + type.slice(1).toLowerCase()}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        )}
                    </View>

                    {/* Attach Photo */}
                    <Pressable style={styles.attachButton} onPress={handlePickImage}>
                        {photoUri ? (
                            <>
                                <Image source={{ uri: photoUri }} style={styles.attachedImage} />
                                <View style={styles.changePhotoOverlay}>
                                    <Camera size={16} color={Colors.white} />
                                    <Text style={styles.changePhotoText}>Change</Text>
                                </View>
                            </>
                        ) : (
                            <>
                                <Camera size={20} color={Colors.warning[500]} />
                                <Text style={styles.attachButtonText}>Attach Receipt</Text>
                            </>
                        )}
                    </Pressable>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Submit Button */}
            <View style={styles.footer}>
                <Button
                    title="Save Expense"
                    onPress={handleSubmit}
                    loading={isLoading}
                    fullWidth
                    size="lg"
                    icon={<Check size={20} color={Colors.white} />}
                />
            </View>

            {/* Date Picker */}
            {showDatePicker && (
                <DateTimePicker
                    value={expenseDate}
                    mode="date"
                    display="default"
                    maximumDate={new Date()}
                    onChange={(event, date) => {
                        setShowDatePicker(false);
                        if (date) setExpenseDate(date);
                    }}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: Colors.surface[100],
    },
    closeButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: Colors.surface[50],
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.surface[900],
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 24,
    },
    amountSection: {
        alignItems: 'center',
        paddingVertical: 32,
        backgroundColor: Colors.warning[50],
    },
    amountLabel: {
        fontSize: 14,
        color: Colors.surface[500],
        marginBottom: 8,
    },
    amountInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    currencySymbol: {
        fontSize: 36,
        fontWeight: '800',
        color: Colors.warning[500],
    },
    amountInput: {
        fontSize: 48,
        fontWeight: '800',
        color: Colors.surface[900],
        minWidth: 100,
        textAlign: 'center',
    },
    section: {
        paddingHorizontal: 16,
        marginTop: 24,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[700],
        marginBottom: 12,
    },
    categoryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    categoryItem: {
        width: '31%',
        padding: 12,
        borderRadius: 14,
        backgroundColor: Colors.surface[50],
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    categoryIcon: {
        width: 44,
        height: 44,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    categoryDot: {
        width: 16,
        height: 16,
        borderRadius: 8,
    },
    categoryName: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.surface[700],
        textAlign: 'center',
    },
    dateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface[50],
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 54,
        gap: 12,
    },
    dateText: {
        fontSize: 16,
        color: Colors.surface[900],
        fontWeight: '500',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface[50],
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 54,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: Colors.surface[900],
        marginLeft: 12,
    },
    recurringToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.surface[50],
        borderRadius: 14,
        padding: 16,
    },
    recurringInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    recurringIcon: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: Colors.surface[100],
        justifyContent: 'center',
        alignItems: 'center',
    },
    recurringTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.surface[900],
    },
    recurringSubtitle: {
        fontSize: 13,
        color: Colors.surface[500],
        marginTop: 2,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: Colors.surface[300],
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkboxActive: {
        backgroundColor: Colors.primary[500],
        borderColor: Colors.primary[500],
    },
    recurringOptions: {
        flexDirection: 'row',
        marginTop: 12,
        gap: 10,
    },
    recurringChip: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: Colors.surface[100],
        alignItems: 'center',
    },
    recurringChipActive: {
        backgroundColor: Colors.primary[500],
    },
    recurringChipText: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[600],
    },
    recurringChipTextActive: {
        color: Colors.white,
    },
    attachButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 16,
        marginTop: 24,
        paddingVertical: 16,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: Colors.warning[200],
        borderStyle: 'dashed',
        backgroundColor: Colors.warning[50],
        gap: 8,
    },
    attachButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.warning[500],
    },
    attachedImage: {
        width: '100%',
        height: 200,
        borderRadius: 10,
    },
    changePhotoOverlay: {
        position: 'absolute',
        bottom: 10,
        right: 10,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    changePhotoText: {
        color: Colors.white,
        fontSize: 12,
        fontWeight: '600',
    },
    footer: {
        padding: 16,
        paddingBottom: 24,
        borderTopWidth: 1,
        borderTopColor: Colors.surface[100],
    },
});
