import * as SQLite from 'expo-sqlite';

// Database instance
let db: SQLite.SQLiteDatabase | null = null;

// Initialize database
export const initDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;

  db = await SQLite.openDatabaseAsync('borrowexpense.db');

  // Enable foreign keys
  await db.execAsync('PRAGMA foreign_keys = ON;');

  // Migration: Add missing columns to users table if they don't exist
  try {
    const tableInfo = await db.getAllAsync<{ name: string }>('PRAGMA table_info(users)');
    const columnNames = tableInfo.map(c => c.name);

    if (!columnNames.includes('name')) {
      await db.execAsync('ALTER TABLE users ADD COLUMN name TEXT');
    }
    if (!columnNames.includes('email')) {
      await db.execAsync('ALTER TABLE users ADD COLUMN email TEXT');
    }
    if (!columnNames.includes('photo_uri')) {
      await db.execAsync('ALTER TABLE users ADD COLUMN photo_uri TEXT');
    }
  } catch (error) {
    console.log('Migration error (likely already exists):', error);
  }

  // Create tables
  await db.execAsync(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pin_hash TEXT NOT NULL,
      name TEXT,
      email TEXT,
      photo_uri TEXT,
      biometric_enabled INTEGER DEFAULT 0,
      currency TEXT DEFAULT 'INR',
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Borrows table
    CREATE TABLE IF NOT EXISTS borrows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('BORROWED', 'LENT')),
      person_name TEXT NOT NULL,
      person_phone TEXT,
      amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      interest_rate REAL DEFAULT 0,
      description TEXT,
      borrow_date TEXT NOT NULL,
      due_date TEXT,
      status TEXT DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'PARTIAL', 'PAID', 'OVERDUE')),
      photo_uri TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Payments table
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      borrow_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      payment_date TEXT NOT NULL,
      payment_method TEXT DEFAULT 'CASH',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (borrow_id) REFERENCES borrows(id) ON DELETE CASCADE
    );

    -- Categories table
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      icon TEXT NOT NULL,
      color TEXT NOT NULL,
      budget_limit REAL DEFAULT 0,
      is_default INTEGER DEFAULT 0
    );

    -- Expenses table
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      expense_date TEXT NOT NULL,
      photo_uri TEXT,
      is_recurring INTEGER DEFAULT 0,
      recurring_type TEXT CHECK(recurring_type IN ('DAILY', 'WEEKLY', 'MONTHLY', NULL)),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    -- Reminders table
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      borrow_id INTEGER NOT NULL,
      reminder_date TEXT NOT NULL,
      is_sent INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (borrow_id) REFERENCES borrows(id) ON DELETE CASCADE
    );

    -- Create indexes for better performance
    CREATE INDEX IF NOT EXISTS idx_borrows_status ON borrows(status);
    CREATE INDEX IF NOT EXISTS idx_borrows_type ON borrows(type);
    CREATE INDEX IF NOT EXISTS idx_borrows_due_date ON borrows(due_date);
    CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expense_date);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);
    CREATE INDEX IF NOT EXISTS idx_payments_borrow ON payments(borrow_id);
  `);

  // Insert default categories if not exist
  await insertDefaultCategories(db);

  return db;
};

// Insert default expense categories
const insertDefaultCategories = async (database: SQLite.SQLiteDatabase) => {
  const defaultCategories = [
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

  for (const category of defaultCategories) {
    try {
      await database.runAsync(
        `INSERT OR IGNORE INTO categories (name, icon, color, is_default) VALUES (?, ?, ?, 1)`,
        [category.name, category.icon, category.color]
      );
    } catch (error) {
      // Ignore duplicate errors
    }
  }
};

// Get database instance
export const getDatabase = (): SQLite.SQLiteDatabase => {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
};

// Close database
export const closeDatabase = async () => {
  if (db) {
    await db.closeAsync();
    db = null;
  }
};

export default { initDatabase, getDatabase, closeDatabase };
