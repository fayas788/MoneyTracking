import { create } from 'zustand';
import * as queries from '../services/database/queries';
import type { Expense, ExpenseInput, Category } from '../services/database/queries';

interface ExpenseState {
    expenses: Expense[];
    categories: Category[];
    currentExpense: Expense | null;
    isLoading: boolean;
    error: string | null;
    selectedCategory: number | null;
    dateRange: { start: string; end: string } | null;

    // Actions
    fetchExpenses: () => Promise<void>;
    fetchCategories: () => Promise<void>;
    fetchExpenseById: (id: number) => Promise<void>;
    fetchExpensesByDateRange: (startDate: string, endDate: string) => Promise<void>;
    fetchExpensesByCategory: (categoryId: number) => Promise<void>;
    addExpense: (expense: ExpenseInput) => Promise<number>;
    updateExpense: (id: number, expense: ExpenseInput) => Promise<void>;
    deleteExpense: (id: number) => Promise<void>;
    addCategory: (name: string, icon: string, color: string, budgetLimit?: number) => Promise<number>;
    updateCategory: (id: number, name: string, icon: string, color: string, budgetLimit: number) => Promise<void>;
    deleteCategory: (id: number) => Promise<void>;
    setSelectedCategory: (categoryId: number | null) => void;
    setDateRange: (range: { start: string; end: string } | null) => void;
    getFilteredExpenses: () => Expense[];
    getTotalExpenses: () => number;
    getExpensesByCategory: () => { category: string; total: number; color: string }[];
}

export const useExpenseStore = create<ExpenseState>((set, get) => ({
    expenses: [],
    categories: [],
    currentExpense: null,
    isLoading: false,
    error: null,
    selectedCategory: null,
    dateRange: null,

    fetchExpenses: async () => {
        set({ isLoading: true, error: null });
        try {
            const expenses = await queries.getAllExpenses();
            set({ expenses, isLoading: false });
        } catch (error) {
            set({ error: 'Failed to fetch expenses', isLoading: false });
            console.error('Error fetching expenses:', error);
        }
    },

    fetchCategories: async () => {
        try {
            const categories = await queries.getAllCategories();
            set({ categories });
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    },

    fetchExpenseById: async (id: number) => {
        set({ isLoading: true, error: null });
        try {
            const expense = await queries.getExpenseById(id);
            set({ currentExpense: expense, isLoading: false });
        } catch (error) {
            set({ error: 'Failed to fetch expense details', isLoading: false });
            console.error('Error fetching expense:', error);
        }
    },

    fetchExpensesByDateRange: async (startDate: string, endDate: string) => {
        set({ isLoading: true, error: null });
        try {
            const expenses = await queries.getExpensesByDateRange(startDate, endDate);
            set({ expenses, dateRange: { start: startDate, end: endDate }, isLoading: false });
        } catch (error) {
            set({ error: 'Failed to fetch expenses', isLoading: false });
            console.error('Error fetching expenses:', error);
        }
    },

    fetchExpensesByCategory: async (categoryId: number) => {
        set({ isLoading: true, error: null });
        try {
            const expenses = await queries.getExpensesByCategory(categoryId);
            set({ expenses, selectedCategory: categoryId, isLoading: false });
        } catch (error) {
            set({ error: 'Failed to fetch expenses', isLoading: false });
            console.error('Error fetching expenses:', error);
        }
    },

    addExpense: async (expense: ExpenseInput) => {
        set({ isLoading: true, error: null });
        try {
            const id = await queries.createExpense(expense);
            await get().fetchExpenses();
            set({ isLoading: false });
            return id;
        } catch (error) {
            set({ error: 'Failed to add expense', isLoading: false });
            console.error('Error adding expense:', error);
            throw error;
        }
    },

    updateExpense: async (id: number, expense: ExpenseInput) => {
        set({ isLoading: true, error: null });
        try {
            await queries.updateExpense(id, expense);
            await get().fetchExpenses();
            set({ isLoading: false });
        } catch (error) {
            set({ error: 'Failed to update expense', isLoading: false });
            console.error('Error updating expense:', error);
            throw error;
        }
    },

    deleteExpense: async (id: number) => {
        set({ isLoading: true, error: null });
        try {
            await queries.deleteExpense(id);
            await get().fetchExpenses();
            set({ isLoading: false, currentExpense: null });
        } catch (error) {
            set({ error: 'Failed to delete expense', isLoading: false });
            console.error('Error deleting expense:', error);
            throw error;
        }
    },

    addCategory: async (name: string, icon: string, color: string, budgetLimit: number = 0) => {
        try {
            const id = await queries.createCategory(name, icon, color, budgetLimit);
            await get().fetchCategories();
            return id;
        } catch (error) {
            console.error('Error adding category:', error);
            throw error;
        }
    },

    updateCategory: async (id: number, name: string, icon: string, color: string, budgetLimit: number) => {
        try {
            await queries.updateCategory(id, name, icon, color, budgetLimit);
            await get().fetchCategories();
        } catch (error) {
            console.error('Error updating category:', error);
            throw error;
        }
    },

    deleteCategory: async (id: number) => {
        try {
            await queries.deleteCategory(id);
            await get().fetchCategories();
        } catch (error) {
            console.error('Error deleting category:', error);
            throw error;
        }
    },

    setSelectedCategory: (categoryId) => set({ selectedCategory: categoryId }),
    setDateRange: (range) => set({ dateRange: range }),

    getFilteredExpenses: () => {
        const { expenses, selectedCategory, dateRange } = get();

        return expenses.filter((expense) => {
            if (selectedCategory && expense.category_id !== selectedCategory) {
                return false;
            }

            if (dateRange) {
                const expenseDate = new Date(expense.expense_date);
                const startDate = new Date(dateRange.start);
                const endDate = new Date(dateRange.end);
                if (expenseDate < startDate || expenseDate > endDate) {
                    return false;
                }
            }

            return true;
        });
    },

    getTotalExpenses: () => {
        const expenses = get().getFilteredExpenses();
        return expenses.reduce((sum, expense) => sum + expense.amount, 0);
    },

    getExpensesByCategory: () => {
        const expenses = get().getFilteredExpenses();
        const categoryTotals: { [key: string]: { total: number; color: string } } = {};

        expenses.forEach((expense) => {
            const categoryName = expense.category_name || 'Other';
            const color = expense.category_color || '#6B7280';

            if (!categoryTotals[categoryName]) {
                categoryTotals[categoryName] = { total: 0, color };
            }
            categoryTotals[categoryName].total += expense.amount;
        });

        return Object.entries(categoryTotals).map(([category, data]) => ({
            category,
            total: data.total,
            color: data.color,
        }));
    },
}));

export default useExpenseStore;
