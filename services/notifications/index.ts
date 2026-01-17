import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { format, addDays, subDays } from 'date-fns';

// Configure notifications
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

// Request notification permissions
export const requestNotificationPermissions = async (): Promise<boolean> => {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        console.log('Notification permissions not granted');
        return false;
    }

    // For Android, set notification channel
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('reminders', {
            name: 'Payment Reminders',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#3B82F6',
        });

        await Notifications.setNotificationChannelAsync('alerts', {
            name: 'Important Alerts',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#EF4444',
        });
    }

    return true;
};

// Schedule a payment reminder
export const schedulePaymentReminder = async (
    borrowId: number,
    personName: string,
    amount: number,
    dueDate: Date,
    type: 'BORROWED' | 'LENT'
): Promise<string | null> => {
    try {
        const isLent = type === 'LENT';
        const title = isLent ? 'Payment Due Soon' : 'Payment Reminder';
        const body = isLent
            ? `₹${amount.toLocaleString('en-IN')} from ${personName} is due on ${format(dueDate, 'dd MMM')}`
            : `You owe ₹${amount.toLocaleString('en-IN')} to ${personName}. Due on ${format(dueDate, 'dd MMM')}`;

        // Schedule reminder for 9 AM on the day before due date
        const reminderDate = subDays(dueDate, 1);
        reminderDate.setHours(9, 0, 0, 0);

        // Don't schedule if reminder date is in the past
        if (reminderDate <= new Date()) {
            return null;
        }

        const id = await Notifications.scheduleNotificationAsync({
            content: {
                title,
                body,
                data: { borrowId, type: 'payment_reminder' },
                sound: true,
            },
            trigger: {
                date: reminderDate,
                channelId: 'reminders',
            },
        });

        return id;
    } catch (error) {
        console.error('Error scheduling notification:', error);
        return null;
    }
};

// Schedule overdue reminder
export const scheduleOverdueReminder = async (
    borrowId: number,
    personName: string,
    amount: number,
    type: 'BORROWED' | 'LENT'
): Promise<string | null> => {
    try {
        const isLent = type === 'LENT';
        const title = '⚠️ Payment Overdue';
        const body = isLent
            ? `₹${amount.toLocaleString('en-IN')} from ${personName} is overdue!`
            : `Your payment of ₹${amount.toLocaleString('en-IN')} to ${personName} is overdue!`;

        const id = await Notifications.scheduleNotificationAsync({
            content: {
                title,
                body,
                data: { borrowId, type: 'overdue_reminder' },
                sound: true,
            },
            trigger: {
                seconds: 1, // Show immediately
                channelId: 'alerts',
            },
        });

        return id;
    } catch (error) {
        console.error('Error scheduling overdue notification:', error);
        return null;
    }
};

// Cancel a scheduled notification
export const cancelNotification = async (notificationId: string): Promise<void> => {
    try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
        console.error('Error canceling notification:', error);
    }
};

// Cancel all scheduled notifications
export const cancelAllNotifications = async (): Promise<void> => {
    try {
        await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
        console.error('Error canceling all notifications:', error);
    }
};

// Get all scheduled notifications
export const getScheduledNotifications = async () => {
    return await Notifications.getAllScheduledNotificationsAsync();
};

// Add notification listener
export const addNotificationListener = (
    callback: (notification: Notifications.Notification) => void
) => {
    return Notifications.addNotificationReceivedListener(callback);
};

// Add notification response listener (when user taps notification)
export const addNotificationResponseListener = (
    callback: (response: Notifications.NotificationResponse) => void
) => {
    return Notifications.addNotificationResponseReceivedListener(callback);
};

// Send immediate notification
export const sendImmediateNotification = async (
    title: string,
    body: string,
    data?: Record<string, unknown>
): Promise<string> => {
    return await Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
            data,
            sound: true,
        },
        trigger: null, // Immediate
    });
};

// Budget alert notification
export const sendBudgetAlert = async (
    categoryName: string,
    spent: number,
    limit: number,
    percentage: number
): Promise<string> => {
    const isExceeded = percentage >= 100;
    const title = isExceeded ? '🚨 Budget Exceeded!' : '⚠️ Budget Warning';
    const body = isExceeded
        ? `You've exceeded your ${categoryName} budget. Spent: ₹${spent.toLocaleString('en-IN')} / ₹${limit.toLocaleString('en-IN')}`
        : `You've used ${Math.round(percentage)}% of your ${categoryName} budget (₹${spent.toLocaleString('en-IN')} / ₹${limit.toLocaleString('en-IN')})`;

    return await sendImmediateNotification(title, body, {
        type: 'budget_alert',
        category: categoryName,
    });
};

export default {
    requestNotificationPermissions,
    schedulePaymentReminder,
    scheduleOverdueReminder,
    cancelNotification,
    cancelAllNotifications,
    getScheduledNotifications,
    addNotificationListener,
    addNotificationResponseListener,
    sendImmediateNotification,
    sendBudgetAlert,
};
