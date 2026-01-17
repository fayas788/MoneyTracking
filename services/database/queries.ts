import { getDatabase } from './schema';

// ==================== BORROW QUERIES ====================

export interface Borrow {
    id: number;
    type: 'BORROWED' | 'LENT';
    person_name: string;
    person_phone?: string;
    amount: number;
    paid_amount: number;
    interest_rate: number;
    description?: string;
    borrow_date: string;
    due_date?: string;
    status: 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
    photo_uri?: string;
    created_at: string;
    updated_at: string;
}

export interface BorrowInput {
    type: 'BORROWED' | 'LENT';
    person_name: string;
    person_phone?: string;
    amount: number;
    interest_rate?: number;
    description?: string;
    borrow_date: string;
    due_date?: string;
    photo_uri?: string;
}

// Create a new borrow
export const createBorrow = async (borrow: BorrowInput): Promise<number> => {
    const db = getDatabase();
    const result = await db.runAsync(
        `INSERT INTO borrows (type, person_name, person_phone, amount, interest_rate, description, borrow_date, due_date, photo_uri)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            borrow.type,
            borrow.person_name,
            borrow.person_phone || null,
            borrow.amount,
            borrow.interest_rate || 0,
            borrow.description || null,
            borrow.borrow_date,
            borrow.due_date || null,
            borrow.photo_uri || null,
        ]
    );
    return result.lastInsertRowId;
};

// Get all borrows
export const getAllBorrows = async (): Promise<Borrow[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Borrow>('SELECT * FROM borrows ORDER BY created_at DESC');
};

// Get borrows by type
export const getBorrowsByType = async (type: 'BORROWED' | 'LENT'): Promise<Borrow[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Borrow>(
        'SELECT * FROM borrows WHERE type = ? ORDER BY created_at DESC',
        [type]
    );
};

// Get borrows by status
export const getBorrowsByStatus = async (status: string): Promise<Borrow[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Borrow>(
        'SELECT * FROM borrows WHERE status = ? ORDER BY due_date ASC',
        [status]
    );
};

// Get single borrow by ID
export const getBorrowById = async (id: number): Promise<Borrow | null> => {
    const db = getDatabase();
    return await db.getFirstAsync<Borrow>('SELECT * FROM borrows WHERE id = ?', [id]);
};

// Update borrow
export const updateBorrow = async (id: number, updates: Partial<BorrowInput>): Promise<void> => {
    const db = getDatabase();
    const fields: string[] = [];
    const values: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
        if (value !== undefined) {
            fields.push(`${key} = ?`);
            values.push(value);
        }
    });

    if (fields.length > 0) {
        fields.push('updated_at = datetime("now")');
        values.push(id);
        await db.runAsync(
            `UPDATE borrows SET ${fields.join(', ')} WHERE id = ?`,
            values
        );
    }
};

// Update borrow status
export const updateBorrowStatus = async (id: number, status: string): Promise<void> => {
    const db = getDatabase();
    await db.runAsync(
        'UPDATE borrows SET status = ?, updated_at = datetime("now") WHERE id = ?',
        [status, id]
    );
};

// Update paid amount
export const updatePaidAmount = async (id: number, newPaidAmount: number): Promise<void> => {
    const db = getDatabase();
    const borrow = await getBorrowById(id);
    if (!borrow) return;

    let status = 'PENDING';
    if (newPaidAmount >= borrow.amount) {
        status = 'PAID';
    } else if (newPaidAmount > 0) {
        status = 'PARTIAL';
    }

    await db.runAsync(
        'UPDATE borrows SET paid_amount = ?, status = ?, updated_at = datetime("now") WHERE id = ?',
        [newPaidAmount, status, id]
    );
};

// Delete borrow
export const deleteBorrow = async (id: number): Promise<void> => {
    const db = getDatabase();
    await db.runAsync('DELETE FROM borrows WHERE id = ?', [id]);
};

// Get overdue borrows
export const getOverdueBorrows = async (): Promise<Borrow[]> => {
    const db = getDatabase();
    const today = new Date().toISOString().split('T')[0];
    return await db.getAllAsync<Borrow>(
        `SELECT * FROM borrows 
     WHERE due_date < ? AND status IN ('PENDING', 'PARTIAL') 
     ORDER BY due_date ASC`,
        [today]
    );
};

// ==================== PAYMENT QUERIES ====================

export interface Payment {
    id: number;
    borrow_id: number;
    amount: number;
    payment_date: string;
    payment_method: string;
    notes?: string;
    created_at: string;
}

export interface PaymentInput {
    borrow_id: number;
    amount: number;
    payment_date: string;
    payment_method?: string;
    notes?: string;
}

// Add payment
export const addPayment = async (payment: PaymentInput): Promise<number> => {
    const db = getDatabase();

    // Insert payment
    const result = await db.runAsync(
        `INSERT INTO payments (borrow_id, amount, payment_date, payment_method, notes)
     VALUES (?, ?, ?, ?, ?)`,
        [
            payment.borrow_id,
            payment.amount,
            payment.payment_date,
            payment.payment_method || 'CASH',
            payment.notes || null,
        ]
    );

    // Update borrow paid amount
    const borrow = await getBorrowById(payment.borrow_id);
    if (borrow) {
        const newPaidAmount = borrow.paid_amount + payment.amount;
        await updatePaidAmount(payment.borrow_id, newPaidAmount);
    }

    return result.lastInsertRowId;
};

// Get payments for a borrow
export const getPaymentsByBorrowId = async (borrowId: number): Promise<Payment[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Payment>(
        'SELECT * FROM payments WHERE borrow_id = ? ORDER BY payment_date DESC',
        [borrowId]
    );
};

// Delete payment
export const deletePayment = async (id: number): Promise<void> => {
    const db = getDatabase();

    // Get payment to adjust borrow
    const payment = await db.getFirstAsync<Payment>('SELECT * FROM payments WHERE id = ?', [id]);
    if (payment) {
        const borrow = await getBorrowById(payment.borrow_id);
        if (borrow) {
            const newPaidAmount = Math.max(0, borrow.paid_amount - payment.amount);
            await updatePaidAmount(payment.borrow_id, newPaidAmount);
        }
    }

    await db.runAsync('DELETE FROM payments WHERE id = ?', [id]);
};

// ==================== CATEGORY QUERIES ====================

export interface Category {
    id: number;
    name: string;
    icon: string;
    color: string;
    budget_limit: number;
    is_default: number;
}

// Get all categories
export const getAllCategories = async (): Promise<Category[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Category>('SELECT * FROM categories ORDER BY name ASC');
};

// Create category
export const createCategory = async (name: string, icon: string, color: string, budgetLimit: number = 0): Promise<number> => {
    const db = getDatabase();
    const result = await db.runAsync(
        'INSERT INTO categories (name, icon, color, budget_limit, is_default) VALUES (?, ?, ?, ?, 0)',
        [name, icon, color, budgetLimit]
    );
    return result.lastInsertRowId;
};

// Update category
export const updateCategory = async (id: number, name: string, icon: string, color: string, budgetLimit: number): Promise<void> => {
    const db = getDatabase();
    await db.runAsync(
        'UPDATE categories SET name = ?, icon = ?, color = ?, budget_limit = ? WHERE id = ?',
        [name, icon, color, budgetLimit, id]
    );
};

// Delete category
export const deleteCategory = async (id: number): Promise<void> => {
    const db = getDatabase();
    await db.runAsync('DELETE FROM categories WHERE id = ?', [id]);
};

// ==================== EXPENSE QUERIES ====================

export interface Expense {
    id: number;
    category_id: number;
    amount: number;
    description?: string;
    expense_date: string;
    photo_uri?: string;
    is_recurring: number;
    recurring_type?: string;
    created_at: string;
    updated_at: string;
    category_name?: string;
    category_icon?: string;
    category_color?: string;
}

export interface ExpenseInput {
    category_id: number;
    amount: number;
    description?: string;
    expense_date: string;
    photo_uri?: string;
    is_recurring?: boolean;
    recurring_type?: string;
}

// Create expense
export const createExpense = async (expense: ExpenseInput): Promise<number> => {
    const db = getDatabase();
    const result = await db.runAsync(
        `INSERT INTO expenses (category_id, amount, description, expense_date, photo_uri, is_recurring, recurring_type)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            expense.category_id,
            expense.amount,
            expense.description || null,
            expense.expense_date,
            expense.photo_uri || null,
            expense.is_recurring ? 1 : 0,
            expense.recurring_type || null,
        ]
    );
    return result.lastInsertRowId;
};

