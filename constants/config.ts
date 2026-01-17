// Default expense categories
export const DEFAULT_CATEGORIES = [
    { name: 'Food & Dining', icon: 'utensils', color: '#F59E0B' },
    { name: 'Transport', icon: 'car', color: '#3B82F6' },
    { name: 'Utilities', icon: 'lightbulb', color: '#10B981' },
    { name: 'Rent', icon: 'home', color: '#8B5CF6' },
    { name: 'Shopping', icon: 'shopping-bag', color: '#EC4899' },
    { name: 'Healthcare', icon: 'heart-pulse', color: '#EF4444' },
    { name: 'Entertainment', icon: 'gamepad-2', color: '#F97316' },
    { name: 'Education', icon: 'graduation-cap', color: '#06B6D4' },
    { name: 'Business', icon: 'briefcase', color: '#6366F1' },
    { name: 'Subscriptions', icon: 'credit-card', color: '#14B8A6' },
    { name: 'Groceries', icon: 'shopping-cart', color: '#84CC16' },
    { name: 'Personal Care', icon: 'sparkles', color: '#D946EF' },
];

// Icon mapping for categories (Lucide icons)
export const CATEGORY_ICONS = [
    'utensils',
    'car',
    'lightbulb',
    'home',
    'shopping-bag',
    'heart-pulse',
    'gamepad-2',
    'graduation-cap',
    'briefcase',
    'credit-card',
    'shopping-cart',
    'sparkles',
    'gift',
    'plane',
    'coffee',
    'music',
    'film',
    'book',
    'phone',
    'wifi',
    'umbrella',
    'shirt',
    'baby',
    'dog',
    'flower-2',
    'wrench',
];

// Category colors
export const CATEGORY_COLORS = [
    '#F59E0B', // Amber
    '#3B82F6', // Blue
    '#10B981', // Emerald
    '#8B5CF6', // Violet
    '#EC4899', // Pink
    '#EF4444', // Red
    '#F97316', // Orange
    '#06B6D4', // Cyan
    '#6366F1', // Indigo
    '#14B8A6', // Teal
    '#84CC16', // Lime
    '#D946EF', // Fuchsia
];

// Payment methods
export const PAYMENT_METHODS = [
    { value: 'CASH', label: 'Cash', icon: 'banknote' },
    { value: 'BANK_TRANSFER', label: 'Bank Transfer', icon: 'building-2' },
    { value: 'UPI', label: 'UPI', icon: 'smartphone' },
    { value: 'CARD', label: 'Card', icon: 'credit-card' },
    { value: 'CHEQUE', label: 'Cheque', icon: 'file-text' },
    { value: 'OTHER', label: 'Other', icon: 'circle-dot' },
];

// Borrow status config
export const BORROW_STATUS = {
    PENDING: { label: 'Pending', color: '#F59E0B', bgColor: '#FEF3C7' },
    PARTIAL: { label: 'Partial', color: '#3B82F6', bgColor: '#DBEAFE' },
    PAID: { label: 'Paid', color: '#10B981', bgColor: '#D1FAE5' },
    OVERDUE: { label: 'Overdue', color: '#EF4444', bgColor: '#FEE2E2' },
};

// Recurring types
export const RECURRING_TYPES = [
    { value: 'DAILY', label: 'Daily' },
    { value: 'WEEKLY', label: 'Weekly' },
    { value: 'MONTHLY', label: 'Monthly' },
];

// Currency options
export const CURRENCIES = [
    { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    { code: 'USD', symbol: '$', name: 'US Dollar' },
    { code: 'EUR', symbol: '€', name: 'Euro' },
    { code: 'GBP', symbol: '£', name: 'British Pound' },
    { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
    { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal' },
];

export default {
    DEFAULT_CATEGORIES,
    CATEGORY_ICONS,
    CATEGORY_COLORS,
    PAYMENT_METHODS,
    BORROW_STATUS,
    RECURRING_TYPES,
    CURRENCIES,
};
