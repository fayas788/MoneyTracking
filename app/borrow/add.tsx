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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAlert } from '../../context/AlertContext';
import * as ImagePicker from 'expo-image-picker';
import {
    X,
    ArrowUpRight,
    ArrowDownLeft,
    User,
    Phone,
    DollarSign,
    Percent,
    Calendar,
    FileText,
    Camera,
    Check,
} from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useBorrowStore } from '../../stores/borrowStore';
import Colors from '../../constants/Colors';
import Button from '../../components/ui/Button';

export default function AddBorrowScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const insets = useSafeAreaInsets();
    const { addBorrow, updateBorrow, borrows, isLoading } = useBorrowStore();
    const { showAlert } = useAlert();

    const isEditing = params.isEditing === 'true';
    const borrowId = params.id ? parseInt(params.id as string) : null;
    const existingBorrow = borrowId ? borrows.find(b => b.id === borrowId) : null;

    const [type, setType] = useState<'LENT' | 'BORROWED'>('LENT');
    const [personName, setPersonName] = useState('');
    const [personPhone, setPersonPhone] = useState('');
    const [amount, setAmount] = useState('');
    // const [interestRate, setInterestRate] = useState(''); // Removed as per request
    // const [description, setDescription] = useState(''); // Removed as per request
    const [borrowDate, setBorrowDate] = useState(new Date());
    const [dueDate, setDueDate] = useState<Date | null>(null);
    const [showBorrowDatePicker, setShowBorrowDatePicker] = useState(false);
    const [showDueDatePicker, setShowDueDatePicker] = useState(false);
    const [photoUri, setPhotoUri] = useState<string | null>(null);

    useEffect(() => {
        if (isEditing && existingBorrow) {
            setType(existingBorrow.type);
            setPersonName(existingBorrow.person_name);
            setPersonPhone(existingBorrow.person_phone || '');
            setAmount(existingBorrow.amount.toString());
            setBorrowDate(new Date(existingBorrow.borrow_date));
            if (existingBorrow.due_date) {
                setDueDate(new Date(existingBorrow.due_date));
            }
            if (existingBorrow.photo_uri) {
                setPhotoUri(existingBorrow.photo_uri);
            }
        }
    }, [isEditing, existingBorrow]);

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
                aspect: [4, 3],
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
        // Validation
        if (!personName.trim()) {
            showAlert('Error', 'Please enter person name');
            return;
        }
        if (!amount || parseFloat(amount) <= 0) {
            showAlert('Error', 'Please enter a valid amount');
            return;
        }

        try {
            const borrowData = {
                type,
                person_name: personName.trim(),
                person_phone: personPhone.trim() || undefined,
                amount: parseFloat(amount),
                interest_rate: 0, // Default to 0
                description: undefined, // Removed
                borrow_date: borrowDate.toISOString().split('T')[0],
                due_date: dueDate ? dueDate.toISOString().split('T')[0] : undefined,
                photo_uri: photoUri || undefined,
            };

            if (isEditing && borrowId) {
                await updateBorrow(borrowId, borrowData);
            } else {
                await addBorrow(borrowData);
            }

            router.back();
        } catch (error) {
            showAlert('Error', 'Failed to save record. Please try again.');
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
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable onPress={() => router.back()} style={styles.closeButton}>
                    <X size={24} color={Colors.surface[700]} />
                </Pressable>
                <Text style={styles.headerTitle}>{isEditing ? 'Edit Transaction' : 'Add Transaction'}</Text>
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
                    {/* Type Selector */}
                    <View style={styles.typeSelector}>
                        <Pressable
                            onPress={() => setType('LENT')}
                            style={[
                                styles.typeButton,
                                type === 'LENT' && styles.typeButtonActiveLent,
                            ]}
                        >
                            <ArrowUpRight
                                size={22}
                                color={type === 'LENT' ? Colors.white : Colors.success[500]}
                            />
                            <Text
                                style={[
                                    styles.typeButtonText,
                                    type === 'LENT' && styles.typeButtonTextActive,
                                    type === 'LENT' ? {} : { color: Colors.success[500] },
                                ]}
                            >
                                I Lent
                            </Text>
                        </Pressable>
                        <Pressable
                            onPress={() => setType('BORROWED')}
                            style={[
                                styles.typeButton,
                                type === 'BORROWED' && styles.typeButtonActiveBorrowed,
                            ]}
                        >
                            <ArrowDownLeft
                                size={22}
                                color={type === 'BORROWED' ? Colors.white : Colors.danger[500]}
                            />
                            <Text
                                style={[
                                    styles.typeButtonText,
                                    type === 'BORROWED' && styles.typeButtonTextActive,
                                    type === 'BORROWED' ? {} : { color: Colors.danger[500] },
                                ]}
                            >
                                I Borrowed
                            </Text>
                        </Pressable>
                    </View>

                    {/* Form */}
                    <View style={styles.form}>
                        {/* Person Name */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Person Name *</Text>
                            <View style={styles.inputContainer}>
                                <User size={20} color={Colors.surface[400]} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter name"
                                    placeholderTextColor={Colors.surface[400]}
                                    value={personName}
                                    onChangeText={setPersonName}
                                />
                            </View>
                        </View>

                        {/* Phone Number */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Phone Number</Text>
                            <View style={styles.inputContainer}>
                                <Phone size={20} color={Colors.surface[400]} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter phone number"
                                    placeholderTextColor={Colors.surface[400]}
                                    value={personPhone}
                                    onChangeText={setPersonPhone}
                                    keyboardType="phone-pad"
                                />
                            </View>
                        </View>

                        {/* Amount */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Amount *</Text>
                            <View style={styles.inputContainer}>
                                <Text style={styles.currencySymbol}>₹</Text>
                                <TextInput
                                    style={[styles.input, styles.amountInput]}
                                    placeholder="0.00"
                                    placeholderTextColor={Colors.surface[400]}
                                    value={amount}
                                    onChangeText={setAmount}
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>

                        {/* Dates Row */}
                        <View style={styles.dateRow}>
                            {/* Borrow Date */}
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.label}>Date *</Text>
                                <Pressable
                                    style={styles.dateButton}
                                    onPress={() => setShowBorrowDatePicker(true)}
                                >
                                    <Calendar size={20} color={Colors.surface[400]} />
                                    <Text style={styles.dateText}>{formatDate(borrowDate)}</Text>
                                </Pressable>
                            </View>

                            {/* Due Date */}
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.label}>Due Date</Text>
                                <Pressable
                                    style={styles.dateButton}
                                    onPress={() => setShowDueDatePicker(true)}
                                >
                                    <Calendar size={20} color={Colors.surface[400]} />
                                    <Text style={[styles.dateText, !dueDate && { color: Colors.surface[400] }]}>
                                        {dueDate ? formatDate(dueDate) : 'Set date'}
                                    </Text>
                                </Pressable>
                            </View>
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
                                    <Camera size={20} color={Colors.primary[500]} />
                                    <Text style={styles.attachButtonText}>Attach Photo</Text>
                                </>
                            )}
                        </Pressable>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Submit Button */}
            <View style={styles.footer}>
                <Button
                    title="Save Transaction"
                    onPress={handleSubmit}
                    loading={isLoading}
                    fullWidth
                    size="lg"
                    icon={<Check size={20} color={Colors.white} />}
                />
            </View>

            {/* Date Pickers */}
            {showBorrowDatePicker && (
                <DateTimePicker
                    value={borrowDate}
                    mode="date"
                    display="default"
                    onChange={(event, date) => {
                        setShowBorrowDatePicker(false);
                        if (date) setBorrowDate(date);
                    }}
                />
            )}
            {showDueDatePicker && (
                <DateTimePicker
                    value={dueDate || new Date()}
                    mode="date"
                    display="default"
                    minimumDate={borrowDate}
                    onChange={(event, date) => {
                        setShowDueDatePicker(false);
                        if (date) setDueDate(date);
                    }}
                />
            )}
        </View>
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
    typeSelector: {
        flexDirection: 'row',
        padding: 16,
        gap: 12,
    },
    typeButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 14,
        backgroundColor: Colors.surface[50],
        gap: 8,
        borderWidth: 2,
        borderColor: Colors.surface[100],
    },
    typeButtonActiveLent: {
        backgroundColor: Colors.success[500],
        borderColor: Colors.success[500],
    },
    typeButtonActiveBorrowed: {
        backgroundColor: Colors.danger[500],
        borderColor: Colors.danger[500],
    },
    typeButtonText: {
        fontSize: 16,
        fontWeight: '700',
    },
    typeButtonTextActive: {
        color: Colors.white,
    },
    form: {
        paddingHorizontal: 16,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[700],
        marginBottom: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface[50],
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 54,
        borderWidth: 1,
        borderColor: Colors.surface[100],
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: Colors.surface[900],
        marginLeft: 12,
    },
    currencySymbol: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.surface[500],
    },
    amountInput: {
        fontSize: 24,
        fontWeight: '700',
    },
    inputSuffix: {
        fontSize: 14,
        color: Colors.surface[400],
    },
    dateRow: {
        flexDirection: 'row',
        gap: 12,
    },
    dateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface[50],
        borderRadius: 14,
        paddingHorizontal: 16,
        height: 54,
        borderWidth: 1,
        borderColor: Colors.surface[100],
        gap: 12,
    },
    dateText: {
        fontSize: 15,
        color: Colors.surface[900],
        fontWeight: '500',
    },
    textAreaContainer: {
        height: 100,
        alignItems: 'flex-start',
        paddingTop: 14,
    },
    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },
    attachButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: Colors.primary[200],
        borderStyle: 'dashed',
        backgroundColor: Colors.primary[50],
        gap: 8,
    },
    attachButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: Colors.primary[500],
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