// Get all expenses with category info
export const getAllExpenses = async (): Promise<Expense[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Expense>(
        `SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM expenses e
     LEFT JOIN categories c ON e.category_id = c.id
     ORDER BY e.expense_date DESC`
    );
};

// Get expenses by date range
export const getExpensesByDateRange = async (startDate: string, endDate: string): Promise<Expense[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Expense>(
        `SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM expenses e
     LEFT JOIN categories c ON e.category_id = c.id
     WHERE e.expense_date BETWEEN ? AND ?
     ORDER BY e.expense_date DESC`,
        [startDate, endDate]
    );
};

// Get expenses by category
export const getExpensesByCategory = async (categoryId: number): Promise<Expense[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Expense>(
        `SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM expenses e
     LEFT JOIN categories c ON e.category_id = c.id
     WHERE e.category_id = ?
     ORDER BY e.expense_date DESC`,
        [categoryId]
    );
};

// Get expense by ID
export const getExpenseById = async (id: number): Promise<Expense | null> => {
    const db = getDatabase();
    return await db.getFirstAsync<Expense>(
        `SELECT e.*, c.name as category_name, c.icon as category_icon, c.color as category_color
     FROM expenses e
     LEFT JOIN categories c ON e.category_id = c.id
     WHERE e.id = ?`,
        [id]
    );
};

