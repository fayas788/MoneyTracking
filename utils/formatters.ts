import { format, formatDistanceToNow, parseISO, isAfter, isBefore, differenceInDays } from 'date-fns';

// Currency formatting
export const formatCurrency = (amount: number, currency: string = 'INR'): string => {
    const currencySymbols: { [key: string]: string } = {
        INR: '₹',
        USD: '$',
        EUR: '€',
        GBP: '£',
        AED: 'د.إ',
        SAR: '﷼',
    };

    const symbol = currencySymbols[currency] || currency;
    const formattedAmount = Math.abs(amount).toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });

    return amount < 0 ? `-${symbol}${formattedAmount}` : `${symbol}${formattedAmount}`;
};

// Short currency format (for charts, etc.)
export const formatCurrencyShort = (amount: number, currency: string = 'INR'): string => {
    const currencySymbols: { [key: string]: string } = {
        INR: '₹',
        USD: '$',
        EUR: '€',
        GBP: '£',
    };

    const symbol = currencySymbols[currency] || '';

    if (amount >= 10000000) {
        return `${symbol}${(amount / 10000000).toFixed(1)}Cr`;
    } else if (amount >= 100000) {
        return `${symbol}${(amount / 100000).toFixed(1)}L`;
    } else if (amount >= 1000) {
        return `${symbol}${(amount / 1000).toFixed(1)}K`;
    }

    return `${symbol}${amount.toFixed(0)}`;
};

// Date formatting
export const formatDate = (dateString: string, formatStr: string = 'dd MMM yyyy'): string => {
    try {
        const date = parseISO(dateString);
        return format(date, formatStr);
    } catch {
        return dateString;
    }
};

// Relative date (e.g., "2 days ago")
export const formatRelativeDate = (dateString: string): string => {
    try {
        const date = parseISO(dateString);
        return formatDistanceToNow(date, { addSuffix: true });
    } catch {
        return dateString;
    }
};

// Days until due date
export const getDaysUntilDue = (dueDateString: string): number => {
    try {
        const dueDate = parseISO(dueDateString);
        const today = new Date();
        return differenceInDays(dueDate, today);
    } catch {
        return 0;
    }
};

// Check if date is overdue
export const isOverdue = (dueDateString: string): boolean => {
    try {
        const dueDate = parseISO(dueDateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return isBefore(dueDate, today);
    } catch {
        return false;
    }
};

// Due date status text
export const getDueDateStatus = (dueDateString: string | null | undefined): { text: string; color: string } => {
    if (!dueDateString) {
        return { text: 'No due date', color: '#6B7280' };
    }

    const days = getDaysUntilDue(dueDateString);

    if (days < 0) {
        return { text: `${Math.abs(days)} days overdue`, color: '#EF4444' };
    } else if (days === 0) {
        return { text: 'Due today', color: '#F59E0B' };
    } else if (days === 1) {
        return { text: 'Due tomorrow', color: '#F59E0B' };
    } else if (days <= 7) {
        return { text: `${days} days left`, color: '#F59E0B' };
    } else {
        return { text: `${days} days left`, color: '#10B981' };
    }
};

// Calculate percentage
export const calculatePercentage = (paid: number, total: number): number => {
    if (total === 0) return 0;
    return Math.min(100, Math.round((paid / total) * 100));
};

// Format percentage
export const formatPercentage = (value: number): string => {
    return `${Math.round(value)}%`;
};

// Truncate text
export const truncateText = (text: string, maxLength: number): string => {
    if (text.length <= maxLength) return text;
    return `${text.substring(0, maxLength)}...`;
};

// Get initials from name
export const getInitials = (name: string): string => {
    const words = name.trim().split(' ');
    if (words.length >= 2) {
        return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

// Generate random color
export const getRandomColor = (): string => {
    const colors = [
        '#F59E0B', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899',
        '#EF4444', '#F97316', '#06B6D4', '#6366F1', '#14B8A6',
    ];
    return colors[Math.floor(Math.random() * colors.length)];
};

// Phone number formatting
export const formatPhoneNumber = (phone: string): string => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
    }
    return phone;
};

// Validate email
export const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// Validate phone
export const isValidPhone = (phone: string): boolean => {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length >= 10;
};

export default {
    formatCurrency,
    formatCurrencyShort,
    formatDate,
    formatRelativeDate,
    getDaysUntilDue,
    isOverdue,
    getDueDateStatus,
    calculatePercentage,
    formatPercentage,
    truncateText,
    getInitials,
    getRandomColor,
    formatPhoneNumber,
    isValidEmail,
    isValidPhone,
};
