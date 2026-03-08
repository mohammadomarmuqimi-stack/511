
import { SystemData, Office, Transaction, Payment, User, ActivityLog } from './types';

const STORAGE_KEY = 'asoams_data_v2';

const initialData: SystemData = {
  offices: [],
  transactions: [],
  payments: [],
  activityLogs: [],
  users: [
    { id: '1', username: 'moqimi', password: '1973', role: 'admin', fullName: 'مدیر سیستم' }
  ],
  companyName: 'شرکت خدمات مخابراتی نمونه',
  currency: 'AFN',
  adminPin: '1234',
  globalServices: ['کریدیت کارت', 'بسته اینترنت', 'حواله', 'پرداخت بل'],
  theme: 'blue',
  fontFamily: 'Inter',
  fontSize: 'medium',
  fontSizeAdjustment: 0,
  calendarSystem: 'jalali',
  darkMode: false,
};

export const getStore = (): SystemData => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return initialData;
    const parsed = JSON.parse(data);
    return {
      ...initialData,
      ...parsed,
      offices: Array.isArray(parsed.offices) ? parsed.offices.map((o: any) => ({ ...o, services: o.services || [] })) : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
      users: Array.isArray(parsed.users) ? parsed.users : initialData.users,
      globalServices: Array.isArray(parsed.globalServices) ? parsed.globalServices : initialData.globalServices,
    };
  } catch (error) {
    console.error("Critical: Storage corrupted, falling back to initial data.", error);
    return initialData;
  }
};

export const saveStore = (data: SystemData) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

const generateId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

const logActivity = (action: string, details: string) => {
  const store = getStore();
  const session = localStorage.getItem('asoams_session');
  const user = session ? JSON.parse(session) : { id: 'system', fullName: 'سیستم' };
  
  const log: ActivityLog = {
    id: generateId(),
    userId: user.id,
    userName: user.fullName,
    action,
    details,
    timestamp: new Date().toISOString()
  };
  
  store.activityLogs.unshift(log);
  if (store.activityLogs.length > 100) store.activityLogs.pop();
  saveStore(store);
};

// --- Auth Functions ---
// ... (rest of the file)
export const validateLogin = (username: string, password: string): User | null => {
  const store = getStore();
  const user = store.users.find(u => u.username === username && u.password === password);
  if (user) {
    logActivity('ورود به سیستم', `کاربر ${user.fullName} وارد شد`);
  }
  return user ? { ...user } : null;
};

// --- Settings Functions ---
export const updateSettings = (updates: Partial<Pick<SystemData, 'companyName' | 'currency' | 'adminPin' | 'theme' | 'fontFamily' | 'fontSize' | 'fontSizeAdjustment' | 'calendarSystem' | 'darkMode' | 'themeMode'>>) => {
  const store = getStore();
  const updatedStore = { ...store, ...updates };
  saveStore(updatedStore);
  logActivity('تغییر تنظیمات', 'تنظیمات سیستم بروزرسانی شد');
  return updatedStore;
};

// --- User Functions ---
export const addUser = (user: Omit<User, 'id'>) => {
  const store = getStore();
  const newUser: User = { ...user, id: generateId() };
  store.users.push(newUser);
  saveStore(store);
  logActivity('افزودن کاربر', `کاربر جدید: ${user.fullName}`);
  return newUser;
};

export const updateUser = (id: string, updates: Partial<Omit<User, 'id'>>) => {
  const store = getStore();
  const index = store.users.findIndex(u => u.id === id);
  if (index !== -1) {
    store.users[index] = { ...store.users[index], ...updates };
    saveStore(store);
    logActivity('ویرایش کاربر', `اطلاعات کاربر ${store.users[index].fullName} ویرایش شد`);
  }
};

export const deleteUser = (id: string) => {
  const store = getStore();
  if (store.users.length <= 1) return;
  const user = store.users.find(u => u.id === id);
  const filteredUsers = store.users.filter(u => u.id !== id);
  saveStore({ ...store, users: filteredUsers });
  if (user) logActivity('حذف کاربر', `کاربر ${user.fullName} حذف شد`);
};

// --- Office Functions ---
export const addOffice = (office: Omit<Office, 'id' | 'balance' | 'createdAt' | 'debtAlertThreshold'>) => {
  const store = getStore();
  const newOffice: Office = {
    ...office,
    id: generateId(),
    balance: 0,
    debtAlertThreshold: 0,
    createdAt: new Date().toISOString()
  };
  store.offices.push(newOffice);
  saveStore(store);
  logActivity('افزودن دفتر', `دفتر جدید: ${office.name}`);
  return newOffice;
};

export const updateOffice = (id: string, updates: Partial<Office>) => {
  const store = getStore();
  const index = store.offices.findIndex(o => o.id === id);
  if (index !== -1) {
    store.offices[index] = { ...store.offices[index], ...updates };
    saveStore({ ...store });
    logActivity('ویرایش دفتر', `دفتر ${store.offices[index].name} ویرایش شد`);
  }
};

