export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface User {
  id: string;
  username: string;
  password?: string;
  role: 'admin' | 'staff';
  fullName: string;
  avatar?: string;
}

export interface Office {
  id: string;
  name: string;
  phone: string;
  address: string;
  balance: number; // Positive means they owe us
  debtAlertThreshold: number; // Threshold for debt alert
  createdAt: string;
  services?: string[];
}

export interface Transaction {
  id: string;
  recipientName: string;
  officeId: string;
  officeName: string;
  serviceName: string;
  amount: number;
  date: string;
  description: string;
}

export interface Payment {
  id: string;
  officeId: string;
  officeName: string;
  amount: number;
  date: string;
  description: string;
}

export type View = 'dashboard' | 'offices' | 'transactions' | 'payments' | 'reports' | 'settings';

export interface SystemData {
  offices: Office[];
  transactions: Transaction[];
  payments: Payment[];
  users: User[];
  activityLogs: ActivityLog[];
  companyName: string;
  logo?: string;
  currency: string;
  adminPin: string;
  globalServices?: string[];
  theme?: string;
  fontFamily?: string;
  fontSize?: string;
  fontSizeAdjustment?: number;
  calendarSystem?: 'jalali' | 'gregorian';
  darkMode?: boolean;
  themeMode?: 'light' | 'dark' | 'system';
}