// Update expense
export const updateExpense = async (id: number, expense: ExpenseInput): Promise<void> => {
    const db = getDatabase();
    await db.runAsync(
        `UPDATE expenses 
     SET category_id = ?, amount = ?, description = ?, expense_date = ?, 
         photo_uri = ?, is_recurring = ?, recurring_type = ?, updated_at = datetime("now")
     WHERE id = ?`,
        [
            expense.category_id,
            expense.amount,
            expense.description || null,
            expense.expense_date,
            expense.photo_uri || null,
            expense.is_recurring ? 1 : 0,
            expense.recurring_type || null,
            id,
        ]
    );
};

// Delete expense
export const deleteExpense = async (id: number): Promise<void> => {
    const db = getDatabase();
    await db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
};

// ==================== ANALYTICS QUERIES ====================

export interface FinancialSummary {
    total_lent: number;
    total_borrowed: number;
    total_lent_pending: number;
    total_borrowed_pending: number;
    total_expenses: number;
    net_balance: number;
}

// Get financial summary
export const getFinancialSummary = async (): Promise<FinancialSummary> => {
    const db = getDatabase();

    const borrowStats = await db.getFirstAsync<{
        total_lent: number;
        total_borrowed: number;
        lent_pending: number;
        borrowed_pending: number;
    }>(`
    SELECT 
      COALESCE(SUM(CASE WHEN type = 'LENT' THEN amount ELSE 0 END), 0) as total_lent,
      COALESCE(SUM(CASE WHEN type = 'BORROWED' THEN amount ELSE 0 END), 0) as total_borrowed,
      COALESCE(SUM(CASE WHEN type = 'LENT' AND status != 'PAID' THEN amount - paid_amount ELSE 0 END), 0) as lent_pending,
      COALESCE(SUM(CASE WHEN type = 'BORROWED' AND status != 'PAID' THEN amount - paid_amount ELSE 0 END), 0) as borrowed_pending
    FROM borrows
  `);

    const expenseStats = await db.getFirstAsync<{ total: number }>(`
    SELECT COALESCE(SUM(amount), 0) as total FROM expenses
  `);

    return {
        total_lent: borrowStats?.total_lent || 0,
        total_borrowed: borrowStats?.total_borrowed || 0,
        total_lent_pending: borrowStats?.lent_pending || 0,
        total_borrowed_pending: borrowStats?.borrowed_pending || 0,
        total_expenses: expenseStats?.total || 0,
        net_balance: (borrowStats?.lent_pending || 0) - (borrowStats?.borrowed_pending || 0),
    };
};

