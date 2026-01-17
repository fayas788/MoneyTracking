import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    FlatList,
    TextInput,
    Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Plus, Trash2, Edit2, X } from 'lucide-react-native';

import Colors from '../../constants/Colors';
import { getAllCategories, createCategory, updateCategory, deleteCategory } from '../../services/database/queries';
import { useAlert } from '../../context/AlertContext';
import {
    Utensils,
    Car,
    Lightbulb,
    Home,
    ShoppingBag,
    HeartPulse,
    Gamepad2,
    GraduationCap,
    Briefcase,
    CreditCard,
    ShoppingCart,
    Sparkles,
    CircleDollarSign,
    Plane,
    Wifi,
    Smartphone,
    Gift,
    Coffee,
    Music,
    Film,
} from 'lucide-react-native';

const ICONS = {
    'utensils': Utensils,
    'car': Car,
    'lightbulb': Lightbulb,
    'home': Home,
    'shopping-bag': ShoppingBag,
    'heart-pulse': HeartPulse,
    'gamepad-2': Gamepad2,
    'graduation-cap': GraduationCap,
    'briefcase': Briefcase,
    'credit-card': CreditCard,
    'shopping-cart': ShoppingCart,
    'sparkles': Sparkles,
    'circle-dollar-sign': CircleDollarSign,
    'plane': Plane,
    'wifi': Wifi,
    'smartphone': Smartphone,
    'gift': Gift,
    'coffee': Coffee,
    'music': Music,
    'film': Film,
};

const COLORS = [
    '#EF4444', '#F97316', '#F59E0B', '#84CC16', '#10B981',
    '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#D946EF',
    '#EC4899', '#64748B'
];

interface Category {
    id: number;
    name: string;
    icon: string;
    color: string;
    budget_limit: number;
    is_default: number;
}