export const deleteOffice = (id: string) => {
  const store = getStore();
  const office = store.offices.find(o => o.id === id);
  const filteredOffices = store.offices.filter(o => o.id !== id);
  const filteredTransactions = store.transactions.filter(t => t.officeId !== id);
  const filteredPayments = store.payments.filter(p => p.officeId !== id);
  
  saveStore({
    ...store,
    offices: filteredOffices,
    transactions: filteredTransactions,
    payments: filteredPayments
  });
  if (office) logActivity('حذف دفتر', `دفتر ${office.name} حذف شد`);
};

// --- Transaction Functions ---
export const addTransaction = (tx: Omit<Transaction, 'id' | 'officeName'>) => {
  const store = getStore();
  const office = store.offices.find(o => o.id === tx.officeId);
  if (!office) throw new Error('Office not found');

  const newTx: Transaction = {
    ...tx,
    id: generateId(),
    officeName: office.name
  };

  office.balance += tx.amount;
  
  store.transactions.push(newTx);
  saveStore(store);
  logActivity('ثبت فروش', `فروش ${tx.serviceName} به ${office.name}`);
  return newTx;
};

export const deleteTransaction = (id: string) => {
  const store = getStore();
  const txIndex = store.transactions.findIndex(t => t.id === id);
  if (txIndex !== -1) {
    const tx = store.transactions[txIndex];
    const office = store.offices.find(o => o.id === tx.officeId);
    if (office) {
      office.balance -= tx.amount;
    }
    store.transactions.splice(txIndex, 1);
    saveStore({ ...store, transactions: [...store.transactions] });
    logActivity('حذف تراکنش', `تراکنش ${tx.id.slice(0, 8)} حذف شد`);
  }
};

export const updateTransaction = (id: string, updates: Partial<Transaction>) => {
  const store = getStore();
  const index = store.transactions.findIndex(t => t.id === id);
  if (index !== -1) {
    const oldTx = store.transactions[index];
    const oldOffice = store.offices.find(o => o.id === oldTx.officeId);
    
    const newOfficeId = updates.officeId || oldTx.officeId;
    const newOffice = store.offices.find(o => o.id === newOfficeId);
    const newAmount = updates.amount !== undefined ? updates.amount : oldTx.amount;

    // 1. Revert old transaction from old office balance
    if (oldOffice) {
      oldOffice.balance -= oldTx.amount;
    }

    // 2. Apply new transaction to new office balance
    if (newOffice) {
      newOffice.balance += newAmount;
    }

    // 3. Update transaction record
    const officeName = newOffice ? newOffice.name : oldTx.officeName;
    store.transactions[index] = { 
      ...store.transactions[index], 
      ...updates,
      officeName 
    };

    saveStore(store);
    logActivity('ویرایش تراکنش', `تراکنش ${id.slice(0, 8)} ویرایش شد`);
  }
};

// --- Payment Functions ---
export const addPayment = (payment: Omit<Payment, 'id' | 'officeName'>) => {
  const store = getStore();
  const office = store.offices.find(o => o.id === payment.officeId);
  if (!office) throw new Error('Office not found');

  const newPayment: Payment = {
    ...payment,
    id: generateId(),
    officeName: office.name
  };

  office.balance -= payment.amount;
  store.payments.push(newPayment);
  saveStore(store);
  logActivity('ثبت پرداخت', `دریافت ${payment.amount} از ${office.name}`);
  return newPayment;
};

export const deletePayment = (id: string) => {
  const store = getStore();
  const payIndex = store.payments.findIndex(p => p.id === id);
  if (payIndex !== -1) {
    const pay = store.payments[payIndex];
    const office = store.offices.find(o => o.id === pay.officeId);
    if (office) {
      office.balance += pay.amount;
    }
    store.payments.splice(payIndex, 1);
    saveStore({ ...store, payments: [...store.payments] });
    logActivity('حذف پرداخت', `پرداخت ${pay.id.slice(0, 8)} حذف شد`);
  }
};

export const updatePayment = (id: string, updates: Partial<Payment>) => {
  const store = getStore();
  const index = store.payments.findIndex(p => p.id === id);
  if (index !== -1) {
    const oldPayment = store.payments[index];
    const oldOffice = store.offices.find(o => o.id === oldPayment.officeId);
    
    const newOfficeId = updates.officeId || oldPayment.officeId;
    const newOffice = store.offices.find(o => o.id === newOfficeId);
    const newAmount = updates.amount !== undefined ? updates.amount : oldPayment.amount;

    // 1. Revert old payment from old office balance (Payment reduces balance, so revert adds it back)
    if (oldOffice) {
      oldOffice.balance += oldPayment.amount;
    }

    // 2. Apply new payment to new office balance
    if (newOffice) {
      newOffice.balance -= newAmount;
    }

    // 3. Update payment record
    const officeName = newOffice ? newOffice.name : oldPayment.officeName;
    store.payments[index] = { 
      ...store.payments[index], 
      ...updates,
      officeName 
    };

    saveStore(store);
    logActivity('ویرایش پرداخت', `پرداخت ${id.slice(0, 8)} ویرایش شد`);
  }
};