// Get monthly expenses summary
export const getMonthlyExpensesSummary = async (year: number, month: number): Promise<{ category: string; total: number; color: string }[]> => {
    const db = getDatabase();
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

    return await db.getAllAsync<{ category: string; total: number; color: string }>(`
    SELECT c.name as category, SUM(e.amount) as total, c.color
    FROM expenses e
    JOIN categories c ON e.category_id = c.id
    WHERE e.expense_date BETWEEN ? AND ?
    GROUP BY c.id
    ORDER BY total DESC
  `, [startDate, endDate]);
};

// Get expenses trend (last 6 months)
export const getExpensesTrend = async (): Promise<{ month: string; total: number }[]> => {
    const db = getDatabase();
    return await db.getAllAsync<{ month: string; total: number }>(`
    SELECT strftime('%Y-%m', expense_date) as month, SUM(amount) as total
    FROM expenses
    WHERE expense_date >= date('now', '-6 months')
    GROUP BY month
    ORDER BY month ASC
  `);
};

// Get borrows/lending trend (last 6 months)
export const getBorrowsTrend = async (): Promise<{ month: string; type: string; total: number }[]> => {
    const db = getDatabase();
    return await db.getAllAsync<{ month: string; type: string; total: number }>(`
    SELECT strftime('%Y-%m', borrow_date) as month, type, SUM(amount) as total
    FROM borrows
    WHERE borrow_date >= date('now', '-6 months')
    GROUP BY month, type
    ORDER BY month ASC
  `);
};

// Get pending borrows count
export const getPendingBorrowsCount = async (): Promise<{ borrowed: number; lent: number }> => {
    const db = getDatabase();
    const result = await db.getFirstAsync<{ borrowed: number; lent: number }>(`
    SELECT 
      COUNT(CASE WHEN type = 'BORROWED' AND status IN ('PENDING', 'PARTIAL') THEN 1 END) as borrowed,
      COUNT(CASE WHEN type = 'LENT' AND status IN ('PENDING', 'PARTIAL') THEN 1 END) as lent
    FROM borrows
  `);
    return result || { borrowed: 0, lent: 0 };
};

// ==================== REMINDER QUERIES ====================

export interface Reminder {
    id: number;
    borrow_id: number;
    reminder_date: string;
    is_sent: number;
    created_at: string;
}

// Create reminder
export const createReminder = async (borrowId: number, reminderDate: string): Promise<number> => {
    const db = getDatabase();
    const result = await db.runAsync(
        'INSERT INTO reminders (borrow_id, reminder_date) VALUES (?, ?)',
        [borrowId, reminderDate]
    );
    return result.lastInsertRowId;
};

// Get pending reminders
export const getPendingReminders = async (): Promise<(Reminder & Borrow)[]> => {
    const db = getDatabase();
    return await db.getAllAsync<Reminder & Borrow>(`
    SELECT r.*, b.person_name, b.amount, b.paid_amount, b.due_date, b.type
    FROM reminders r
    JOIN borrows b ON r.borrow_id = b.id
    WHERE r.is_sent = 0 AND r.reminder_date <= datetime('now')
    ORDER BY r.reminder_date ASC
  `);
};