export default function CategoriesScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { showAlert } = useAlert();
    const [categories, setCategories] = useState<Category[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);

    // Form state
    const [name, setName] = useState('');
    const [selectedIcon, setSelectedIcon] = useState('circle-dollar-sign');
    const [selectedColor, setSelectedColor] = useState(COLORS[0]);
    const [budgetLimit, setBudgetLimit] = useState('');

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            const data = await getAllCategories();
            setCategories(data);
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    };

    const handleOpenModal = (category?: Category) => {
        if (category) {
            setEditingCategory(category);
            setName(category.name);
            setSelectedIcon(category.icon);
            setSelectedColor(category.color);
            setBudgetLimit(category.budget_limit > 0 ? category.budget_limit.toString() : '');
        } else {
            setEditingCategory(null);
            setName('');
            setSelectedIcon('circle-dollar-sign');
            setSelectedColor(COLORS[0]);
            setBudgetLimit('');
        }
        setModalVisible(true);
    };

    const handleSave = async () => {
        if (!name.trim()) {
            showAlert('Error', 'Category name is required');
            return;
        }

        try {
            const limit = parseFloat(budgetLimit) || 0;
            if (editingCategory) {
                await updateCategory(editingCategory.id, name, selectedIcon, selectedColor, limit);
            } else {
                await createCategory(name, selectedIcon, selectedColor, limit);
            }
            setModalVisible(false);
            loadCategories();
        } catch (error) {
            console.error('Error saving category:', error);
            showAlert('Error', 'Failed to save category');
        }
    };

    const handleDelete = (category: Category) => {
        showAlert(
            'Delete Category',
            `Are you sure you want to delete "${category.name}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteCategory(category.id);
                            loadCategories();
                        } catch (error) {
                            showAlert('Error', 'Failed to delete category');
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: Category }) => {
        const IconComponent = ICONS[item.icon as keyof typeof ICONS] || CircleDollarSign;

        return (
            <View style={styles.card}>
                <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
                    <IconComponent size={24} color={item.color} />
                </View>
                <View style={styles.cardContent}>
                    <Text style={styles.categoryName}>{item.name}</Text>
                    {item.budget_limit > 0 && (
                        <Text style={styles.budgetLimit}>Budget: {item.budget_limit}</Text>
                    )}
                </View>
                <View style={styles.actions}>
                    <Pressable onPress={() => handleOpenModal(item)} style={styles.actionButton}>
                        <Edit2 size={20} color={Colors.surface[600]} />
                    </Pressable>
                    <Pressable onPress={() => handleDelete(item)} style={styles.actionButton}>
                        <Trash2 size={20} color={Colors.danger[500]} />
                    </Pressable>
                </View>
            </View>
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
                    <Text style={styles.headerTitle}>Categories</Text>
                    <View style={{ width: 24 }} />
                </View>
            </LinearGradient>

            <FlatList
                data={categories}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderItem}
                contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 80 }]}
            />

            <Pressable
                style={[styles.fab, { bottom: insets.bottom + 20 }]}
                onPress={() => handleOpenModal()}
            >
                <Plus size={28} color={Colors.white} />
            </Pressable>

            {/* Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {editingCategory ? 'Edit Category' : 'New Category'}
                            </Text>
                            <Pressable onPress={() => setModalVisible(false)}>
                                <X size={24} color={Colors.surface[500]} />
                            </Pressable>
                        </View>

                        <Text style={styles.label}>Name</Text>
                        <TextInput
                            style={styles.input}
                            value={name}
                            onChangeText={setName}
                            placeholder="Category Name"
                            placeholderTextColor={Colors.surface[400]}
                        />

                        <Text style={styles.label}>Icon</Text>
                        <View style={styles.iconGrid}>
                            {Object.entries(ICONS).slice(0, 10).map(([key, Icon]) => (
                                <Pressable
                                    key={key}
                                    style={[
                                        styles.iconOption,
                                        selectedIcon === key && styles.iconOptionSelected
                                    ]}
                                    onPress={() => setSelectedIcon(key)}
                                >
                                    <Icon size={20} color={selectedIcon === key ? Colors.white : Colors.surface[600]} />
                                </Pressable>
                            ))}
                        </View>

                        <Text style={styles.label}>Color</Text>
                        <View style={styles.colorGrid}>
                            {COLORS.map((color) => (
                                <Pressable
                                    key={color}
                                    style={[
                                        styles.colorOption,
                                        { backgroundColor: color },
                                        selectedColor === color && styles.colorOptionSelected
                                    ]}
                                    onPress={() => setSelectedColor(color)}
                                />
                            ))}
                        </View>

                        <Pressable style={styles.saveButton} onPress={handleSave}>
                            <Text style={styles.saveButtonText}>Save Category</Text>
                        </Pressable>

                        {editingCategory && (
                            <Pressable
                                style={[styles.saveButton, { backgroundColor: Colors.danger[100], marginTop: 12 }]}
                                onPress={() => {
                                    setModalVisible(false);
                                    setTimeout(() => handleDelete(editingCategory), 500);
                                }}
                            >
                                <Text style={[styles.saveButtonText, { color: Colors.danger[600] }]}>Delete Category</Text>
                            </Pressable>
                        )}
                    </View>
                </View>
            </Modal>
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
        gap: 12,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.white,
        padding: 16,
        borderRadius: 12,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    cardContent: {
        flex: 1,
    },
    categoryName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.surface[900],
    },
    budgetLimit: {
        fontSize: 12,
        color: Colors.surface[500],
        marginTop: 4,
    },
    actions: {
        flexDirection: 'row',
        gap: 8,
    },
    actionButton: {
        padding: 8,
    },
    fab: {
        position: 'absolute',
        right: 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.primary[500],
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: Colors.primary[500],
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        maxHeight: '80%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.surface[900],
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: Colors.surface[700],
        marginBottom: 8,
        marginTop: 16,
    },
    input: {
        backgroundColor: Colors.surface[50],
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: Colors.surface[900],
    },
    iconGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    iconOption: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: Colors.surface[100],
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconOptionSelected: {
        backgroundColor: Colors.primary[500],
    },
    colorGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    colorOption: {
        width: 44,
        height: 44,
        borderRadius: 22,
    },
    colorOptionSelected: {
        borderWidth: 3,
        borderColor: Colors.white,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    saveButton: {
        backgroundColor: Colors.primary[500],
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 32,
    },
    saveButtonText: {
        color: Colors.white,
        fontSize: 16,
        fontWeight: '600',
    },
});
