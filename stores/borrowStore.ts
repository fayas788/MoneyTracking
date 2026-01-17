import { create } from 'zustand';
import * as queries from '../services/database/queries';
import type { Borrow, BorrowInput, Payment, PaymentInput } from '../services/database/queries';

interface BorrowState {
    borrows: Borrow[];
    currentBorrow: Borrow | null;
    payments: Payment[];
    isLoading: boolean;
    error: string | null;
    filter: 'ALL' | 'BORROWED' | 'LENT';
    statusFilter: 'ALL' | 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
    searchQuery: string;

    // Actions
    fetchBorrows: () => Promise<void>;
    fetchBorrowById: (id: number) => Promise<void>;
    fetchPayments: (borrowId: number) => Promise<void>;
    addBorrow: (borrow: BorrowInput) => Promise<number>;
    updateBorrow: (id: number, updates: Partial<BorrowInput>) => Promise<void>;
    deleteBorrow: (id: number) => Promise<void>;
    addPayment: (payment: PaymentInput) => Promise<void>;
    deletePayment: (id: number) => Promise<void>;
    setFilter: (filter: 'ALL' | 'BORROWED' | 'LENT') => void;
    setStatusFilter: (status: 'ALL' | 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE') => void;
    setSearchQuery: (query: string) => void;
    getFilteredBorrows: () => Borrow[];
}

export const useBorrowStore = create<BorrowState>((set, get) => ({
    borrows: [],
    currentBorrow: null,
    payments: [],
    isLoading: false,
    error: null,
    filter: 'ALL',
    statusFilter: 'ALL',
    searchQuery: '',

    fetchBorrows: async () => {
        set({ isLoading: true, error: null });
        try {
            const borrows = await queries.getAllBorrows();
            set({ borrows, isLoading: false });
        } catch (error) {
            set({ error: 'Failed to fetch borrows', isLoading: false });
            console.error('Error fetching borrows:', error);
        }
    },

    fetchBorrowById: async (id: number) => {
        set({ isLoading: true, error: null });
        try {
            const borrow = await queries.getBorrowById(id);
            set({ currentBorrow: borrow, isLoading: false });
        } catch (error) {
            set({ error: 'Failed to fetch borrow details', isLoading: false });
            console.error('Error fetching borrow:', error);
        }
    },

    fetchPayments: async (borrowId: number) => {
        try {
            const payments = await queries.getPaymentsByBorrowId(borrowId);
            set({ payments });
        } catch (error) {
            console.error('Error fetching payments:', error);
        }
    },

    addBorrow: async (borrow: BorrowInput) => {
        set({ isLoading: true, error: null });
        try {
            const id = await queries.createBorrow(borrow);
            await get().fetchBorrows();
            set({ isLoading: false });
            return id;
        } catch (error) {
            set({ error: 'Failed to add borrow', isLoading: false });
            console.error('Error adding borrow:', error);
            throw error;
        }
    },

    updateBorrow: async (id: number, updates: Partial<BorrowInput>) => {
        set({ isLoading: true, error: null });
        try {
            await queries.updateBorrow(id, updates);
            await get().fetchBorrows();
            if (get().currentBorrow?.id === id) {
                await get().fetchBorrowById(id);
            }
            set({ isLoading: false });
        } catch (error) {
            set({ error: 'Failed to update borrow', isLoading: false });
            console.error('Error updating borrow:', error);
            throw error;
        }
    },

    deleteBorrow: async (id: number) => {
        set({ isLoading: true, error: null });
        try {
            await queries.deleteBorrow(id);
            await get().fetchBorrows();
            set({ isLoading: false, currentBorrow: null });
        } catch (error) {
            set({ error: 'Failed to delete borrow', isLoading: false });
            console.error('Error deleting borrow:', error);
            throw error;
        }
    },

    addPayment: async (payment: PaymentInput) => {
        set({ isLoading: true, error: null });
        try {
            await queries.addPayment(payment);
            await get().fetchBorrows();
            await get().fetchPayments(payment.borrow_id);
            if (get().currentBorrow?.id === payment.borrow_id) {
                await get().fetchBorrowById(payment.borrow_id);
            }
            set({ isLoading: false });
        } catch (error) {
            set({ error: 'Failed to add payment', isLoading: false });
            console.error('Error adding payment:', error);
            throw error;
        }
    },

    deletePayment: async (id: number) => {
        set({ isLoading: true, error: null });
        try {
            await queries.deletePayment(id);
            await get().fetchBorrows();
            const currentBorrowId = get().currentBorrow?.id;
            if (currentBorrowId) {
                await get().fetchPayments(currentBorrowId);
                await get().fetchBorrowById(currentBorrowId);
            }
            set({ isLoading: false });
        } catch (error) {
            set({ error: 'Failed to delete payment', isLoading: false });
            console.error('Error deleting payment:', error);
            throw error;
        }
    },

    setFilter: (filter) => set({ filter }),
    setStatusFilter: (statusFilter) => set({ statusFilter }),
    setSearchQuery: (searchQuery) => set({ searchQuery }),

    getFilteredBorrows: () => {
        const { borrows, filter, statusFilter, searchQuery } = get();

        return borrows.filter((borrow) => {
            // Type filter
            if (filter !== 'ALL' && borrow.type !== filter) {
                return false;
            }

            // Status filter
            if (statusFilter !== 'ALL' && borrow.status !== statusFilter) {
                return false;
            }

            // Search filter
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                return (
                    borrow.person_name.toLowerCase().includes(query) ||
                    borrow.description?.toLowerCase().includes(query)
                );
            }

            return true;
        });
    },
}));

export default useBorrowStore;