// Mark reminder as sent
export const markReminderAsSent = async (id: number): Promise<void> => {
    const db = getDatabase();
    await db.runAsync('UPDATE reminders SET is_sent = 1 WHERE id = ?', [id]);
};

// Delete reminder
export const deleteReminder = async (id: number): Promise<void> => {
    const db = getDatabase();
    await db.runAsync('DELETE FROM reminders WHERE id = ?', [id]);
};

// ==================== PROFILE QUERIES ====================

export interface UserProfile {
    id: number;
    name: string | null;
    email: string | null;
    photo_uri: string | null;
    currency: string;
}

// Get user profile
export const getUserProfile = async (): Promise<UserProfile | null> => {
    const db = getDatabase();
    return await db.getFirstAsync<UserProfile>(
        'SELECT id, name, email, photo_uri, currency FROM users LIMIT 1'
    );
};

// Update user profile
export const updateUserProfile = async (
    name: string,
    email: string,
    photoUri: string | null
): Promise<void> => {
    const db = getDatabase();
    // Check if user exists
    const user = await getUserProfile();

    if (user) {
        await db.runAsync(
            'UPDATE users SET name = ?, email = ?, photo_uri = ? WHERE id = ?',
            [name, email, photoUri, user.id]
        );
    } else {
        // Should not happen if app is initialized correctly, but as fallback
        // We can't insert without PIN, so we might need to handle this edge case if it ever occurs
        console.error('No user found to update profile');
    }
};

// Update currency
export const updateCurrency = async (currency: string): Promise<void> => {
    const db = getDatabase();
    await db.runAsync(
        'UPDATE users SET currency = ?',
        [currency]
    );
};

export default {
    // Borrows
    createBorrow,
    getAllBorrows,
    getBorrowsByType,
    getBorrowsByStatus,
    getBorrowById,
    updateBorrow,
    updateBorrowStatus,
    deleteBorrow,
    getOverdueBorrows,

    // Payments
    addPayment,
    getPaymentsByBorrowId,
    deletePayment,

    // Categories
    getAllCategories,
    createCategory,
    updateCategory,
    deleteCategory,

    // Expenses
    createExpense,
    getAllExpenses,
    getExpensesByDateRange,
    getExpensesByCategory,
    getExpenseById,
    updateExpense,
    deleteExpense,

    // Analytics
    getFinancialSummary,
    getMonthlyExpensesSummary,
    getExpensesTrend,
    getBorrowsTrend,
    getPendingBorrowsCount,

    // Reminders
    createReminder,
    getPendingReminders,
    markReminderAsSent,
    deleteReminder,

    // Profile
    getUserProfile,
    updateUserProfile,
    updateCurrency,
};
// Get daily expenses summary
export const getDailyExpensesSummary = async (year: number, month: number): Promise<{ day: string; total: number }[]> => {
    const db = getDatabase();
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
    const endDate = `${year}-${month.toString().padStart(2, '0')}-31`;

    return await db.getAllAsync<{ day: string; total: number }>(`
    SELECT strftime('%d', expense_date) as day, SUM(amount) as total
    FROM expenses
    WHERE expense_date BETWEEN ? AND ?
    GROUP BY day
    ORDER BY day ASC
  `, [startDate, endDate]);
};

// Clear all data
export const clearAllData = async (): Promise<void> => {
    const db = getDatabase();
    await db.runAsync('DELETE FROM expenses');
    await db.runAsync('DELETE FROM borrows');
    await db.runAsync('DELETE FROM payments');
    await db.runAsync('DELETE FROM reminders');
    await db.runAsync('DELETE FROM categories WHERE is_default = 0');
    // We keep users and default categories
};
