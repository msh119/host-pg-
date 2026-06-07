/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  FileSpreadsheet, 
  Download, 
  Upload, 
  Search, 
  Calendar, 
  Coins, 
  Users, 
  UserPlus,
  Factory,
  TrendingUp, 
  TrendingDown,
  RefreshCw, 
  SlidersHorizontal,
  X,
  CheckCircle,
  HelpCircle,
  AlertCircle,
  Hash,
  Scale,
  Cloud,
  LogOut,
  ExternalLink,
  Lock,
  Settings
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { PurchaseItem, SupplierItem, MerchantItem, SaleItem, FactorySaleItem, FactoryTransactionItem, AssayInspectionItem } from './types';
import { User } from 'firebase/auth';
import {
  initAuth,
  googleSignIn,
  googleSignInRedirect,
  checkRedirectResult,
  logoutGoogle,
  listSpreadsheets,
  createSpreadsheet,
  pushToGoogleSheets,
  pushAllClientsToGoogleSheets,
  pullFromGoogleSheets,
  fetchSpreadsheetWorksheets
} from './googleSheetsService';

const initialAssayInspections: AssayInspectionItem[] = [
  {
    id: 'ai-1',
    date: '2026-06-05',
    clientName: 'خالد عبد الرحمن السيوطي',
    weight: 45.80,
    carat: '21',
    pricePerGram: 3150,
    totalPrice: 144270,
    assayFee: 200,
    ingotNumber: 'ING-99482',
    assayType: 'XRF'
  },
  {
    id: 'ai-2',
    date: '2026-06-06',
    clientName: 'معمل الصاغة الحديث',
    weight: 12.50,
    carat: '24',
    pricePerGram: 3600,
    totalPrice: 45000,
    assayFee: 150,
    ingotNumber: 'ING-44810',
    assayType: 'بلدي'
  }
];

// Initial data to make the experience immediately rich
const initialPurchases: PurchaseItem[] = [
  {
    id: 'p-1',
    date: '2026-06-05',
    clientName: 'أحمد محمود العسيلي',
    weight: 25.45,
    carat: '21',
    pricePerGram: 3150,
    totalPrice: 80167.5,
    assayType: 'XRF',
    assayFee: 150,
    paidAmount: 80000,
    discount: 317.5,
    remaining: 0,
    status: 'مكتمل'
  },
  {
    id: 'p-2',
    date: '2026-06-06',
    clientName: 'شركة النور للمجوهرات',
    weight: 110.2,
    carat: '18',
    pricePerGram: 2700,
    totalPrice: 297540,
    assayType: 'بلدي',
    assayFee: 200,
    paidAmount: 290000,
    discount: 0,
    remaining: 7740,
    status: 'دفع جزئي'
  }
];

const initialSuppliers: SupplierItem[] = [
  {
    id: 's-1',
    date: '2026-06-04',
    supplierName: 'مسبك القاهرة للذهب الغفل',
    value: 500000,
    weight: 158.5
  },
  {
    id: 's-2',
    date: '2026-06-06',
    supplierName: 'مورد الذهب الخام الفردوس',
    value: 350000,
    weight: 111.1
  }
];

const initialMerchants: MerchantItem[] = [
  {
    id: 'm-1',
    date: '2026-06-05',
    merchantName: 'شركة القدس لتجارة السبائك',
    value: 620000,
    weight: 196.8
  },
  {
    id: 'm-2',
    date: '2026-06-06',
    merchantName: 'مجوهرات الصفا والمروة',
    value: 280000,
    weight: 88.9
  }
];

const initialSales: SaleItem[] = [
  {
    id: 'sale-1',
    date: '2026-06-05',
    merchantName: 'شركة القدس لتجارة السبائك',
    weight: 50,
    carat: '21',
    pricePerGram: 3200,
    totalPrice: 160000,
    receivedCash: 100000,
    receivedGold: 15,
    remainingCash: 60000,
    remainingGold: 0,
    notes: 'تم البيع واستلام دفعة كاش وذهب كسر'
  },
  {
    id: 'sale-2',
    date: '2026-06-06',
    merchantName: 'مجوهرات الصفا والمروة',
    weight: 30,
    carat: '18',
    pricePerGram: 2750,
    totalPrice: 82500,
    receivedCash: 82500,
    receivedGold: 0,
    remainingCash: 0,
    remainingGold: 0,
    notes: 'بيع نقدي بالكامل'
  }
];

export default function App() {
  // State from LocalStorage or defaults
  const [assayInspections, setAssayInspections] = useState<AssayInspectionItem[]>(() => {
    const saved = localStorage.getItem('gold_assay_inspections');
    return saved !== null ? JSON.parse(saved) : initialAssayInspections;
  });

  const [purchases, setPurchases] = useState<PurchaseItem[]>(() => {
    const saved = localStorage.getItem('gold_purchases');
    return saved !== null ? JSON.parse(saved) : initialPurchases;
  });

  const [suppliers, setSuppliers] = useState<SupplierItem[]>(() => {
    const saved = localStorage.getItem('gold_suppliers');
    return saved !== null ? JSON.parse(saved) : initialSuppliers;
  });

  const [merchants, setMerchants] = useState<MerchantItem[]>(() => {
    const saved = localStorage.getItem('gold_merchants');
    return saved !== null ? JSON.parse(saved) : initialMerchants;
  });

  const [sales, setSales] = useState<SaleItem[]>(() => {
    const saved = localStorage.getItem('gold_sales');
    return saved !== null ? JSON.parse(saved) : initialSales;
  });

  const [factorySales, setFactorySales] = useState<FactorySaleItem[]>(() => {
    const saved = localStorage.getItem('gold_factory_sales');
    return saved !== null ? JSON.parse(saved) : [
      {
        id: 'fs-mock-1',
        date: new Date().toISOString().split('T')[0],
        factoryName: 'مصنع الأمل سويس جولد',
        weight: 125.50,
        caliberShare: 999.9,
        pricePerGram: 3650,
        totalPrice: 458075,
        fineGoldWeight: 125.4875,
        notes: 'بيعه صب أولى - ذهب مصفى'
      },
      {
        id: 'fs-mock-2',
        date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        factoryName: 'مصنع الهدى والمصوغات',
        weight: 90.00,
        caliberShare: 875.0,
        pricePerGram: 3150,
        totalPrice: 283500,
        fineGoldWeight: 78.75,
        notes: 'ذهب كسر مباع كخرام عيار 21'
      }
    ];
  });

  const [factoryTransactions, setFactoryTransactions] = useState<FactoryTransactionItem[]>(() => {
    const saved = localStorage.getItem('gold_factory_transactions');
    return saved !== null ? JSON.parse(saved) : [
      {
        id: 'ft-mock-1',
        date: new Date().toISOString().split('T')[0],
        factoryName: 'مصنع الأمل سويس جولد',
        type: 'استلام كاش',
        amountCash: 300000,
        amountGoldFine: 0,
        notes: 'دفعة سداد نقدية بالصندوق'
      },
      {
        id: 'ft-mock-2',
        date: new Date().toISOString().split('T')[0],
        factoryName: 'مصنع الأمل سويس جولد',
        type: 'استلام ذهب صافي',
        amountCash: 0,
        amountGoldFine: 45.50,
        notes: 'استرداد ذهب مصفى عيار 24'
      }
    ];
  });

  // State for selected supplier details page
  const [selectedSupplierPage, setSelectedSupplierPage] = useState<string | null>(null);

  // Lists of all unique names registered in the system
  const uniqueSupplierNames = useMemo(() => {
    const names = suppliers.map(s => s.supplierName.trim()).filter(Boolean);
    return Array.from(new Set(names));
  }, [suppliers]);

  const uniqueMerchantNames = useMemo(() => {
    const names = merchants.map(m => m.merchantName.trim()).filter(Boolean);
    return Array.from(new Set(names));
  }, [merchants]);

  const uniqueFactoryNames = useMemo(() => {
    const names1 = factorySales.map(fs => fs.factoryName.trim());
    const names2 = factoryTransactions.map(ft => ft.factoryName.trim());
    const combined = names1.concat(names2).filter(Boolean);
    return Array.from(new Set(combined));
  }, [factorySales, factoryTransactions]);

  // Helper to calculate statistics for any single supplier name
  const getSupplierStats = (name: string) => {
    const deposits = suppliers.filter(s => s.supplierName.trim() === name.trim());
    const totalDepositedCash = deposits.reduce((sum, d) => sum + d.value, 0);
    const totalDepositedGold = deposits.reduce((sum, d) => sum + d.weight, 0);

    const linkedPurchases = purchases.filter(p => p.supplierName?.trim() === name.trim());
    
    // Spent cash = Sum of (paidAmount + assayFee) from this supplier's treasury
    const totalSpentCash = linkedPurchases.reduce((sum, p) => sum + p.paidAmount + p.assayFee, 0);
    
    // Total gold weight acquired from the purchases funded by this supplier
    const totalAcquiredGold = linkedPurchases.reduce((sum, p) => sum + p.weight, 0);

    // Remaining cash budget in treasury
    const remainingCash = totalDepositedCash - totalSpentCash;
    
    // Total active/current gold balance (Supplied Gold + Acquired Gold from client purchases)
    const currentGoldBalance = totalDepositedGold + totalAcquiredGold;

    return {
      deposits,
      linkedPurchases,
      totalDepositedCash,
      totalDepositedGold,
      totalSpentCash,
      totalAcquiredGold,
      remainingCash,
      currentGoldBalance
    };
  };

  // Helper to calculate statistics and treasury values for a merchant
  const getMerchantStats = (name: string) => {
    // General transactions / deposits / credits for this merchant from general ledger
    const generalEntries = merchants.filter(m => m.merchantName.trim().toLowerCase() === name.trim().toLowerCase());
    const totalGeneralCash = generalEntries.reduce((sum, e) => sum + e.value, 0);
    const totalGeneralGold = generalEntries.reduce((sum, e) => sum + e.weight, 0);

    // Sales transactions (purchasing gold from us) linked to this merchant
    const linkedSales = sales.filter(s => s.merchantName.trim().toLowerCase() === name.trim().toLowerCase());
    const totalSoldGold = linkedSales.reduce((sum, s) => sum + s.weight, 0);
    const totalReceivedGoldFromSales = linkedSales.reduce((sum, s) => sum + s.receivedGold, 0);
    const totalSoldValue = linkedSales.reduce((sum, s) => sum + s.totalPrice, 0);
    const totalReceivedCashFromSales = linkedSales.reduce((sum, s) => sum + s.receivedCash, 0);

    // Net cash and gold treasury balances for this merchant:
    // If netCashDebt is positive, merchant owes us money (indebtedness).
    // If negative, merchant has surplus cash with us (his cash balance is positive).
    const netCashDebt = totalSoldValue - (totalReceivedCashFromSales + totalGeneralCash);
    
    // If netGoldDebt is positive, merchant owes us gold weight.
    // If negative, merchant has stored gold weight with us (his gold treasury is positive).
    const netGoldDebt = totalSoldGold - (totalReceivedGoldFromSales + totalGeneralGold);

    return {
      generalEntries,
      linkedSales,
      totalGeneralCash,
      totalGeneralGold,
      totalSoldGold,
      totalReceivedGoldFromSales,
      totalSoldValue,
      totalReceivedCashFromSales,
      netCashDebt,
      netGoldDebt
    };
  };

  // Helper to calculate statistics and safe balances for a Factory
  const getFactoryStats = (name: string) => {
    const nameLower = name.trim().toLowerCase();
    const linkedSales = factorySales.filter(fs => fs.factoryName.trim().toLowerCase() === nameLower);
    const totalSoldWeight = linkedSales.reduce((sum, fs) => sum + fs.weight, 0);
    const totalFineGoldWeight = linkedSales.reduce((sum, fs) => sum + fs.fineGoldWeight, 0);
    const totalSoldValue = linkedSales.reduce((sum, fs) => sum + fs.totalPrice, 0);

    const linkedTransactions = factoryTransactions.filter(ft => ft.factoryName.trim().toLowerCase() === nameLower);
    const totalReceivedCash = linkedTransactions.filter(t => t.type === 'استلام كاش').reduce((sum, t) => sum + t.amountCash, 0);
    const totalReceivedGoldFine = linkedTransactions.filter(t => t.type === 'استلام ذهب صافي').reduce((sum, t) => sum + t.amountGoldFine, 0);
    const totalStartingBalanceCash = linkedTransactions.filter(t => t.type === 'رصيد أول المدة').reduce((sum, t) => sum + t.amountCash, 0);
    const totalStartingBalanceGoldFine = linkedTransactions.filter(t => t.type === 'رصيد أول المدة').reduce((sum, t) => sum + t.amountGoldFine, 0);

    // Owed cash by Factory to us
    const netCashDebt = totalSoldValue - (totalReceivedCash + totalStartingBalanceCash);

    // Owed pure gold (24 karat / 1000) weight by Factory to us
    const netGoldDebt = totalFineGoldWeight - (totalReceivedGoldFine + totalStartingBalanceGoldFine);

    return {
      linkedSales,
      linkedTransactions,
      totalSoldWeight,
      totalFineGoldWeight,
      totalSoldValue,
      totalReceivedCash,
      totalReceivedGoldFine,
      totalStartingBalanceCash,
      totalStartingBalanceGoldFine,
      netCashDebt,
      netGoldDebt
    };
  };

  // Custom Confirmation Dialog State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'success' | 'info';
    onConfirm: () => void;
    onCancel?: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const triggerConfirm = (
    title: string,
    message: string,
    onConfirm: () => void,
    type: 'danger' | 'warning' | 'success' | 'info' = 'warning',
    confirmText: string = 'نعم، متأكد',
    cancelText: string = 'إلغاء',
    onCancel?: () => void
  ) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      confirmText,
      cancelText,
      type,
      onConfirm: () => {
        onConfirm();
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
      onCancel: () => {
        if (onCancel) onCancel();
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Save automatically when changes occur
  useEffect(() => {
    localStorage.setItem('gold_assay_inspections', JSON.stringify(assayInspections));
  }, [assayInspections]);

  useEffect(() => {
    localStorage.setItem('gold_purchases', JSON.stringify(purchases));
  }, [purchases]);

  useEffect(() => {
    localStorage.setItem('gold_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('gold_merchants', JSON.stringify(merchants));
  }, [merchants]);

  useEffect(() => {
    localStorage.setItem('gold_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('gold_factory_sales', JSON.stringify(factorySales));
  }, [factorySales]);

  useEffect(() => {
    localStorage.setItem('gold_factory_transactions', JSON.stringify(factoryTransactions));
  }, [factoryTransactions]);

  // Admin Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('admin_authenticated_mas2026') === 'true';
  });
  const [adminPasscode, setAdminPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPasscode === '.mas2026' || adminPasscode === 'mas2026') {
      localStorage.setItem('admin_authenticated_mas2026', 'true');
      setIsAuthenticated(true);
      setAuthError(null);
      showNotification('تم تسجيل الدخول بصلاحيات المسؤول بنجاح فائق!', 'success');
    } else {
      setAuthError('الرمز المدخل غير صحيح! يرجى إعادة المحاولة.');
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('admin_authenticated_mas2026');
    setIsAuthenticated(false);
    setAdminPasscode('');
    showNotification('تم تسجيل الخروج بنجاح فائق.', 'info');
  };

  // Google Sheets integration state
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleAuthLastError, setGoogleAuthLastError] = useState<{ code?: string; message?: string } | null>(null);
  const [showFaqGuide, setShowFaqGuide] = useState(false);
  const [spreadsheetId, setSpreadsheetId] = useState<string>(() => {
    return localStorage.getItem('google_sheets_spreadsheet_id') || '';
  });
  const [userSheetsList, setUserSheetsList] = useState<Array<{ id: string; name: string }>>([]);
  const [worksheetsList, setWorksheetsList] = useState<Array<{ title: string; sheetId: number }>>([]);

  const loadWorksheetsGids = async (idOfSpreadsheet?: string) => {
    const activeId = idOfSpreadsheet !== undefined ? idOfSpreadsheet : spreadsheetId;
    if (!googleToken || !activeId) {
      setWorksheetsList([]);
      return;
    }
    try {
      const sheets = await fetchSpreadsheetWorksheets(googleToken, activeId);
      setWorksheetsList(sheets);
    } catch (err) {
      console.error('Error loading worksheets GIDs:', err);
    }
  };

  const getPartnerWorksheetTitle = (prefix: string, rawName: string): string => {
    const clean = rawName.replace(/[*?:/\\\[\]]/g, '').trim();
    return `${prefix} - ${clean}`.slice(0, 30);
  };

  const getWorksheetUrl = (tabTitle: string): string => {
    if (!spreadsheetId) return '';
    const cleanProposed = tabTitle.trim().toLowerCase();
    const matched = worksheetsList.find(w => w.title.trim().toLowerCase() === cleanProposed);
    if (matched) {
      return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit#gid=${matched.sheetId}`;
    }
    return `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
  };

  useEffect(() => {
    if (googleToken && spreadsheetId) {
      loadWorksheetsGids();
    } else {
      setWorksheetsList([]);
    }
  }, [googleToken, spreadsheetId]);

  // Auto-Sync States
  const [isAutoSyncing, setIsAutoSyncing] = useState(false);
  const [autoSyncStatus, setAutoSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [autoSyncError, setAutoSyncError] = useState<string | null>(null);

  const loadUserSpreadsheets = async (token: string) => {
    try {
      const list = await listSpreadsheets(token);
      setUserSheetsList(list);
    } catch (err) {
      console.error('Error fetching spreadsheets:', err);
    }
  };

  useEffect(() => {
    // 1. Process Google sign-in redirect results on mount (ideal for mobile and Safari/Brave/Vercel domains)
    const processRedirects = async () => {
      try {
        const result = await checkRedirectResult();
        if (result) {
          setGoogleUser(result.user);
          setGoogleToken(result.accessToken);
          showNotification('تم تسجيل الدخول بحساب Google بنجاح!', 'success');
          await loadUserSpreadsheets(result.accessToken);
        }
      } catch (err: any) {
        console.error('Error handling Google Sign-In redirect result:', err);
        const errCode = err.code || 'unknown';
        const errMsg = err.message || String(err);
        setGoogleAuthLastError({ code: errCode, message: errMsg });
        showNotification('تحذير: فشلت مزامنة إعادة توجيه جوجل: ' + errMsg, 'error');
      }
    };

    processRedirects();

    // 2. Standard subscription for auth state changes
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
        loadUserSpreadsheets(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Reactive Debounced Automatic Sync Engine (Ensures Google Connection is Live and Auto-syncing)
  useEffect(() => {
    if (!googleToken || !spreadsheetId) {
      setAutoSyncStatus('idle');
      return;
    }

    const timer = setTimeout(async () => {
      setIsAutoSyncing(true);
      setAutoSyncStatus('syncing');
      setAutoSyncError(null);
      try {
        await pushAllClientsToGoogleSheets(
          googleToken,
          spreadsheetId,
          purchases,
          suppliers,
          merchants,
          sales,
          factorySales,
          factoryTransactions,
          assayInspections
        );
        setAutoSyncStatus('success');
        loadWorksheetsGids(spreadsheetId);
      } catch (err: any) {
        console.error('Auto Sync Engine Failed:', err);
        setAutoSyncStatus('error');
        setAutoSyncError(err.message || String(err));
      } finally {
        setIsAutoSyncing(false);
      }
    }, 2000); // 2-second debounce timer to bundle quick changes together

    return () => clearTimeout(timer);
  }, [googleToken, spreadsheetId, purchases, suppliers, merchants, sales, factorySales, factoryTransactions, assayInspections]);

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setGoogleAuthLastError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setGoogleToken(result.accessToken);
        setGoogleAuthLastError(null);
        showNotification('تم تسجيل الدخول بحساب Google بنجاح!', 'success');
        await loadUserSpreadsheets(result.accessToken);
      }
    } catch (err: any) {
      console.error('Google Sign-In Error Details:', err);
      const errCode = err.code || 'unknown';
      const errMsg = err.message || String(err);
      setGoogleAuthLastError({ code: errCode, message: errMsg });
      
      if (errCode === 'auth/popup-closed-by-user' || errCode === 'auth/cancelled-popup-request') {
        showNotification('تم إغلاق النافذة المنبثقة. يرجى تجربة خيار زر إعادة التوجيه الأكثر ثباتاً بالأسفل.', 'info');
      } else {
        showNotification('فشل تسجيل الدخول بـ Google: ' + errMsg, 'error');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleSignInRedirect = async () => {
    setIsGoogleLoading(true);
    setGoogleAuthLastError(null);
    try {
      showNotification('جاري جلب صفحة جوجل الآمنة وإعادة التوجيه...', 'info');
      await googleSignInRedirect();
    } catch (err: any) {
      console.error('Google Sign-In Redirect Error Details:', err);
      const errCode = err.code || 'unknown';
      const errMsg = err.message || String(err);
      setGoogleAuthLastError({ code: errCode, message: errMsg });
      showNotification('فشل بدء تسجيل الدخول بـ Google: ' + errMsg, 'error');
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    try {
      await logoutGoogle();
      setGoogleUser(null);
      setGoogleToken(null);
      setUserSheetsList([]);
      showNotification('تم تسجيل الخروج وإلغاء الربط بنجاح.', 'success');
    } catch (err: any) {
      showNotification('حدث خطأ أثناء تسجيل الخروج', 'error');
    }
  };

  const handleCreateNewSheet = async () => {
    if (!googleToken) {
      showNotification('الرجاء تسجيل الدخول أولاً لتتمكن من إنشاء ملف.', 'error');
      return;
    }
    setIsGoogleLoading(true);
    try {
      const newSheetId = await createSpreadsheet(googleToken);
      setSpreadsheetId(newSheetId);
      localStorage.setItem('google_sheets_spreadsheet_id', newSheetId);
      showNotification('تم إنشاء جدول Google Sheets جديد بنجاح وتهيئته بالصفحات اللازمة!', 'success');
      await loadUserSpreadsheets(googleToken);
      await loadWorksheetsGids(newSheetId);
    } catch (err: any) {
      showNotification('فشل إنشاء جدول جديد: ' + (err.message || err), 'error');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handlePushToSheets = async () => {
    if (!googleToken) {
      showNotification('الرجاء تسجيل الدخول أولاً.', 'error');
      return;
    }
    if (!spreadsheetId) {
      showNotification('الرجاء اختيار أو إنشاء جدول Google Sheets أولاً.', 'error');
      return;
    }

    triggerConfirm(
      'تنبيه المزامنة السحابية الشاملة',
      'هل أنت متأكد من رغبتك في تصدير البيانات المحلية إلى ورقة عمل Google Sheets المحددة؟\n\nهذا الإجراء سيقوم بتحديث ومزامنة كافة الصفحات الأساسية (المشتريات، الموردين، التجار، مبيعات المصانع، الخزائن) بالإضافة إلى إنشاء شيت/صفحة منفصلة تماماً لكل عميل ومورد وتاجر ومصنع لعرض حساباته التفصيلية أونلاين.',
      async () => {
        setIsGoogleLoading(true);
        try {
          await pushAllClientsToGoogleSheets(
            googleToken,
            spreadsheetId,
            purchases,
            suppliers,
            merchants,
            sales,
            factorySales,
            factoryTransactions,
            assayInspections
          );
          showNotification('تم تصدير وتحديث كافة البيانات والحسابات الفردية للشركاء في Google Sheets بنجاح فائق!', 'success');
          await loadWorksheetsGids(spreadsheetId);
        } catch (err: any) {
          showNotification('فشل تصدير البيانات سحابياً: ' + (err.message || err), 'error');
        } finally {
          setIsGoogleLoading(false);
        }
      },
      'warning',
      'تصدير واستبدال سحابي',
      'تراجع'
    );
  };

  const handlePullFromSheets = async () => {
    if (!googleToken) {
      showNotification('الرجاء تسجيل الدخول أولاً.', 'error');
      return;
    }
    if (!spreadsheetId) {
      showNotification('الرجاء اختيار أو إنشاء جدول Google Sheets أولاً.', 'error');
      return;
    }

    triggerConfirm(
      'تنبيه الاستيراد السحابي',
      'هل أنت متأكد من رغبتك في جلب/استيراد كافة البيانات من ورقة عمل Google Sheets المحددة؟\n\nهذا الإجراء سيقوم بمسح واستبدال بياناتك المحلية الحالية في هذا المتصفح لتتطابق تماماً مع محتويات جدول Google Sheets.',
      async () => {
        setIsGoogleLoading(true);
        try {
          const imported = await pullFromGoogleSheets(googleToken, spreadsheetId);
          setPurchases(imported.purchases);
          setSuppliers(imported.suppliers);
          setMerchants(imported.merchants);
          if (imported.sales) setSales(imported.sales);
          if (imported.factorySales) setFactorySales(imported.factorySales);
          if (imported.factoryTransactions) setFactoryTransactions(imported.factoryTransactions);
          if (imported.assayInspections) setAssayInspections(imported.assayInspections);
          showNotification('تم استيراد ومزامنة كافة الجداول وقواعد البيانات مع Google Sheets بنجاح!', 'success');
          await loadWorksheetsGids(spreadsheetId);
        } catch (err: any) {
          showNotification('فشل استيراد البيانات سحابياً: ' + (err.message || err), 'error');
        } finally {
          setIsGoogleLoading(false);
        }
      },
      'warning',
      'استيراد واستبدال محلي',
      'تراجع'
    );
  };

  // Tab state 'assay_inspections' | 'purchases' | 'suppliers' | 'merchants' | 'factories' | 'sync'
  const [activeTab, setActiveTab] = useState<'assay_inspections' | 'purchases' | 'suppliers' | 'merchants' | 'factories' | 'sync'>('assay_inspections');

  // Suppliers sub-tab to navigate between deposits ledger and supplier-specific accounts
  const [supplierSubTab, setSupplierSubTab] = useState<'all' | 'ledger'>('all');
  const [selectedLedgerSupplier, setSelectedLedgerSupplier] = useState<string>('');

  // Merchants sub-tab to navigate between general, ledger/treasury, and list of sales
  const [merchantSubTab, setMerchantSubTab] = useState<'all' | 'ledger' | 'sales'>('all');
  const [selectedLedgerMerchant, setSelectedLedgerMerchant] = useState<string>('');

  // Factories states (سجل ومصانع تصفير ميزان الذهب)
  const [factorySubTab, setFactorySubTab] = useState<'sales' | 'ledger'>('sales');
  const [selectedLedgerFactory, setSelectedLedgerFactory] = useState<string>('');

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [caratFilter, setCaratFilter] = useState('الكل');
  const [statusFilter, setStatusFilter] = useState('الكل');
  const [assayFilter, setAssayFilter] = useState('الكل');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Editing state trackers
  const [editingId, setEditingId] = useState<string | null>(null);

  // Notifications or toast message
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // File input ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form states
  const [assayInspectionForm, setAssayInspectionForm] = useState({
    date: new Date().toISOString().split('T')[0],
    clientName: '',
    weight: '',
    carat: '21',
    pricePerGram: '',
    totalPrice: '',
    assayFee: '',
    ingotNumber: '',
    assayType: 'XRF' as 'بلدي' | 'XRF'
  });

  const [purchaseForm, setPurchaseForm] = useState({
    date: new Date().toISOString().split('T')[0],
    clientName: '',
    weight: '',
    carat: '21',
    pricePerGram: '',
    totalPrice: '',
    assayType: 'بلدي' as 'بلدي' | 'XRF',
    assayFee: '',
    paidAmount: '',
    discount: '',
    remaining: '',
    status: 'مكتمل',
    supplierId: '',
    supplierName: ''
  });

  const [supplierForm, setSupplierForm] = useState({
    date: new Date().toISOString().split('T')[0],
    supplierName: '',
    value: '',
    weight: ''
  });

  const [merchantForm, setMerchantForm] = useState({
    date: new Date().toISOString().split('T')[0],
    merchantName: '',
    value: '',
    weight: ''
  });

  const [saleForm, setSaleForm] = useState({
    date: new Date().toISOString().split('T')[0],
    merchantName: '',
    weight: '',
    carat: '21',
    pricePerGram: '',
    totalPrice: '',
    receivedCash: '',
    receivedGold: '',
    notes: ''
  });

  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);

  const [factoryForm, setFactoryForm] = useState({
    date: new Date().toISOString().split('T')[0],
    factoryName: '',
    weight: '',
    caliberShare: '999.9',
    pricePerGram: '',
    totalPrice: '',
    notes: ''
  });

  const [editingFactorySaleId, setEditingFactorySaleId] = useState<string | null>(null);

  const [factoryTransactionForm, setFactoryTransactionForm] = useState({
    date: new Date().toISOString().split('T')[0],
    factoryName: '',
    type: 'استلام كاش' as 'استلام كاش' | 'استلام ذهب صافي' | 'رصيد أول المدة',
    amountCash: '',
    amountGoldFine: '',
    notes: ''
  });

  const [editingFactoryTxId, setEditingFactoryTxId] = useState<string | null>(null);

  const resetFactoryForm = () => {
    setFactoryForm({
      date: new Date().toISOString().split('T')[0],
      factoryName: '',
      weight: '',
      caliberShare: '999.9',
      pricePerGram: '',
      totalPrice: '',
      notes: ''
    });
    setEditingFactorySaleId(null);
  };

  const resetFactoryTransactionForm = () => {
    setFactoryTransactionForm({
      date: new Date().toISOString().split('T')[0],
      factoryName: '',
      type: 'استلام كاش',
      amountCash: '',
      amountGoldFine: '',
      notes: ''
    });
    setEditingFactoryTxId(null);
  };

  const updateFactoryCalculations = (updatedFields: Partial<typeof factoryForm>) => {
    setFactoryForm(prev => {
      const merged = { ...prev, ...updatedFields };
      const weightNum = parseFloat(merged.weight) || 0;
      const priceNum = parseFloat(merged.pricePerGram) || 0;
      let calculatedTotal = merged.totalPrice;
      
      if (updatedFields.totalPrice === undefined) {
        if (updatedFields.weight !== undefined || updatedFields.pricePerGram !== undefined || merged.totalPrice === '') {
          const calculated = weightNum * priceNum;
          calculatedTotal = calculated > 0 ? String(Number(calculated.toFixed(2))) : '';
        }
      }
      return { ...merged, totalPrice: calculatedTotal };
    });
  };

  const resetSaleForm = () => {
    setSaleForm({
      date: new Date().toISOString().split('T')[0],
      merchantName: '',
      weight: '',
      carat: '21',
      pricePerGram: '',
      totalPrice: '',
      receivedCash: '',
      receivedGold: '',
      notes: ''
    });
    setEditingSaleId(null);
  };

  const updateSaleCalculations = (updatedFields: Partial<typeof saleForm>) => {
    setSaleForm(prev => {
      const merged = { ...prev, ...updatedFields };
      const weightNum = parseFloat(merged.weight) || 0;
      const priceNum = parseFloat(merged.pricePerGram) || 0;
      let calculatedTotal = merged.totalPrice;
      
      if (updatedFields.totalPrice === undefined) {
        if (updatedFields.weight !== undefined || updatedFields.pricePerGram !== undefined || merged.totalPrice === '') {
          const calculated = weightNum * priceNum;
          calculatedTotal = calculated > 0 ? String(Number(calculated.toFixed(2))) : '';
        }
      }
      return { ...merged, totalPrice: calculatedTotal };
    });
  };

  // Success helper
  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Recalculates remaining and total when fields change in purchaseForm
  const updatePurchaseCalculations = (updatedFields: Partial<typeof purchaseForm>) => {
    setPurchaseForm(prev => {
      const merged = { ...prev, ...updatedFields };
      
      const weightNum = parseFloat(merged.weight) || 0;
      const priceNum = parseFloat(merged.pricePerGram) || 0;
      const assayFeeNum = parseFloat(merged.assayFee) || 0;
      const paidNum = parseFloat(merged.paidAmount) || 0;
      const discountNum = parseFloat(merged.discount) || 0;

      // Auto-calculate total price ONLY if we are NOT manually setting the totalPrice.
      let calculatedTotal = merged.totalPrice;
      if (updatedFields.totalPrice === undefined) {
        if (updatedFields.weight !== undefined || updatedFields.pricePerGram !== undefined || merged.totalPrice === '') {
          const calculated = weightNum * priceNum;
          calculatedTotal = calculated > 0 ? String(Number(calculated.toFixed(2))) : '';
        }
      }

      const currentTotal = parseFloat(calculatedTotal) || 0;
      
      // Auto-calculate remaining balance ONLY if we are NOT manually setting the remaining.
      let calculatedRemaining = merged.remaining;
      if (updatedFields.remaining === undefined) {
        if (updatedFields.totalPrice !== undefined || updatedFields.assayFee !== undefined || updatedFields.paidAmount !== undefined || updatedFields.discount !== undefined || updatedFields.weight !== undefined || updatedFields.pricePerGram !== undefined) {
          const calculated = (currentTotal + assayFeeNum) - paidNum - discountNum;
          calculatedRemaining = String(Number(calculated.toFixed(2)));
        }
      }
      
      // Auto-set status suggestion based on remaining if status is not explicitly set
      let suggestedStatus = merged.status;
      const remainingVal = parseFloat(calculatedRemaining) || 0;
      if (updatedFields.status === undefined) {
        if (remainingVal <= 0 && currentTotal > 0) {
          suggestedStatus = 'مكتمل';
        } else if (paidNum > 0 && remainingVal > 0) {
          suggestedStatus = 'دفع جزئي';
        } else if (paidNum === 0 && currentTotal > 0) {
          suggestedStatus = 'متبقي غير مدفوع';
        }
      }

      return {
        ...merged,
        totalPrice: calculatedTotal,
        remaining: calculatedRemaining,
        status: suggestedStatus
      };
    });
  };

  const resetAssayInspectionForm = () => {
    setAssayInspectionForm({
      date: new Date().toISOString().split('T')[0],
      clientName: '',
      weight: '',
      carat: '21',
      pricePerGram: '',
      totalPrice: '',
      assayFee: '',
      ingotNumber: '',
      assayType: 'XRF'
    });
    setEditingId(null);
  };

  const updateAssayInspectionCalculations = (updatedFields: Partial<typeof assayInspectionForm>) => {
    setAssayInspectionForm(prev => {
      const merged = { ...prev, ...updatedFields };
      
      const weightNum = parseFloat(merged.weight) || 0;
      const priceNum = parseFloat(merged.pricePerGram) || 0;

      // Auto-calculate total price ONLY if we are NOT manually setting the totalPrice.
      let calculatedTotal = merged.totalPrice;
      if (updatedFields.totalPrice === undefined) {
        if (updatedFields.weight !== undefined || updatedFields.pricePerGram !== undefined || merged.totalPrice === '') {
          const calculated = weightNum * priceNum;
          calculatedTotal = calculated > 0 ? String(Number(calculated.toFixed(2))) : '';
        }
      }

      return {
        ...merged,
        totalPrice: calculatedTotal
      };
    });
  };

  // RESET forms
  const resetPurchaseForm = () => {
    setPurchaseForm({
      date: new Date().toISOString().split('T')[0],
      clientName: '',
      weight: '',
      carat: '21',
      pricePerGram: '',
      totalPrice: '',
      assayType: 'بلدي',
      assayFee: '',
      paidAmount: '',
      discount: '',
      remaining: '',
      status: 'مكتمل',
      supplierId: '',
      supplierName: ''
    });
    setEditingId(null);
  };

  const resetSupplierForm = () => {
    setSupplierForm({
      date: new Date().toISOString().split('T')[0],
      supplierName: '',
      value: '',
      weight: ''
    });
    setEditingId(null);
  };

  const resetMerchantForm = () => {
    setMerchantForm({
      date: new Date().toISOString().split('T')[0],
      merchantName: '',
      value: '',
      weight: ''
    });
    setEditingId(null);
  };

  // ADD or UPDATE Assay Inspections
  const handleAssayInspectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { date, clientName, weight, carat, pricePerGram, totalPrice, assayFee, ingotNumber, assayType } = assayInspectionForm;

    if (!clientName.trim() || !weight || !pricePerGram) {
      showNotification('يرجى ملء البيانات الأساسية: اسم العميل، والوزن، وسعر الجرام', 'error');
      return;
    }

    const calculatedTotalPrice = parseFloat(weight) * parseFloat(pricePerGram);

    const itemData: AssayInspectionItem = {
      id: editingId || `assay_${Date.now()}`,
      date,
      clientName: clientName.trim(),
      weight: parseFloat(weight) || 0,
      carat,
      pricePerGram: parseFloat(pricePerGram) || 0,
      totalPrice: isNaN(parseFloat(totalPrice)) ? (calculatedTotalPrice || 0) : parseFloat(totalPrice),
      assayFee: parseFloat(assayFee) || 0,
      ingotNumber: ingotNumber.trim(),
      assayType
    };

    if (editingId) {
      setAssayInspections(prev => prev.map(item => item.id === editingId ? itemData : item));
      showNotification('تم تحديث عملية الفحص بنجاح');
    } else {
      setAssayInspections(prev => [itemData, ...prev]);
      showNotification('تم تسجيل عملية الفحص الجديدة بنجاح');
    }
    resetAssayInspectionForm();
  };

  const loadEditAssayInspection = (item: AssayInspectionItem) => {
    setEditingId(item.id);
    setAssayInspectionForm({
      date: item.date,
      clientName: item.clientName,
      weight: String(item.weight),
      carat: item.carat,
      pricePerGram: String(item.pricePerGram),
      totalPrice: String(item.totalPrice),
      assayFee: String(item.assayFee),
      ingotNumber: item.ingotNumber,
      assayType: item.assayType
    });
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  const handleDeleteAssayInspection = (id: string) => {
    triggerConfirm(
      'تأكيد الحذف',
      'هل أنت متأكد من حذف عملية الفحص هذه نهائياً؟',
      () => {
        setAssayInspections(prev => prev.filter(item => item.id !== id));
        showNotification('تم حذف عملية الفحص بنجاح', 'info');
      },
      'danger',
      'نعم، احذف',
      'إلغاء'
    );
  };

  // ADD or UPDATE Purchases
  const handlePurchaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { 
      date, clientName, weight, carat, pricePerGram, 
      totalPrice, assayType, assayFee, paidAmount, discount, remaining, status,
      supplierId, supplierName
    } = purchaseForm;

    if (!clientName.trim() || !weight || !pricePerGram) {
      showNotification('يرجى ملء البيانات الأساسية: اسم العميل، والوزن، وسعر الجرام', 'error');
      return;
    }

    const itemData: PurchaseItem = {
      id: editingId || `purchase_${Date.now()}`,
      date,
      clientName: clientName.trim(),
      weight: parseFloat(weight) || 0,
      carat,
      pricePerGram: parseFloat(pricePerGram) || 0,
      totalPrice: isNaN(parseFloat(totalPrice)) ? ((parseFloat(weight) * parseFloat(pricePerGram)) || 0) : parseFloat(totalPrice),
      assayType,
      assayFee: parseFloat(assayFee) || 0,
      paidAmount: parseFloat(paidAmount) || 0,
      discount: parseFloat(discount) || 0,
      remaining: isNaN(parseFloat(remaining)) ? 0 : parseFloat(remaining),
      status,
      supplierId: supplierId || undefined,
      supplierName: supplierName || undefined
    };

    if (editingId) {
      setPurchases(prev => prev.map(item => item.id === editingId ? itemData : item));
      showNotification('تم تحديث عملية الشراء بنجاح');
    } else {
      setPurchases(prev => [itemData, ...prev]);
      showNotification('تم تسجيل عملية الشراء الجديدة بنجاح');
    }
    resetPurchaseForm();
  };

  // ADD or UPDATE Suppliers
  const handleSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { date, supplierName, value, weight } = supplierForm;

    if (!supplierName.trim() || !value || !weight) {
      showNotification('يرجى ملء البيانات الأساسية للمورد: الاسم والقيمة والوزن', 'error');
      return;
    }

    const itemData: SupplierItem = {
      id: editingId || `supplier_${Date.now()}`,
      date,
      supplierName: supplierName.trim(),
      value: parseFloat(value) || 0,
      weight: parseFloat(weight) || 0
    };

    if (editingId) {
      setSuppliers(prev => prev.map(item => item.id === editingId ? itemData : item));
      showNotification('تم تحديث بيانات المورد بنجاح');
    } else {
      setSuppliers(prev => [itemData, ...prev]);
      showNotification('تم تسجيل المورد الجديد بنجاح');
    }
    resetSupplierForm();
  };

  // ADD or UPDATE Merchants
  const handleMerchantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { date, merchantName, value, weight } = merchantForm;

    if (!merchantName.trim() || !value || !weight) {
      showNotification('يرجى ملء البيانات الأساسية للتاجر: الاسم والقيمة والوزن', 'error');
      return;
    }

    const itemData: MerchantItem = {
      id: editingId || `merchant_${Date.now()}`,
      date,
      merchantName: merchantName.trim(),
      value: parseFloat(value) || 0,
      weight: parseFloat(weight) || 0
    };

    if (editingId) {
      setMerchants(prev => prev.map(item => item.id === editingId ? itemData : item));
      showNotification('تم تحديث بيانات التاجر بنجاح');
    } else {
      setMerchants(prev => [itemData, ...prev]);
      showNotification('تم تسجيل التاجر الجديد بنجاح');
    }
    resetMerchantForm();
  };

  // ADD or UPDATE Sales
  const handleSaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { date, merchantName, weight, carat, pricePerGram, receivedCash, receivedGold, notes } = saleForm;

    if (!merchantName.trim() || !weight || !pricePerGram) {
      showNotification('يرجى ملء البيانات الأساسية للبيع: اسم التاجر، الوزن، وسعر الجرام', 'error');
      return;
    }

    const weightNum = parseFloat(weight) || 0;
    const priceNum = parseFloat(pricePerGram) || 0;
    const totalPriceNum = weightNum * priceNum;
    const paidCashNum = parseFloat(receivedCash) || 0;
    const paidGoldNum = parseFloat(receivedGold) || 0;
    const remainingCashNum = Math.max(0, totalPriceNum - paidCashNum);

    const saleData: SaleItem = {
      id: editingSaleId || `sale_${Date.now()}`,
      date,
      merchantName: merchantName.trim(),
      weight: weightNum,
      carat,
      pricePerGram: priceNum,
      totalPrice: totalPriceNum,
      receivedCash: paidCashNum,
      receivedGold: paidGoldNum,
      remainingCash: remainingCashNum,
      remainingGold: 0,
      notes
    };

    if (editingSaleId) {
      setSales(prev => prev.map(item => item.id === editingSaleId ? saleData : item));
      showNotification('تم تحديث وحفظ فاتورة البيع بنجاح');
    } else {
      setSales(prev => [saleData, ...prev]);
      showNotification('تم تسجيل وحفظ فاتورة البيع للتاجر بنجاح');
    }

    // Auto-create merchant if name doesn't exist
    const merchantExists = merchants.some(m => m.merchantName.trim().toLowerCase() === merchantName.trim().toLowerCase());
    if (!merchantExists && merchantName.trim()) {
      const newMerchant: MerchantItem = {
        id: `merchant_${Date.now()}`,
        date,
        merchantName: merchantName.trim(),
        value: 0,
        weight: 0
      };
      setMerchants(prev => [newMerchant, ...prev]);
    }

    resetSaleForm();
  };

  const handleDeleteSale = (id: string) => {
    triggerConfirm(
      'تأكيد حذف الفاتورة',
      'هل أنت متأكد من حذف فاتورة البيع هذه نهائياً من سجلات التاجر؟ لا يمكن التراجع عن ذلك.',
      () => {
        setSales(prev => prev.filter(item => item.id !== id));
        showNotification('تم حذف فاتورة البيع بنجاح', 'info');
      },
      'danger'
    );
  };

  const loadEditSale = (item: SaleItem) => {
    setEditingSaleId(item.id);
    setSaleForm({
      date: item.date,
      merchantName: item.merchantName,
      weight: String(item.weight),
      carat: item.carat,
      pricePerGram: String(item.pricePerGram),
      totalPrice: String(item.totalPrice),
      receivedCash: String(item.receivedCash),
      receivedGold: String(item.receivedGold),
      notes: item.notes || ''
    });
  };

  // Factory submit, delete and edit helpers
  const handleFactorySaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { date, factoryName, weight, caliberShare, pricePerGram, totalPrice, notes } = factoryForm;

    if (!factoryName.trim() || !weight || !pricePerGram) {
      showNotification('يرجى ملء البيانات الأساسية للبيع: اسم المصنع، الوزن، وسعر الجرام', 'error');
      return;
    }

    const weightNum = parseFloat(weight) || 0;
    const shareNum = parseFloat(caliberShare) || 999.9;
    const priceNum = parseFloat(pricePerGram) || 0;
    const totalPriceNum = parseFloat(totalPrice) || (weightNum * priceNum);
    const fineGoldWeightNum = (weightNum * shareNum) / 1000;

    const saleData: FactorySaleItem = {
      id: editingFactorySaleId || `factory_sale_${Date.now()}`,
      date,
      factoryName: factoryName.trim(),
      weight: weightNum,
      caliberShare: shareNum,
      pricePerGram: priceNum,
      totalPrice: totalPriceNum,
      fineGoldWeight: Number(fineGoldWeightNum.toFixed(4)),
      notes: notes || undefined
    };

    if (editingFactorySaleId) {
      setFactorySales(prev => prev.map(item => item.id === editingFactorySaleId ? saleData : item));
      showNotification('تم تحديث وحفظ فاتورة بيع المصنع بنجاح');
    } else {
      setFactorySales(prev => [saleData, ...prev]);
      showNotification('تم تسجيل وحفظ فاتورة بيع الذهب للمصنع بنجاح');
    }

    resetFactoryForm();
  };

  const handleFactoryTransactionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { date, factoryName, type, amountCash, amountGoldFine, notes } = factoryTransactionForm;

    if (!factoryName.trim()) {
      showNotification('يرجى كتابة أو اختيار اسم المصنع أولاً', 'error');
      return;
    }

    const mCash = parseFloat(amountCash) || 0;
    const mGold = parseFloat(amountGoldFine) || 0;

    const txData: FactoryTransactionItem = {
      id: editingFactoryTxId || `factory_tx_${Date.now()}`,
      date,
      factoryName: factoryName.trim(),
      type: type as any,
      amountCash: mCash,
      amountGoldFine: mGold,
      notes: notes || undefined
    };

    if (editingFactoryTxId) {
      setFactoryTransactions(prev => prev.map(item => item.id === editingFactoryTxId ? txData : item));
      showNotification('تم تحديث حركة الخزنة للمصنع بنجاح');
    } else {
      setFactoryTransactions(prev => [txData, ...prev]);
      showNotification('تم تسجيل حركة الإيداع/التسوية بالخزنة بنجاح');
    }

    resetFactoryTransactionForm();
  };

  const handleDeleteFactorySale = (id: string) => {
    triggerConfirm(
      'تأكيد حذف فاتورة المصنع',
      'هل أنت متأكد من حذف فاتورة البيع الصادرة للمصنع هذه نهائياً؟ ستتأثر حسابات الخزينة فوراً وبشكل لا يمكن التراجع عنه.',
      () => {
        setFactorySales(prev => prev.filter(item => item.id !== id));
        showNotification('تم حذف الفاتورة بنجاح', 'info');
      },
      'danger'
    );
  };

  const handleDeleteFactoryTx = (id: string) => {
    triggerConfirm(
      'تأكيد حذف حركة الخزنة للمصنع',
      'هل أنت متأكد من حذف هذه العملية المحاسبية من خزنة المصنع؟ لا يمكن التراجع عن ذلك.',
      () => {
        setFactoryTransactions(prev => prev.filter(item => item.id !== id));
        showNotification('تم حذف حركة الخزنة بنجاح', 'info');
      },
      'danger'
    );
  };

  const loadEditFactorySale = (item: FactorySaleItem) => {
    setEditingFactorySaleId(item.id);
    setFactoryForm({
      date: item.date,
      factoryName: item.factoryName,
      weight: String(item.weight),
      caliberShare: String(item.caliberShare),
      pricePerGram: String(item.pricePerGram),
      totalPrice: String(item.totalPrice),
      notes: item.notes || ''
    });
  };

  const loadEditFactoryTx = (item: FactoryTransactionItem) => {
    setEditingFactoryTxId(item.id);
    setFactoryTransactionForm({
      date: item.date,
      factoryName: item.factoryName,
      type: item.type,
      amountCash: String(item.amountCash),
      amountGoldFine: String(item.amountGoldFine),
      notes: item.notes || ''
    });
  };

  // DELETE triggers
  const handleDeletePurchase = (id: string) => {
    triggerConfirm(
      'تأكيد الحذف',
      'هل أنت متأكد من حذف هذه العملية المحاسبية نهائياً؟',
      () => {
        setPurchases(prev => prev.filter(item => item.id !== id));
        showNotification('تم حذف عملية الشراء بنجاح', 'info');
      },
      'danger',
      'نعم، احذف',
      'إلغاء'
    );
  };

  const handleDeleteSupplier = (id: string) => {
    triggerConfirm(
      'تأكيد حذف المورد',
      'هل أنت متأكد من حذف هذا المورد نهائياً من سجل الدفاتر؟',
      () => {
        setSuppliers(prev => prev.filter(item => item.id !== id));
        showNotification('تم حذف المورد بنجاح', 'info');
      },
      'danger',
      'نعم، احذف',
      'إلغاء'
    );
  };

  const handleDeleteMerchant = (id: string) => {
    triggerConfirm(
      'تأكيد حذف التاجر',
      'هل أنت متأكد من حذف هذا التاجر وتصفية حسابه نهائياً؟',
      () => {
        setMerchants(prev => prev.filter(item => item.id !== id));
        showNotification('تم حذف التاجر بنجاح', 'info');
      },
      'danger',
      'نعم، احذف',
      'إلغاء'
    );
  };

  // EDIT loaders
  const loadEditPurchase = (item: PurchaseItem) => {
    setEditingId(item.id);
    setPurchaseForm({
      date: item.date,
      clientName: item.clientName,
      weight: String(item.weight),
      carat: item.carat,
      pricePerGram: String(item.pricePerGram),
      totalPrice: String(item.totalPrice),
      assayType: item.assayType,
      assayFee: String(item.assayFee),
      paidAmount: String(item.paidAmount),
      discount: String(item.discount),
      remaining: String(item.remaining),
      status: item.status,
      supplierId: item.supplierId || '',
      supplierName: item.supplierName || ''
    });
    // Scroll smoothly to form
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  const loadEditSupplier = (item: SupplierItem) => {
    setEditingId(item.id);
    setSupplierForm({
      date: item.date,
      supplierName: item.supplierName,
      value: String(item.value),
      weight: String(item.weight)
    });
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  const loadEditMerchant = (item: MerchantItem) => {
    setEditingId(item.id);
    setMerchantForm({
      date: item.date,
      merchantName: item.merchantName,
      value: String(item.value),
      weight: String(item.weight)
    });
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  // EXCEL EXPORTS (مزامنة وتصدير إلى إكسل مع تصميم رائع متعدد الأوراق)
  const handleExportExcel = () => {
    try {
      const wb = XLSX.utils.book_new();

      // Formatted sheet for Assay Inspections
      const assaySheetData = assayInspections.map((item, idx) => ({
        'م': idx + 1,
        'التاريخ': item.date,
        'اسم العميل': item.clientName,
        'الوزن (جرام)': item.weight,
        'العيار': item.carat,
        'سعر الجرام': item.pricePerGram,
        'الاجمالي': item.totalPrice,
        'قيمة التحليل': item.assayFee,
        'رقم السبيكة': item.ingotNumber,
        'نوع التحليل': item.assayType
      }));
      const wsAssay = XLSX.utils.json_to_sheet(assaySheetData);
      wsAssay['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsAssay, 'عمليات الفحص');

      // Formatted sheet for Purchases
      const purchaseSheetData = purchases.map((item, idx) => ({
        'م': idx + 1,
        'التاريخ': item.date,
        'اسم العميل': item.clientName,
        'الوزن (جرام)': item.weight,
        'العيار': item.carat,
        'سعر الجرام': item.pricePerGram,
        'قيمة الإجمالي': item.totalPrice,
        'نوع التحليل': item.assayType,
        'تكلفة التحليل': item.assayFee,
        'المدفوع': item.paidAmount,
        'الخصم': item.discount,
        'المتبقي (الباقي)': item.remaining,
        'الحالة': item.status
      }));
      const wsPurchases = XLSX.utils.json_to_sheet(purchaseSheetData);
      wsPurchases['!dir'] = 'rtl'; // RTL support
      XLSX.utils.book_append_sheet(wb, wsPurchases, 'سجل العمليات');

      // Formatted sheet for Suppliers
      const supplierSheetData = suppliers.map((item, idx) => ({
        'م': idx + 1,
        'التاريخ': item.date,
        'اسم المورد': item.supplierName,
        'القيمة المالية': item.value,
        'الوزن (جرام)': item.weight
      }));
      const wsSuppliers = XLSX.utils.json_to_sheet(supplierSheetData);
      wsSuppliers['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsSuppliers, 'سجل الموردين');

      // Formatted sheet for Merchants
      const merchantSheetData = merchants.map((item, idx) => ({
        'م': idx + 1,
        'التاريخ': item.date,
        'اسم التاجر': item.merchantName,
        'القيمة المالية': item.value,
        'الوزن (جرام)': item.weight
      }));
      const wsMerchants = XLSX.utils.json_to_sheet(merchantSheetData);
      wsMerchants['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsMerchants, 'سجل التجار');

      // Formatted sheet for Sales
      const salesSheetData = sales.map((item, idx) => ({
        'م': idx + 1,
        'التاريخ': item.date,
        'اسم التاجر': item.merchantName,
        'الوزن المباع (جرام)': item.weight,
        'العيار': item.carat,
        'سعر الجرام': item.pricePerGram,
        'إجمالي المبيعات': item.totalPrice,
        'النقدية المستلمة': item.receivedCash,
        'وزن الذهب المستلم': item.receivedGold,
        'المتبقي بلدي المالي': item.remainingCash,
        'ملاحظات': item.notes || ''
      }));
      const wsSales = XLSX.utils.json_to_sheet(salesSheetData);
      wsSales['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsSales, 'سجل المبيعات');

      // Formatted sheet for Factory Sales (مبيعات المصانع)
      const factorySalesSheetData = factorySales.map((item, idx) => ({
        'م': idx + 1,
        'التاريخ': item.date,
        'اسم المصنع': item.factoryName,
        'الوزن (جرام)': item.weight,
        'العيار بالسهم': item.caliberShare,
        'الذهب الصافي (عيار 1000)': item.fineGoldWeight,
        'سعر الجرام': item.pricePerGram,
        'إجمالي المبيعات': item.totalPrice,
        'ملاحظات': item.notes || ''
      }));
      const wsFactorySales = XLSX.utils.json_to_sheet(factorySalesSheetData);
      wsFactorySales['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsFactorySales, 'مبيعات المصانع');

      // Formatted sheet for Factory Safe (حركات خزائن المصانع)
      const factoryTransactionsSheetData = factoryTransactions.map((item, idx) => ({
        'م': idx + 1,
        'التاريخ': item.date,
        'اسم المصنع': item.factoryName,
        'نوع حركة الخزنة': item.type,
        'النقدية المسددة ج.م': item.amountCash,
        'الذهب الصافي المسترد جرام': item.amountGoldFine,
        'ملاحظات': item.notes || ''
      }));
      const wsFactoryTransactions = XLSX.utils.json_to_sheet(factoryTransactionsSheetData);
      wsFactoryTransactions['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, wsFactoryTransactions, 'حركات خزائن المصانع');

      // File Name with current date
      const currentDateStr = new Date().toISOString().split('T')[0];
      XLSX.writeFile(wb, `دفتر_يومية_شراء_الذهب_والشامل_${currentDateStr}.xlsx`);
      showNotification('تم توليد وتصدير ملف الإكسل الشامل للمشتريات والموردين والتجار وسجل المبيعات وحسابات المصانع بنجاح!');
    } catch (err: any) {
      showNotification(`خطأ أثناء التصدير: ${err.message}`, 'error');
    }
  };

  const handleExportPartnerExcel = (partnerName: string, partnerType: 'client' | 'supplier' | 'merchant' | 'factory') => {
    try {
      const wb = XLSX.utils.book_new();
      let sheetName = '';
      let sheetData: any[] = [];

      if (partnerType === 'client') {
        sheetName = `العميل - ${partnerName.slice(0, 15)}`;
        const cPurchases = purchases.filter(p => p.clientName.trim() === partnerName.trim());
        sheetData = cPurchases.map((p, idx) => ({
          'م': idx + 1,
          'التاريخ': p.date,
          'الوزن (جرام)': p.weight,
          'العيار': p.carat,
          'سعر الجرام': p.pricePerGram,
          'الإجمالي ج.م': p.totalPrice,
          'المدفوع ج.م': p.paidAmount,
          'المتبقي ج.م': p.remaining,
          'الحالة': p.status
        }));
      } else if (partnerType === 'supplier') {
        sheetName = `المورد - ${partnerName.slice(0, 15)}`;
        const sDeposits = suppliers.filter(s => s.supplierName.trim() === partnerName.trim());
        const sPurchases = purchases.filter(p => p.supplierName?.trim() === partnerName.trim());
        
        const combined: any[] = [];
        sDeposits.forEach(d => {
          combined.push({
            'التاريخ': d.date,
            'نوع العملية': 'إيداع نقدي / توريد ذهب خام من المورد',
            'المبلغ ج.م': d.value,
            'الوزن جرام': d.weight,
            'التفاصيل': 'إيداع رصيد بالدفتر'
          });
        });
        sPurchases.forEach(p => {
          combined.push({
            'التاريخ': p.date,
            'نوع العملية': `تمويل شراء لعميل: ${p.clientName}`,
            'المبلغ ج.م': -(p.paidAmount + p.assayFee),
            'الوزن جرام': p.weight,
            'التفاصيل': `شراء عيار ${p.carat} بسعر ${p.pricePerGram}`
          });
        });
        combined.sort((a, b) => String(a['التاريخ']).localeCompare(String(b['التاريخ'])));
        sheetData = combined.map((item, idx) => ({ 'م': idx + 1, ...item }));
      } else if (partnerType === 'merchant') {
        sheetName = `التاجر - ${partnerName.slice(0, 15)}`;
        const mGeneral = merchants.filter(m => m.merchantName.trim().toLowerCase() === partnerName.trim().toLowerCase());
        const mSales = sales.filter(s => s.merchantName.trim().toLowerCase() === partnerName.trim().toLowerCase());
        
        const combined: any[] = [];
        mGeneral.forEach(g => {
          combined.push({
            'التاريخ': g.date,
            'نوع العملية': 'إيداع دفعات بالخزينة كاش',
            'المبلغ ج.م': g.value,
            'الوزن جرام': g.weight,
            'التفاصيل': 'رصيد إضافي مسدد'
          });
        });
        mSales.forEach(s => {
          combined.push({
            'التاريخ': s.date,
            'نوع العملية': 'شراء ذهب منا (فاتورة بيع)',
            'المبلغ ج.م': -s.totalPrice,
            'الوزن جرام': s.weight,
            'التفاصيل': `سعر ${s.pricePerGram}، عيار ${s.carat}، سدد ${s.receivedCash} ج.م`
          });
          if (s.receivedCash > 0) {
            combined.push({
              'التاريخ': s.date,
              'نوع العملية': 'دفعة سداد نقدي للمبيعات',
              'المبلغ ج.م': s.receivedCash,
              'الوزن جرام': 0,
              'التفاصيل': 'مسدد نقداً للفاتورة'
            });
          }
          if (s.receivedGold > 0) {
            combined.push({
              'التاريخ': s.date,
              'نوع العملية': 'تسوية سداد بذهب كسر ومسبوكات',
              'المبلغ ج.م': 0,
              'الوزن جرام': s.receivedGold,
              'التفاصيل': 'مسدد بذهب لكسر الفاتورة'
            });
          }
        });
        combined.sort((a, b) => String(a['التاريخ']).localeCompare(String(b['التاريخ'])));
        sheetData = combined.map((item, idx) => ({ 'م': idx + 1, ...item }));
      } else if (partnerType === 'factory') {
        sheetName = `المصنع - ${partnerName.slice(0, 15)}`;
        const fSales = factorySales.filter(fs => fs.factoryName.trim().toLowerCase() === partnerName.trim().toLowerCase());
        const fTransactions = factoryTransactions.filter(ft => ft.factoryName.trim().toLowerCase() === partnerName.trim().toLowerCase());
        
        const combined: any[] = [];
        fSales.forEach(fs => {
          combined.push({
            'التاريخ': fs.date,
            'نوع الحركة': 'فاتورة بيع للمصنع (تصدير ذهب غفل)',
            'المبلغ ج.م': -fs.totalPrice,
            'الذهب الصافي (عيار 1000) جرام': fs.fineGoldWeight,
            'ملاحظات': `وزن ${fs.weight} غ، عيار سهم ${fs.caliberShare} بسعر ${fs.pricePerGram}`
          });
        });
        fTransactions.forEach(ft => {
          combined.push({
            'التاريخ': ft.date,
            'نوع الحركة': ft.type,
            'المبلغ ج.م': ft.amountCash,
            'الذهب الصافي (عيار 1000) جرام': ft.amountGoldFine,
            'ملاحظات': ft.notes || ''
          });
        });
        combined.sort((a, b) => String(a['التاريخ']).localeCompare(String(b['التاريخ'])));
        sheetData = combined.map((item, idx) => ({ 'م': idx + 1, ...item }));
      }

      if (sheetData.length === 0) {
        showNotification(`لا توجد سجلات محاسبية مسجلة لـ: ${partnerName}`, 'info');
        return;
      }

      const ws = XLSX.utils.json_to_sheet(sheetData);
      ws['!dir'] = 'rtl';
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      XLSX.writeFile(wb, `كشف_حساب_تفصيلي_${partnerName}.xlsx`);
      showNotification(`تم استخراج وتحميل كشف حساب إكسل مستقل بنجاح لـ: ${partnerName}`);
    } catch (err: any) {
      showNotification(`فشل التصدير: ${err.message}`, 'error');
    }
  };

  // EXCEL IMPORT & SYNC (مزامنة وقراءة البيانات من ملف إكسل بالكامل وإضافتها وتحديثها)
  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const binaryData = evt.target?.result;
        const workbook = XLSX.read(binaryData, { type: 'binary' });

        let loadedPurchasesCount = 0;
        let loadedSuppliersCount = 0;
        let loadedMerchantsCount = 0;

        let parsedAssayInspections: AssayInspectionItem[] = [];
        let parsedPurchases: PurchaseItem[] = [];

        // 0. Parse Assay Inspections
        const wsAssay = workbook.Sheets['عمليات الفحص'] || workbook.Sheets['سجل عمليات الفحص'] || workbook.Sheets['الفحص والتحليل'];
        if (wsAssay) {
          const rows = XLSX.utils.sheet_to_json(wsAssay) as any[];
          if (rows.length > 0) {
            parsedAssayInspections = rows.map((row, idx) => ({
              id: row['المعرّف'] || row['id'] || `imported_ai_${Date.now()}_${idx}`,
              date: row['التاريخ'] || new Date().toISOString().split('T')[0],
              clientName: row['اسم العميل'] || row['الاسم'] || 'عميل فحص مستورد',
              weight: parseFloat(row['الوزن (جرام)'] || row['الوزن'] || 0),
              carat: String(row['العيار'] || '21'),
              pricePerGram: parseFloat(row['سعر الجرام'] || 0),
              totalPrice: parseFloat(row['قيمة الإجمالي'] || row['الاجمالي'] || row['الإجمالي'] || row['قيمة الاجمالي'] || 0),
              assayFee: parseFloat(row['قيمة التحليل'] || row['تكلفة التحليل'] || 0),
              ingotNumber: String(row['رقم السبيكة'] || ''),
              assayType: row['نوع التحليل'] === 'XRF' ? 'XRF' : 'بلدي'
            }));
          }
        }

        // 1. Parse Purchases
        const wsPurchases = workbook.Sheets['سجل العمليات'] || workbook.Sheets['مشتريات الذهب اليومية'] || workbook.Sheets['Sheet1'] || workbook.Sheets['المشتريات اليومية'] || workbook.Sheets['المشتريات'];
        if (wsPurchases) {
          const rows = XLSX.utils.sheet_to_json(wsPurchases) as any[];
          if (rows.length > 0) {
            parsedPurchases = rows.map((row, idx) => ({
              id: row['المعرّف'] || row['id'] || `imported_p_${Date.now()}_${idx}`,
              date: row['التاريخ'] || new Date().toISOString().split('T')[0],
              clientName: row['اسم العميل'] || row['الاسم'] || 'عميل مستورد',
              weight: parseFloat(row['الوزن (جرام)'] || row['الوزن'] || 0),
              carat: String(row['العيار'] || '21'),
              pricePerGram: parseFloat(row['سعر الجرام'] || 0),
              totalPrice: parseFloat(row['قيمة الإجمالي'] || row['قيمة الاجمالي'] || row['الإجمالي'] || 0),
              assayType: row['نوع التحليل'] === 'XRF' ? 'XRF' : 'بلدي',
              assayFee: parseFloat(row['تكلفة التحليل'] || row['قيمة التحليل'] || 0),
              paidAmount: parseFloat(row['المدفوع'] || 0),
              discount: parseFloat(row['الخصم'] || 0),
              remaining: parseFloat(row['المتبقي (الباقي)'] || row['الباقي'] || 0),
              status: row['الحالة'] || 'مكتمل'
            }));
          }
        }

        const finalizeImport = (merge: boolean) => {
          if (parsedAssayInspections.length > 0) {
            if (merge) {
              setAssayInspections(prev => {
                const filteredPrev = prev.filter(ai => !parsedAssayInspections.some(upd => upd.id === ai.id));
                return [...parsedAssayInspections, ...filteredPrev];
              });
            } else {
              setAssayInspections(parsedAssayInspections);
            }
          }

          if (parsedPurchases.length > 0) {
            if (merge) {
              setPurchases(prev => {
                const filteredPrev = prev.filter(p => !parsedPurchases.some(upd => upd.id === p.id));
                return [...parsedPurchases, ...filteredPrev];
              });
            } else {
              setPurchases(parsedPurchases);
            }
            loadedPurchasesCount = parsedPurchases.length;
          }

          // 2. Parse Suppliers
          const wsSuppliers = workbook.Sheets['سجل الموردين'] || workbook.Sheets['سجل قائمة الموردين'] || workbook.Sheets['سجل المواردين'] || workbook.Sheets['الموردين'];
          if (wsSuppliers) {
            const rows = XLSX.utils.sheet_to_json(wsSuppliers) as any[];
            if (rows.length > 0) {
              const parsed: SupplierItem[] = rows.map((row, idx) => ({
                id: row['المعرّف'] || row['id'] || `imported_s_${Date.now()}_${idx}`,
                date: row['التاريخ'] || new Date().toISOString().split('T')[0],
                supplierName: row['اسم المورد'] || 'مورد مستورد',
                value: parseFloat(row['القيمة المالية'] || row['القيمة'] || 0),
                weight: parseFloat(row['الوزن (جرام)'] || row['الوزن'] || 0)
              }));
              if (merge) {
                setSuppliers(prev => {
                  const filteredPrev = prev.filter(s => !parsed.some(upd => upd.id === s.id));
                  return [...parsed, ...filteredPrev];
                });
              } else {
                setSuppliers(parsed);
              }
              loadedSuppliersCount = parsed.length;
            }
          }

          // 3. Parse Merchants
          const wsMerchants = workbook.Sheets['سجل التجار'] || workbook.Sheets['سجل قائمة التجار'] || workbook.Sheets['التجار'];
          if (wsMerchants) {
            const rows = XLSX.utils.sheet_to_json(wsMerchants) as any[];
            if (rows.length > 0) {
              const parsed: MerchantItem[] = rows.map((row, idx) => ({
                id: row['المعرّف'] || row['id'] || `imported_m_${Date.now()}_${idx}`,
                date: row['التاريخ'] || new Date().toISOString().split('T')[0],
                merchantName: row['اسم التاجر'] || 'تاجر مستورد',
                value: parseFloat(row['القيمة المالية'] || row['القيمة'] || 0),
                weight: parseFloat(row['الوزن (جرام)'] || row['الوزن'] || 0)
              }));
              if (merge) {
                setMerchants(prev => {
                  const filteredPrev = prev.filter(m => !parsed.some(upd => upd.id === m.id));
                  return [...parsed, ...filteredPrev];
                });
              } else {
                setMerchants(parsed);
              }
              loadedMerchantsCount = parsed.length;
            }
          }

          // 4. Parse Factory Sales
          const wsFactorySales = workbook.Sheets['مبيعات المصانع'] || workbook.Sheets['سجل مبيعات المصانع'];
          if (wsFactorySales) {
            const rows = XLSX.utils.sheet_to_json(wsFactorySales) as any[];
            if (rows.length > 0) {
              const parsed: FactorySaleItem[] = rows.map((row, idx) => ({
                id: row['المعرّف'] || row['id'] || `imported_fs_${Date.now()}_${idx}`,
                date: row['التاريخ'] || new Date().toISOString().split('T')[0],
                factoryName: row['اسم المصنع'] || 'مصنع مستورد',
                weight: parseFloat(row['الوزن (جرام)'] || row['الوزن'] || 0),
                caliberShare: parseFloat(row['العيار بالسهم'] || row['العيار'] || 999.9),
                fineGoldWeight: parseFloat(row['الذهب الصافي (عيار 1000)'] || row['الذهب الصافي'] || 0),
                pricePerGram: parseFloat(row['سعر الجرام'] || 0),
                totalPrice: parseFloat(row['إجمالي المبيعات'] || row['الإجمالي'] || 0),
                notes: row['ملاحظات'] || undefined
              }));
              if (merge) {
                setFactorySales(prev => {
                  const filteredPrev = prev.filter(fs => !parsed.some(upd => upd.id === fs.id));
                  return [...parsed, ...filteredPrev];
                });
              } else {
                setFactorySales(parsed);
              }
            }
          }

          // 5. Parse Factory Safe Transactions
          const wsFactoryTransactions = workbook.Sheets['حركات خزائن المصانع'] || workbook.Sheets['حركات الخزينة للمصانع'];
          if (wsFactoryTransactions) {
            const rows = XLSX.utils.sheet_to_json(wsFactoryTransactions) as any[];
            if (rows.length > 0) {
              const parsed: FactoryTransactionItem[] = rows.map((row, idx) => ({
                id: row['المعرّف'] || row['id'] || `imported_ft_${Date.now()}_${idx}`,
                date: row['التاريخ'] || new Date().toISOString().split('T')[0],
                factoryName: row['اسم المصنع'] || 'مصنع مستورد',
                type: row['نوع حركة الخزنة'] || row['نوع الحركة'] || 'استلام كاش',
                amountCash: parseFloat(row['النقدية المسددة ج.م'] || row['النقدية المسددة'] || 0),
                amountGoldFine: parseFloat(row['الذهب الصافي المسترد جرام'] || row['الذهب الصافي المسترد'] || 0),
                notes: row['ملاحظات'] || undefined
              }));
              if (merge) {
                setFactoryTransactions(prev => {
                  const filteredPrev = prev.filter(ft => !parsed.some(upd => upd.id === ft.id));
                  return [...parsed, ...filteredPrev];
                });
              } else {
                setFactoryTransactions(parsed);
              }
            }
          }

          showNotification(`تم المزامنة بنجاح من إكسل! تم تحديث المشتريات وعمليات الفحص والموردين والتجار وحسابات مبيعات وخزائن المصانع.`, 'success');
          if (fileInputRef.current) fileInputRef.current.value = '';
        };

        if (parsedPurchases.length > 0 || parsedAssayInspections.length > 0) {
          triggerConfirm(
            'خيارات استيراد ملف Excel',
            `تم العثور على سجل مبيعات ومشتريات بملف الإكسل.\n\nهل تود دمجها مع بياناتك الحالية؟\n\n- (دمج السجلات): سيقوم بالدمج مع الحفاظ على العمليات المحفوظة.\n- (استبدال كلي): سيقوم بتصفير الدفتر الحالي واستبداله تماماً بملف الإكسل الجديد.`,
            () => finalizeImport(true),
            'info',
            'دمج السجلات',
            'استبدال كلي',
            () => finalizeImport(false)
          );
        } else {
          finalizeImport(true);
        }

      } catch (err: any) {
        showNotification(`فشل قراءة الملف، يرجى التأكد من توافق اسم الأوراق البرمجية: ${err.message}`, 'error');
      }
    };
    reader.readAsBinaryString(file);
  };

  // CLEAR ALL DATA option with safety warning
  const clearAllData = () => {
    triggerConfirm(
      'تنبيه هام جداً وشامل!',
      'هل أنت متأكد من مسح جميع سجلات المشتريات والموردين والتجار ومبيعات وخزائن المصانع من الذاكرة المحلية وتصفير كافة الجداول نهائياً وبدء دفتر جديد؟ (لا يمكن التراجع عن هذا الإجراء)',
      () => {
        setAssayInspections([]);
        setPurchases([]);
        setSuppliers([]);
        setMerchants([]);
        setSales([]);
        setFactorySales([]);
        setFactoryTransactions([]);
        localStorage.setItem('gold_assay_inspections', '[]');
        localStorage.setItem('gold_purchases', '[]');
        localStorage.setItem('gold_suppliers', '[]');
        localStorage.setItem('gold_merchants', '[]');
        localStorage.setItem('gold_sales', '[]');
        localStorage.setItem('gold_factory_sales', '[]');
        localStorage.setItem('gold_factory_transactions', '[]');
        localStorage.removeItem('google_sheets_spreadsheet_id');
        setSpreadsheetId('');
        showNotification('تم مسح وتصفير كافة السجلات وتهيئة الجداول بنجاح فائق!', 'info');
      },
      'danger',
      'نعم، امسح كل شيء',
      'تراجع وإلغاء'
    );
  };

  // SEED RICH DIVERSED MOCK DATA FOR ALL SECTIONS
  const loadDefaultMockData = () => {
    triggerConfirm(
      'تأكيد توليد البيانات النموذجية',
      'هل ترغب في إنشاء عينة بيانات محاسبية ذكية ووهمية متكاملة لجميع الأقسام (المشتريات، الموردين، التجار) لتجربة النظام بالكامل؟',
      () => {
        const richMockPurchases: PurchaseItem[] = [
          {
            id: 'p-mock-1',
            date: new Date().toISOString().split('T')[0],
            clientName: 'أحمد محمود العسيلي',
            weight: 25.45,
            carat: '21',
            pricePerGram: 3150,
            totalPrice: 80167.5,
            assayType: 'XRF',
            assayFee: 150,
            paidAmount: 80000,
            discount: 317.5,
            remaining: 0,
            status: 'مكتمل'
          },
          {
            id: 'p-mock-2',
            date: new Date(Date.now() - 86400000).toISOString().split('T')[0], // yesterday
            clientName: 'شركة النور لصياغة المشغولات',
            weight: 110.20,
            carat: '18',
            pricePerGram: 2700,
            totalPrice: 297540,
            assayType: 'بلدي',
            assayFee: 200,
            paidAmount: 290000,
            discount: 0,
            remaining: 7740,
            status: 'دفع جزئي'
          },
          {
            id: 'p-mock-3',
            date: new Date(Date.now() - 172800000).toISOString().split('T')[0], 
            clientName: 'الحاج سليم عبد القادر',
            weight: 50.00,
            carat: '21',
            pricePerGram: 3150,
            totalPrice: 157500,
            assayType: 'XRF',
            assayFee: 150,
            paidAmount: 157650,
            discount: 0,
            remaining: 0,
            status: 'مكتمل'
          },
          {
            id: 'p-mock-4',
            date: new Date(Date.now() - 259200000).toISOString().split('T')[0],
            clientName: 'معتز بالله عبد السلام',
            weight: 33.40,
            carat: '18',
            pricePerGram: 2700,
            totalPrice: 90180,
            assayType: 'بلدي',
            assayFee: 120,
            paidAmount: 0,
            discount: 0,
            remaining: 90300,
            status: 'غير مدفوع'
          },
          {
            id: 'p-mock-5',
            date: new Date(Date.now() - 345600000).toISOString().split('T')[0],
            clientName: 'الأستاذ كامل الشافعي للصياغة',
            weight: 15.00,
            carat: '24',
            pricePerGram: 3600,
            totalPrice: 54000,
            assayType: 'XRF',
            assayFee: 100,
            paidAmount: 54100,
            discount: 0,
            remaining: 0,
            status: 'مكتمل'
          }
        ];

        const richMockSuppliers: SupplierItem[] = [
          {
            id: 's-mock-1',
            date: new Date().toISOString().split('T')[0],
            supplierName: 'مسبك القاهرة للذهب الغفل والكسر',
            value: 500000,
            weight: 158.5
          },
          {
            id: 's-mock-2',
            date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
            supplierName: 'مورد الذهب الخام الفردوس',
            value: 350000,
            weight: 111.1
          },
          {
            id: 's-mock-3',
            date: new Date(Date.now() - 345600000).toISOString().split('T')[0],
            supplierName: 'مجمعات الذهب السويسرية المستوردة',
            value: 1200000,
            weight: 380.0
          }
        ];

        const richMockMerchants: MerchantItem[] = [
          {
            id: 'm-mock-1',
            date: new Date().toISOString().split('T')[0],
            merchantName: 'شركة القدس لتجارة السبائك المصنعة',
            value: 620000,
            weight: 196.8
          },
          {
            id: 'm-mock-2',
            date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
            merchantName: 'صاغة ومجوهرات الصفا والمروة',
            value: 280000,
            weight: 88.9
          },
          {
            id: 'm-mock-3',
            date: new Date(Date.now() - 259200000).toISOString().split('T')[0],
            merchantName: 'مجموعة جولد ستار للتوريد الفوري',
            value: 950000,
            weight: 301.2
          }
        ];

        setAssayInspections([
          {
            id: 'ai-mock-1',
            date: new Date().toISOString().split('T')[0],
            clientName: 'خالد عبد الرحمن السيوطي',
            weight: 45.80,
            carat: '21',
            pricePerGram: 3150,
            totalPrice: 144270,
            assayFee: 200,
            ingotNumber: 'ING-99482',
            assayType: 'XRF'
          },
          {
            id: 'ai-mock-2',
            date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
            clientName: 'معمل الصاغة الحديث',
            weight: 12.50,
            carat: '24',
            pricePerGram: 3600,
            totalPrice: 45000,
            assayFee: 150,
            ingotNumber: 'ING-44810',
            assayType: 'بلدي'
          }
        ]);
        setPurchases(richMockPurchases);
        setSuppliers(richMockSuppliers);
        setMerchants(richMockMerchants);
        setFactorySales([
          {
            id: 'fs-mock-1',
            date: new Date().toISOString().split('T')[0],
            factoryName: 'مصنع الأمل سويس جولد',
            weight: 125.50,
            caliberShare: 999.9,
            pricePerGram: 3650,
            totalPrice: 458075,
            fineGoldWeight: 125.4875,
            notes: 'بيعه صب أولى - ذهب مصفى'
          },
          {
            id: 'fs-mock-2',
            date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
            factoryName: 'مصنع الهدى والمصوغات',
            weight: 90.00,
            caliberShare: 875.0,
            pricePerGram: 3150,
            totalPrice: 283500,
            fineGoldWeight: 78.75,
            notes: 'ذهب كسر مباع كخرام عيار 21'
          }
        ]);
        setFactoryTransactions([
          {
            id: 'ft-mock-1',
            date: new Date().toISOString().split('T')[0],
            factoryName: 'مصنع الأمل سويس جولد',
            type: 'استلام كاش',
            amountCash: 300000,
            amountGoldFine: 0,
            notes: 'دفعة سداد نقدية بالصندوق'
          },
          {
            id: 'ft-mock-2',
            date: new Date().toISOString().split('T')[0],
            factoryName: 'مصنع الأمل سويس جولد',
            type: 'استلام ذهب صافي',
            amountCash: 0,
            amountGoldFine: 45.50,
            notes: 'استرداد ذهب مصفى عيار 24'
          }
        ]);
        showNotification('تم إنشاء وتوليد حزمة بيانات وهمية ونموذجية لكافة الأقسام والمصانع المذكورة بنجاح!', 'success');
      },
      'success',
      'توليد البيانات الافتراضية',
      'إلغاء'
    );
  };

  // FILTERING LOGIC
  const checkDateRange = (itemDate: string) => {
    if (startDate && itemDate < startDate) return false;
    if (endDate && itemDate > endDate) return false;
    return true;
  };

  const filteredAssayInspections = assayInspections.filter(ai => {
    const matchesSearch = ai.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          ai.carat.includes(searchQuery) ||
                          ai.ingotNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCarat = caratFilter === 'الكل' || ai.carat === caratFilter;
    const matchesAssay = assayFilter === 'الكل' || ai.assayType === assayFilter;
    const matchesDates = checkDateRange(ai.date);

    return matchesSearch && matchesCarat && matchesAssay && matchesDates;
  });

  const filteredPurchases = purchases.filter(p => {
    const matchesSearch = p.clientName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.carat.includes(searchQuery) ||
                          p.status.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCarat = caratFilter === 'الكل' || p.carat === caratFilter;
    const matchesStatus = statusFilter === 'الكل' || p.status === statusFilter;
    const matchesAssay = assayFilter === 'الكل' || p.assayType === assayFilter;
    const matchesDates = checkDateRange(p.date);

    return matchesSearch && matchesCarat && matchesStatus && matchesAssay && matchesDates;
  });

  const filteredSuppliers = suppliers.filter(s => {
    const matchesSearch = s.supplierName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDates = checkDateRange(s.date);
    return matchesSearch && matchesDates;
  });

  const filteredMerchants = merchants.filter(m => {
    const matchesSearch = m.merchantName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDates = checkDateRange(m.date);
    return matchesSearch && matchesDates;
  });

  const filteredFactorySales = factorySales.filter(fs => {
    const matchesSearch = fs.factoryName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (fs.notes && fs.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesDates = checkDateRange(fs.date);
    return matchesSearch && matchesDates;
  });

  const filteredFactoryTransactions = factoryTransactions.filter(ft => {
    const matchesSearch = ft.factoryName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (ft.notes && ft.notes.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          ft.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDates = checkDateRange(ft.date);
    return matchesSearch && matchesDates;
  });

  // SUM CALCULATIONS
  const totalPurchasesWeight = filteredPurchases.reduce((acc, p) => acc + p.weight, 0);
  const totalPurchasesPrice = filteredPurchases.reduce((acc, p) => acc + p.totalPrice, 0);
  const totalPurchasesPaid = filteredPurchases.reduce((acc, p) => acc + p.paidAmount, 0);
  const totalPurchasesDiscount = filteredPurchases.reduce((acc, p) => acc + p.discount, 0);
  const totalPurchasesRemaining = filteredPurchases.reduce((acc, p) => acc + p.remaining, 0);
  const totalPurchasesAssay = filteredPurchases.reduce((acc, p) => acc + p.assayFee, 0);

  const totalSuppliersWeight = filteredSuppliers.reduce((acc, s) => acc + s.weight, 0);
  const totalSuppliersValue = filteredSuppliers.reduce((acc, s) => acc + s.value, 0);

  const totalMerchantsWeight = filteredMerchants.reduce((acc, m) => acc + m.weight, 0);
  const totalMerchantsValue = filteredMerchants.reduce((acc, m) => acc + m.value, 0);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen text-slate-100 bg-slate-950 flex items-center justify-center p-4 antialiased selection:bg-amber-500 selection:text-slate-950" dir="rtl">
        {/* Background Gradients */}
        <div className="absolute inset-0 bg-radial-gradient from-amber-500/10 via-transparent to-transparent opacity-60"></div>
        <div className="absolute top-0 left-0 right-0 h-[100px] bg-gradient-to-b from-slate-900 to-transparent"></div>

        <div className="w-full max-w-md bg-slate-900 border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 overflow-hidden">
          {/* Subtle gold decoration ornament */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-l from-amber-300 via-amber-550 to-amber-600"></div>
          
          <div className="flex flex-col items-center text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/10 border border-amber-300/20">
              <Lock className="w-7 h-7 text-slate-950 animate-pulse" />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">نظام بريق المحاسبي للذهب</h1>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold">بوابة الإشراف والحماية الآمنة</span>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                هذا النظام محمي ومخصص فقط للعمليات المعتمدة ومحمي بالرمز السري، يرجى إدخال الرمز للمتابعة.
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="w-full space-y-4">
              <div className="space-y-1.5">
                <label className="block text-right text-[11px] font-bold text-slate-300 mr-1">رمز الدخول الآمن (Passcode)</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-center text-white font-mono tracking-widest placeholder-slate-700 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all text-sm"
                  autoFocus
                />
              </div>

              {authError && (
                <div className="bg-red-950/30 border border-red-900/50 text-red-400 px-3 py-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-98"
              >
                <span>دخول لوحة التحكم</span>
              </button>
            </form>

            <div className="border-t border-slate-800/80 pt-4 w-full text-[10px] text-slate-500 font-medium whitespace-nowrap">
              نظام بريق للمحاسبة الفنية لإدارة حسابات الذهب والأطقم © {new Date().getFullYear()}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-800 bg-[#f8fafc] p-4 sm:p-8 pb-20 select-none antialiased" dir="rtl">
      
      {/* HEADER SECTION WITH SLEEK MODERN FINTECH STYLING */}
      <header className="max-w-7xl mx-auto mb-8 bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-md relative overflow-hidden border-b-2 border-amber-500">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500 opacity-5 rounded-full blur-2xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-12 bg-gradient-to-r from-amber-600 to-transparent opacity-10"></div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 z-10 relative">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-3 bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 rounded-xl shadow-md border border-amber-300/30 flex items-center justify-center">
                <Coins className="w-8 h-8 text-slate-950" />
              </span>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white flex items-center gap-2">
                  <span>دفتر الذهب واليومية الذكي</span>
                  <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full">إصدار بريق المحاسبي</span>
                </h1>
                <p className="text-xs text-slate-300">
                  إدارة المشتريات اليومية الشاملة، سجل الموردين، قائمة صاغة التجار، والمزامنة المؤرشفة مع إكسل دفعة واحدة
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 transition-colors text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-white" />
              <span>تصدير لإكسل الشامل (.xlsx)</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 transition-colors text-white text-xs font-semibold rounded-xl shadow-sm cursor-pointer"
            >
              <Upload className="w-4 h-4 text-white" />
              <span>مزامنة واستيراد من إكسل</span>
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImportExcel} 
              accept=".xlsx, .xls" 
              className="hidden" 
            />
          </div>
        </div>
      </header>

      {/* COMPACT BENTO QUICK COUNTERS / METRICS PANEL */}
      <section className="max-w-7xl mx-auto mb-8 grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Metric 1: Total Gold Purchases */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-slate-500">إجمالي المشتريات التراكمية</span>
            <span className="p-1 px-1.5 bg-amber-50 text-amber-800 rounded-lg text-[9px] font-black">غيار اليوم</span>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              {totalPurchasesWeight.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} جرام
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex justify-between">
              <span>القيمة التقديرية الحالية:</span>
              <span className="font-extrabold text-slate-700">
                {totalPurchasesPrice.toLocaleString()} ج.م
              </span>
            </div>
          </div>
        </div>

        {/* Metric 2: Financial Claims */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-slate-500">المدفوعات والمتبقيات</span>
            <span className="p-1 px-1.5 bg-emerald-50 text-emerald-800 rounded-lg text-[9px] font-black">حساب نقدي</span>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-black text-emerald-600 tracking-tight">
              {totalPurchasesPaid.toLocaleString()} ج.م
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex justify-between">
              <span>المتبقي المطلوب:</span>
              <span className="font-black text-rose-600">
                {totalPurchasesRemaining.toLocaleString()} ج.م
              </span>
            </div>
          </div>
        </div>

        {/* Metric 3: Suppliers Summary */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-slate-500">مجموع استلامات الموردين</span>
            <span className="p-1 px-1.5 bg-blue-50 text-blue-800 rounded-lg text-[9px] font-black">الذهب الغفل</span>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-black text-blue-700 tracking-tight">
              {totalSuppliersValue.toLocaleString()} ج.م
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex justify-between">
              <span>الوزن الخام في عهدتنا:</span>
              <span className="font-extrabold text-slate-750">{totalSuppliersWeight} جرام</span>
            </div>
          </div>
        </div>

        {/* Metric 4: Merchants Summary */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold text-slate-500">سجل وحسابات تجار الصاغة</span>
            <span className="p-1 px-1.5 bg-purple-50 text-purple-800 rounded-lg text-[9px] font-black">المشغولات اليومية</span>
          </div>
          <div>
            <div className="text-lg sm:text-xl font-black text-purple-600 tracking-tight">
              {totalMerchantsValue.toLocaleString()} ج.م
            </div>
            <div className="text-[10px] text-slate-400 mt-1 flex justify-between">
              <span>الوزن العام المبرم:</span>
              <span className="font-extrabold text-slate-750">{totalMerchantsWeight} جرام</span>
            </div>
          </div>
        </div>

      </section>

      {/* NOTIFICATION TOAST STATUS BAR */}
      {notification && (
        <div className="max-w-7xl mx-auto mb-6 flex justify-between items-center bg-slate-900 text-white border-r-4 border-amber-500 p-4 rounded-xl shadow-md transition-all duration-300">
          <div className="flex items-center gap-2">
            {notification.type === 'success' && <CheckCircle className="w-5 h-5 text-amber-500" />}
            {notification.type === 'info' && <AlertCircle className="w-5 h-5 text-blue-400" />}
            {notification.type === 'error' && <X className="w-5 h-5 text-rose-500" />}
            <span className="text-xs sm:text-sm font-semibold text-slate-100">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN LAYOUT STRUCTURE WITH VIEW CONTROL SIDEBAR */}
      <main className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Navigation Sidebar Panel (positioned on the right side on desktop under RTL) */}
          <aside className="w-full lg:w-80 lg:shrink-0 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-6 lg:sticky lg:top-8">
            <div className="border-b border-slate-150 pb-4">
              <span className="text-[10px] font-black text-amber-600 block mb-0.5 tracking-wider uppercase">لوحة التحكم والملاحة</span>
              <h2 className="font-extrabold text-sm text-slate-905">سجل أقسام بريق اليومية</h2>
              <p className="text-[10px] text-slate-400 mt-1">تنقل بسهولة بين مهام الإدارة والمحاسبة الفنية للذهب</p>
            </div>

            <nav className="space-y-2">
              <button
                onClick={() => { setActiveTab('assay_inspections'); resetAssayInspectionForm(); }}
                className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
                  activeTab === 'assay_inspections'
                    ? 'bg-slate-900 text-white shadow-sm border border-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className={`w-4 h-4 ${activeTab === 'assay_inspections' ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>عمليات الفحص والتحليل</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${activeTab === 'assay_inspections' ? 'bg-amber-450 text-slate-950 bg-amber-500' : 'bg-slate-100 text-slate-600'}`}>
                  {assayInspections.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab('purchases'); resetPurchaseForm(); }}
                className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
                  activeTab === 'purchases'
                    ? 'bg-slate-900 text-white shadow-sm border border-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Coins className={`w-4 h-4 ${activeTab === 'purchases' ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>سجل الشراء للذهب</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${activeTab === 'purchases' ? 'bg-amber-450 text-slate-950 bg-amber-500' : 'bg-slate-100 text-slate-600'}`}>
                  {purchases.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab('suppliers'); resetSupplierForm(); }}
                className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
                  activeTab === 'suppliers'
                    ? 'bg-slate-900 text-white shadow-sm border border-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Users className={`w-4 h-4 ${activeTab === 'suppliers' ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>حسابات الموردين</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${activeTab === 'suppliers' ? 'bg-amber-450 text-slate-950 bg-amber-500' : 'bg-slate-100 text-slate-600'}`}>
                  {suppliers.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab('merchants'); resetMerchantForm(); }}
                className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
                  activeTab === 'merchants'
                    ? 'bg-slate-900 text-white shadow-sm border border-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <TrendingUp className={`w-4 h-4 ${activeTab === 'merchants' ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>قائمة صاغة التجار</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${activeTab === 'merchants' ? 'bg-amber-450 text-slate-950 bg-amber-500' : 'bg-slate-100 text-slate-600'}`}>
                  {merchants.length}
                </span>
              </button>

              <button
                onClick={() => { setActiveTab('factories'); resetFactoryForm(); resetFactoryTransactionForm(); }}
                className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
                  activeTab === 'factories'
                    ? 'bg-slate-900 text-white shadow-sm border border-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Scale className={`w-4 h-4 ${activeTab === 'factories' ? 'text-amber-400' : 'text-slate-450'}`} />
                  <span>حسابات المصانع</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${activeTab === 'factories' ? 'bg-amber-455 text-slate-955 bg-amber-500' : 'bg-slate-100 text-slate-600'}`}>
                  {factorySales.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('sync')}
                className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-xl font-extrabold text-xs transition-all duration-200 cursor-pointer ${
                  activeTab === 'sync'
                    ? 'bg-amber-550 text-slate-950 font-black shadow-sm border border-amber-500 bg-amber-500'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Settings className={`w-4 h-4 ${activeTab === 'sync' ? 'text-slate-900 font-extrabold' : 'text-slate-400'}`} />
                  <span>لوحة التزامن والإعدادات</span>
                </div>
              </button>
            </nav>

            {/* Connection Information inside sidebar */}
            <div className="border-t border-slate-150 pt-4 space-y-3">
              <span className="text-[10px] font-bold text-slate-500 block">حالة الاتصال والمسؤول:</span>
              <div className="flex items-center justify-between text-[11px] bg-slate-50/80 p-2.5 rounded-xl border border-slate-150">
                <span className="font-semibold text-slate-550 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
                  المسؤول النشط:
                </span>
                <span className="font-black text-slate-700">الآدمن الحالي</span>
              </div>

              {/* Admin Logout Button */}
              <button
                onClick={handleAdminLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-rose-200 bg-rose-50/30 hover:bg-rose-50 text-rose-700 text-xs font-black transition-all cursor-pointer hover:border-rose-300"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-600" />
                <span>تسجيل خروج الآدمن</span>
              </button>
            </div>
          </aside>

          {/* Left Workspace Content Area for chosen department */}
          <div className="flex-1 min-w-0 w-full space-y-8">

        {/* COMPREHENSIVE FILTER WRAPPER (Universal for the chosen tab) */}
        {activeTab !== 'sync' && (
          <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 mb-8">
            <div className="flex items-center justify-between gap-2 mb-4 border-b border-dashed border-slate-150 pb-3">
              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-amber-500" />
                <h3 className="font-extrabold text-xs sm:text-sm text-slate-850">أدوات البحث والفرز والفلترة المحاسبية</h3>
              </div>
              <button 
                onClick={() => {
                  setSearchQuery('');
                  setCaratFilter('الكل');
                  setStatusFilter('الكل');
                  setAssayFilter('الكل');
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-[11px] text-amber-600 font-bold hover:underline cursor-pointer"
              >
                إعادة تعيين جميع محددات البحث
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              
              {/* Search text input */}
              <div className="relative">
                <label className="block text-[11px] font-bold text-slate-500 mb-1">ابحث بكلمة دلالية أو اسم زبون...</label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث بالاسم، الحالة، العيارة..."
                    className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 focus:bg-white outline-none"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5" />
                </div>
              </div>

              {/* Date Filters */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">من تاريخ</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">إلى تاريخ</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                />
              </div>

              {/* Purchase Specific Filter options */}
              {activeTab === 'assay_inspections' ? (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">تصفية العيار</label>
                    <select
                      value={caratFilter}
                      onChange={(e) => setCaratFilter(e.target.value)}
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-1 focus:ring-amber-500 outline-none cursor-pointer"
                    >
                      <option>الكل</option>
                      <option>24</option>
                      <option>22</option>
                      <option>21</option>
                      <option>18</option>
                      <option>14</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">تصفية الفحص</label>
                    <select
                      value={assayFilter}
                      onChange={(e) => setAssayFilter(e.target.value)}
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-1 focus:ring-amber-500 outline-none cursor-pointer"
                    >
                      <option>الكل</option>
                      <option>بلدي</option>
                      <option>XRF</option>
                    </select>
                  </div>
                </div>
              ) : activeTab === 'purchases' ? (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">تصفية العيار</label>
                    <select
                      value={caratFilter}
                      onChange={(e) => setCaratFilter(e.target.value)}
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-1 focus:ring-amber-500 outline-none cursor-pointer"
                    >
                      <option>الكل</option>
                      <option>24</option>
                      <option>22</option>
                      <option>21</option>
                      <option>18</option>
                      <option>14</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">تصفية الحالة</label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-1 focus:ring-amber-500 outline-none cursor-pointer"
                    >
                      <option>الكل</option>
                      <option>مكتمل</option>
                      <option>دفع جزئي</option>
                      <option>متبقي غير مدفوع</option>
                      <option>قيد التحليل</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="flex items-end">
                  <span className="text-[11px] text-slate-400 italic mb-2">
                    * يتم التصفية بناءً على الاسم وتاريخ التسجيل
                  </span>
                </div>
              )}

            </div>
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 0: ASSAY / INSPECTION OPERATIONS (عمليات الفحص) */}
        {/* ======================================= */}
        {activeTab === 'assay_inspections' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Form Column */}
            <div className="lg:col-span-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-250 border-t-4 border-slate-900">
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-5 h-5 text-slate-900 animate-pulse" />
                  <span>{editingId ? 'تعديل عملية الفحص المحددة' : 'تسجيل عملية فحص جديدة'}</span>
                </h2>
                {editingId && (
                  <button 
                    onClick={resetAssayInspectionForm}
                    className="p-1 px-2 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-105 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>إلغاء</span>
                  </button>
                )}
              </div>

              <form onSubmit={handleAssayInspectionSubmit} className="space-y-4">
                {/* Date and Assay Type */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">التاريخ</label>
                    <input
                      type="date"
                      value={assayInspectionForm.date}
                      onChange={(e) => setAssayInspectionForm({ ...assayInspectionForm, date: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-2">نوع التحليل</label>
                    <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setAssayInspectionForm({ ...assayInspectionForm, assayType: 'بلدي' })}
                        className={`py-1 text-center text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                          assayInspectionForm.assayType === 'بلدي'
                            ? 'bg-white text-slate-900 shadow-xs font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        بلدي
                      </button>
                      <button
                        type="button"
                        onClick={() => setAssayInspectionForm({ ...assayInspectionForm, assayType: 'XRF' })}
                        className={`py-1 text-center text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                          assayInspectionForm.assayType === 'XRF'
                            ? 'bg-white text-slate-900 shadow-xs font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        XRF
                      </button>
                    </div>
                  </div>
                </div>

                {/* Client Name */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">اسم العميل (مطلوب)</label>
                  <input
                    type="text"
                    value={assayInspectionForm.clientName}
                    onChange={(e) => setAssayInspectionForm({ ...assayInspectionForm, clientName: e.target.value })}
                    placeholder="اكتب اسم العميل كاملاً..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none font-semibold"
                    required
                  />
                </div>

                {/* Ingot Number & Karat */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">رقم السبيكة</label>
                    <input
                      type="text"
                      value={assayInspectionForm.ingotNumber}
                      onChange={(e) => setAssayInspectionForm({ ...assayInspectionForm, ingotNumber: e.target.value })}
                      placeholder="رقم أو علامة السبيكة..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">العيار</label>
                    <input
                      type="text"
                      value={assayInspectionForm.carat}
                      onChange={(e) => setAssayInspectionForm({ ...assayInspectionForm, carat: e.target.value })}
                      placeholder="مثال: 21، 18"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none font-bold text-center"
                      required
                    />
                  </div>
                </div>

                {/* Weight, Price per Gram */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">الوزن (جرام)</label>
                    <input
                      type="number"
                      step="any"
                      value={assayInspectionForm.weight}
                      onChange={(e) => updateAssayInspectionCalculations({ weight: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-center font-black focus:ring-1 focus:ring-amber-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">سعر الجرام (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={assayInspectionForm.pricePerGram}
                      onChange={(e) => updateAssayInspectionCalculations({ pricePerGram: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-center font-black focus:ring-1 focus:ring-amber-500 outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Total and Assay Fee */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">الاجمالي (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={assayInspectionForm.totalPrice}
                      onChange={(e) => updateAssayInspectionCalculations({ totalPrice: e.target.value })}
                      placeholder="الحساب التلقائي..."
                      className="w-full px-3 py-2 bg-amber-500/5 border border-amber-250 rounded-xl text-xs text-slate-800 font-extrabold outline-none focus:ring-1 focus:ring-amber-500 text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">قيمة التحليل (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={assayInspectionForm.assayFee}
                      onChange={(e) => updateAssayInspectionCalculations({ assayFee: e.target.value })}
                      placeholder="0"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-center text-slate-800 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-slate-900 hover:bg-slate-850 text-white rounded-xl font-bold text-xs transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-sm mt-2 font-black"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingId ? 'حفظ تعديلات الفحص' : 'تسجيل عملية فحص جديدة'}</span>
                </button>
              </form>
            </div>

            {/* List and Statistics Column */}
            <div className="lg:col-span-8 space-y-6">
              {/* Metrics Header */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4.5 rounded-2xl border border-slate-150 shadow-xs">
                  <span className="text-[10px] font-extrabold text-slate-400 block mb-1">عدد عمليات الفحص</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-black text-slate-900">{filteredAssayInspections.length}</span>
                    <span className="text-[10px] font-bold text-slate-400">عملية</span>
                  </div>
                </div>
                <div className="bg-white p-4.5 rounded-2xl border border-slate-150 shadow-xs">
                  <span className="text-[10px] font-extrabold text-slate-400 block mb-1">صفوة الأوزان المفحوصة</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-black text-amber-600">
                      {filteredAssayInspections.reduce((sum, item) => sum + item.weight, 0).toFixed(2)}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">جرام</span>
                  </div>
                </div>
                <div className="bg-white p-4.5 rounded-2xl border border-slate-150 shadow-xs">
                  <span className="text-[10px] font-extrabold text-slate-400 block mb-1">إجمالي تقديرات المسبوكات</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-black text-slate-900">
                      {filteredAssayInspections.reduce((sum, item) => sum + item.totalPrice, 0).toLocaleString()}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">ج.م</span>
                  </div>
                </div>
                <div className="bg-white p-4.5 rounded-2xl border border-slate-150 shadow-xs">
                  <span className="text-[10px] font-extrabold text-slate-400 block mb-1">أرباح أجور التحليل فحص</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-black text-indigo-600">
                      {filteredAssayInspections.reduce((sum, item) => sum + item.assayFee, 0).toLocaleString()}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">ج.م</span>
                  </div>
                </div>
              </div>

              {/* Operations Table */}
              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
                <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-900">جدول عمليات الفحص والتحليل الحالية</h3>
                    <p className="text-[10px] text-slate-400 mt-1">
                      جدول يعكس فحص السبائك اليومية، نوع الفحص (بلدي / XRF)، ونسب التقدير والرسوم المستحقة.
                    </p>
                  </div>
                  {googleToken && spreadsheetId && (
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span className="text-[10px] font-black text-emerald-600">جدول سحابي متزامن</span>
                    </div>
                  )}
                </div>

                {filteredAssayInspections.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <SlidersHorizontal className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-[11px] font-bold text-slate-500">لا توجد عمليات فحص تطابق شروط التصفية والبحث حالياً</p>
                    <p className="text-[10px] text-slate-400 mt-1">قم بتغيير خيارات التصفية أو أضف عملية فحص جديدة من النموذج الجانبي</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-150">
                    <table className="w-full text-right text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold text-[10px]">
                          <th className="p-3">م</th>
                          <th className="p-3">التاريخ</th>
                          <th className="p-3">اسم العميل</th>
                          <th className="p-3 text-center">رقم السبيكة</th>
                          <th className="p-3 text-center">الوزن</th>
                          <th className="p-3 text-center">العيار</th>
                          <th className="p-3 text-center">سعر الجرام</th>
                          <th className="p-3 text-center">الإجمالي</th>
                          <th className="p-3 text-center">قيمة التحليل</th>
                          <th className="p-3 text-center">نوع التحليل</th>
                          <th className="p-3 text-center">خيارات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                        {filteredAssayInspections.map((item, idx) => (
                          <tr key={item.id} className="hover:bg-slate-50/75 transition-colors">
                            <td className="p-3 text-[10px] font-bold text-slate-400">{idx + 1}</td>
                            <td className="p-3 font-bold font-mono whitespace-nowrap">{item.date}</td>
                            <td className="p-3 font-extrabold text-slate-900">{item.clientName}</td>
                            <td className="p-3 text-center font-mono whitespace-nowrap">
                              {item.ingotNumber ? (
                                <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold">
                                  {item.ingotNumber}
                                </span>
                              ) : (
                                <span className="text-slate-350 italic">-</span>
                              )}
                            </td>
                            <td className="p-3 text-center font-black font-mono">{item.weight.toFixed(2)} جم</td>
                            <td className="p-3 text-center">
                              <span className="bg-amber-100/50 text-amber-800 px-1.5 py-0.5 rounded-lg font-black text-[10px]">
                                {item.carat}
                              </span>
                            </td>
                            <td className="p-3 text-center font-mono">{item.pricePerGram.toLocaleString()} ج.م</td>
                            <td className="p-3 text-center font-black text-slate-900">{item.totalPrice.toLocaleString()} ج.م</td>
                            <td className="p-3 text-center font-black text-indigo-705 text-indigo-700">{item.assayFee.toLocaleString()} ج.م</td>
                            <td className="p-3 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                item.assayType === 'XRF' 
                                  ? 'bg-blue-50 text-blue-700' 
                                  : 'bg-teal-50 text-teal-700'
                              }`}>
                                {item.assayType}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => loadEditAssayInspection(item)}
                                  className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer transition-colors"
                                  title="تعديل العملية"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAssayInspection(item.id)}
                                  className="p-1.5 hover:bg-rose-50 text-slate-500 hover:text-rose-600 rounded-lg cursor-pointer transition-colors"
                                  title="حذف العملية"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-50/80 font-black border-t-2 border-slate-200">
                          <td className="p-3 text-left font-extrabold" colSpan={4}>المجموع الإجمالي لتلك الصفحة:</td>
                          <td className="p-3 text-center font-mono">
                            {filteredAssayInspections.reduce((sum, item) => sum + item.weight, 0).toFixed(2)} جم
                          </td>
                          <td className="p-3" colSpan={2}></td>
                          <td className="p-3 text-center text-slate-950 bg-amber-500/10 font-mono">
                            {filteredAssayInspections.reduce((sum, item) => sum + item.totalPrice, 0).toLocaleString()} ج.م
                          </td>
                          <td className="p-3 text-center text-indigo-700 font-mono">
                            {filteredAssayInspections.reduce((sum, item) => sum + item.assayFee, 0).toLocaleString()} ج.م
                          </td>
                          <td className="p-3" colSpan={2}></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* ======================================= */}
        {/* TAB 1: DAILY PURCHASE REGISTER (المشتريات) */}
        {/* ======================================= */}
        {activeTab === 'purchases' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Purchase input form */}
            <div className="lg:col-span-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-250 border-t-4 border-amber-500">
              <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                  <Coins className="w-5 h-5 text-amber-500 animate-pulse" />
                  <span>{editingId ? 'تعديل فاتورة الشراء المحددة' : 'تسجيل عملية شراء جديدة'}</span>
                </h2>
                {editingId && (
                  <button 
                    onClick={resetPurchaseForm}
                    className="p-1 px-2 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>إلغاء</span>
                  </button>
                )}
              </div>

              <form onSubmit={handlePurchaseSubmit} className="space-y-4">
                
                {/* Date and Client Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">التاريخ</label>
                    <div className="relative">
                      <input
                        type="date"
                        value={purchaseForm.date}
                        onChange={(e) => setPurchaseForm({ ...purchaseForm, date: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none font-bold"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-2">نوع التحليل</label>
                    <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setPurchaseForm({ ...purchaseForm, assayType: 'بلدي' })}
                        className={`py-1 text-center text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                          purchaseForm.assayType === 'بلدي'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        بلدي
                      </button>
                      <button
                        type="button"
                        onClick={() => setPurchaseForm({ ...purchaseForm, assayType: 'XRF' })}
                        className={`py-1 text-center text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                          purchaseForm.assayType === 'XRF'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        XRF
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">اسم العميل (مطلوب)</label>
                  <input
                    type="text"
                    value={purchaseForm.clientName}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, clientName: e.target.value })}
                    placeholder="اكتب اسم العميل كاملاً..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none"
                    required
                  />
                </div>

                {/* Weight, Carat, Price per Gram */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">الوزن (جرام)</label>
                    <input
                      type="number"
                      step="any"
                      value={purchaseForm.weight}
                      onChange={(e) => updatePurchaseCalculations({ weight: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs text-center font-black focus:ring-1 focus:ring-amber-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">العيار</label>
                    <input
                      type="text"
                      value={purchaseForm.carat}
                      onChange={(e) => setPurchaseForm({ ...purchaseForm, carat: e.target.value })}
                      placeholder="مثال: 21"
                      className="w-full px-1 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs text-center font-black focus:ring-1 focus:ring-amber-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">سعر الجرام (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={purchaseForm.pricePerGram}
                      onChange={(e) => updatePurchaseCalculations({ pricePerGram: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs text-center font-black focus:ring-1 focus:ring-amber-500 outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Total Calc, Essay Fee */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">قيمة الإجمالي (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={purchaseForm.totalPrice}
                      onChange={(e) => updatePurchaseCalculations({ totalPrice: e.target.value })}
                      placeholder="اكتب يدوياً..."
                      className="w-full px-3 py-2 bg-amber-500/5 border border-amber-250 rounded-xl text-xs text-slate-800 font-extrabold outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">قيمة التحليل (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={purchaseForm.assayFee}
                      onChange={(e) => updatePurchaseCalculations({ assayFee: e.target.value })}
                      placeholder="0"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-extrabold outline-none"
                    />
                  </div>
                </div>

                {/* Paid Amount, Discount, Remaining Balance */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-indigo-700 mb-1 font-black">المدفوع (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={purchaseForm.paidAmount}
                      onChange={(e) => updatePurchaseCalculations({ paidAmount: e.target.value })}
                      placeholder="0"
                      className="w-full px-2 py-2 bg-indigo-50/50 border border-indigo-200 rounded-xl text-xs font-black text-slate-850 text-center outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">الخصم (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={purchaseForm.discount}
                      onChange={(e) => updatePurchaseCalculations({ discount: e.target.value })}
                      placeholder="0"
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-center outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-rose-600 mb-1">الباقي (ج.م)</label>
                    <input
                      type="number"
                      step="any"
                      value={purchaseForm.remaining}
                      onChange={(e) => updatePurchaseCalculations({ remaining: e.target.value })}
                      placeholder="0"
                      className="w-full px-1 py-2 bg-rose-50 border border-rose-200 rounded-xl text-xs font-black text-rose-700 text-center outline-none focus:ring-1 focus:ring-rose-500"
                    />
                  </div>
                </div>

                {/* Funding Supplier & Treasury Account */}
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl space-y-2">
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-600 mb-1">المورد المُمول للعملية (الخصم من الخزينة)</label>
                    <select
                      value={purchaseForm.supplierName || ''}
                      onChange={(e) => {
                        const name = e.target.value;
                        if (!name) {
                          setPurchaseForm(prev => ({ ...prev, supplierId: '', supplierName: '' }));
                        } else {
                          const foundSupplier = suppliers.find(s => s.supplierName.trim() === name.trim());
                          setPurchaseForm(prev => ({ 
                            ...prev, 
                            supplierId: foundSupplier ? foundSupplier.id : '',
                            supplierName: name
                          }));
                        }
                      }}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-800 outline-none cursor-pointer"
                    >
                      <option value="">🚫 شراء مباشر مستقل (بدون مورد)</option>
                      {uniqueSupplierNames.map(name => {
                        const stats = getSupplierStats(name);
                        return (
                          <option key={name} value={name}>
                            {name} (الرصيد: {stats.remainingCash.toLocaleString()} ج.م)
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {purchaseForm.supplierName && (() => {
                    const stats = getSupplierStats(purchaseForm.supplierName);
                    const costAmount = (parseFloat(purchaseForm.paidAmount) || 0) + (parseFloat(purchaseForm.assayFee) || 0);
                    const isOverdrawn = costAmount > stats.remainingCash;
                    return (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] bg-slate-900 text-amber-400 p-1.5 px-2 rounded-lg border border-slate-800">
                          <span className="font-semibold">سيولة الخزينة للمورد:</span>
                          <span className="font-mono font-black">{stats.remainingCash.toLocaleString()} ج.م</span>
                        </div>
                        {isOverdrawn && (
                          <div className="p-2 bg-red-50 text-red-700 text-[10px] leading-relaxed font-bold rounded-lg border border-red-100 flex items-start gap-1">
                            <span>⚠️</span>
                            <span>تنبيه: المبلغ المدفوع مع مصاريف التحليل ({costAmount.toLocaleString()} ج.م) يفوق رصيد خزينة المورد المتبقي!</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Status selection */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">الحالة التشغيلية</label>
                  <select
                    value={purchaseForm.status}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, status: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold outline-none cursor-pointer"
                  >
                    <option>مكتمل</option>
                    <option>دفع جزئي</option>
                    <option>متبقي غير مدفوع</option>
                    <option>قيد التحليل</option>
                  </select>
                </div>

                {/* Action button */}
                <button
                  type="submit"
                  className="w-full py-3 bg-slate-900 border border-slate-855 text-amber-400 hover:text-white rounded-xl text-xs font-black hover:bg-slate-800 transition-transform active:scale-98 flex items-center justify-center gap-1.5 mt-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-amber-500" />
                  <span>{editingId ? 'تعديل وحفظ التغييرات' : 'سجل وحفظ فاتورة الشراء تلقائياً'}</span>
                </button>

              </form>
            </div>

            {/* Purchases register table */}
            <div className="lg:col-span-8 bg-white rounded-2xl shadow-xs border border-slate-250 overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-805">بيانات عمليات الشراء اليومية</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    البيانات المدرجة حالياً: {filteredPurchases.length} صف من إجمالي {purchases.length}
                  </p>
                </div>
                <div className="p-1.5 px-3 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-900 text-[11px] font-black font-mono">
                  المجموع المالي المصفى: {totalPurchasesPrice.toLocaleString()} ج.م
                </div>
              </div>

              {filteredPurchases.length === 0 ? (
                <div className="p-12 text-center">
                  <Coins className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-xs font-bold text-slate-600">لم يتم العثور على أي عمليات شراء مسجلة مطابقة للبحث</p>
                  <p className="text-[11px] text-slate-400 mt-1">ابدأ بإدخال أول عملية شراء يومية باستخدام المربع الجانبي للأدوات</p>
                  
                  {purchases.length === 0 && (
                    <button 
                      onClick={loadDefaultMockData} 
                      className="mt-4 px-4 py-2 text-xs bg-slate-900 text-white rounded-xl hover:bg-slate-850 cursor-pointer text-amber-400 font-bold"
                    >
                      تحميل عينة تدريبية
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold">
                        <th className="p-3">التاريخ</th>
                        <th className="p-3">العميل</th>
                        <th className="p-3 text-center">الوزن</th>
                        <th className="p-3 text-center">العيار</th>
                        <th className="p-3 text-center">السعر للجرام</th>
                        <th className="p-3 text-center">الإجمالي</th>
                        <th className="p-3 text-center">نوع التحليل</th>
                        <th className="p-3 text-center">تكلفة التحليل</th>
                        <th className="p-3 text-center text-indigo-700">المدفوع</th>
                        <th className="p-3 text-center">الخصم</th>
                        <th className="p-3 text-center text-rose-600">الباقي</th>
                        <th className="p-3 text-center">الحالة</th>
                        <th className="p-3 text-center">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPurchases.map((item) => (
                        <tr 
                          key={item.id} 
                          className={`hover:bg-slate-50/80 transition-colors ${
                            editingId === item.id ? 'bg-amber-50/60 border-r-2 border-amber-500' : ''
                          }`}
                        >
                          <td className="p-3 font-semibold text-slate-600 whitespace-nowrap">{item.date}</td>
                          <td className="p-3 font-extrabold text-slate-900 whitespace-nowrap">
                            <span className="block">{item.clientName}</span>
                            {item.supplierName && (
                              <span className="inline-block mt-1 text-[9px] font-black bg-slate-900 text-amber-400 px-1.5 py-0.5 rounded-lg border border-slate-800">
                                💳 خزينة: {item.supplierName}
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-black text-center text-slate-800">{item.weight} جرام</td>
                          <td className="p-3 text-center font-bold">
                            <span className="px-1.5 py-0.5 bg-amber-50 text-amber-805 rounded font-mono text-[10px] border border-amber-100">
                              عيار {item.carat}
                            </span>
                          </td>
                          <td className="p-3 text-center font-bold text-slate-700">{item.pricePerGram.toLocaleString()}</td>
                          <td className="p-3 text-center font-black text-slate-900 bg-amber-50/20 font-mono">
                            {item.totalPrice.toLocaleString()} ج.م
                          </td>
                          <td className="p-3 text-center font-semibold text-slate-500">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] ${item.assayType === 'XRF' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                              {item.assayType}
                            </span>
                          </td>
                          <td className="p-3 text-center text-slate-600 font-mono">{item.assayFee} ج.م</td>
                          <td className="p-3 text-center font-black text-indigo-700 font-mono">{item.paidAmount.toLocaleString()}</td>
                          <td className="p-3 text-center text-slate-500 font-bold">{item.discount > 0 ? `${item.discount}` : '-'}</td>
                          <td className={`p-3 text-center font-black font-mono ${item.remaining > 0 ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                            {item.remaining > 0 ? `${item.remaining.toLocaleString()} ج.م` : 'لا يوجد'}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.status === 'مكتمل' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                              item.status === 'دفع جزئي' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                              item.status === 'قيد التحليل' ? 'bg-amber-50 text-amber-850 border border-amber-100' : 'bg-rose-50 text-rose-700 border border-rose-100'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex justify-center gap-1.5">
                              <button 
                                onClick={() => loadEditPurchase(item)}
                                className="p-1 px-1.5 bg-slate-50 hover:bg-amber-100 hover:text-amber-955 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                title="تعديل الفاتورة"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={() => handleDeletePurchase(item.id)}
                                className="p-1 px-1.5 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                title="حذف بالكامل"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-100/60 font-black text-slate-905 border-t-2 border-slate-200">
                        <td className="p-3" colSpan={2}>المجموع لتلك الصفحة:</td>
                        <td className="p-3 text-center font-mono">{totalPurchasesWeight.toFixed(2)} جم</td>
                        <td className="p-3" colSpan={2}></td>
                        <td className="p-3 text-center text-slate-950 bg-amber-500/10 font-bold font-mono">{totalPurchasesPrice.toLocaleString()} ج.م</td>
                        <td className="p-3"></td>
                        <td className="p-3 text-center font-mono">{totalPurchasesAssay.toLocaleString()} ج.م</td>
                        <td className="p-3 text-center text-indigo-700 font-mono">{totalPurchasesPaid.toLocaleString()} ج.م</td>
                        <td className="p-3 text-center font-mono">{totalPurchasesDiscount.toLocaleString()} ج.م</td>
                        <td className="p-3 text-center text-rose-600 font-mono">{totalPurchasesRemaining.toLocaleString()} ج.م</td>
                        <td className="p-3" colSpan={2}></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

          </div>
        )}

        {/* ======================================= */}
        {/* TAB 2: SUPPLIERS DIRECTORY REGISTER (الموردين) */}
        {/* ======================================= */}
        {activeTab === 'suppliers' && (
          <div className="space-y-6 lg:col-span-12">
            
            {/* SUB-TAB NAV BAR FOR SUPPLIERS */}
            <div className="flex border-b border-slate-200">
              <button
                type="button"
                onClick={() => setSupplierSubTab('all')}
                className={`py-2 px-6 font-extrabold text-xs transition-colors border-b-2 cursor-pointer ${
                  supplierSubTab === 'all'
                    ? 'border-amber-500 text-slate-900 font-black'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                📋 سجل التوريد المالي والذهب التراكمي
              </button>
              <button
                type="button"
                onClick={() => {
                  setSupplierSubTab('ledger');
                  if (!selectedLedgerSupplier && uniqueSupplierNames.length > 0) {
                    setSelectedLedgerSupplier(uniqueSupplierNames[0]);
                  }
                }}
                className={`py-2 px-6 font-extrabold text-xs transition-colors border-b-2 cursor-pointer ${
                  supplierSubTab === 'ledger'
                    ? 'border-amber-500 text-slate-900 font-black'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                👤 صفحة وخزينة المورد التفصيلية والميزانيات
              </button>
            </div>

            {supplierSubTab === 'all' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Suppliers form */}
                <div className="lg:col-span-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-250 border-t-4 border-amber-500">
                  <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                    <h2 className="font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                      <Users className="w-5 h-5 text-amber-500 animate-pulse" />
                      <span>{editingId ? 'تعديل بيانات المورد المحددة' : 'تسجيل وتوريد جديد للمصنع'}</span>
                    </h2>
                    {editingId && (
                      <button 
                        onClick={resetSupplierForm}
                        className="p-1 px-2 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>إلغاء</span>
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleSupplierSubmit} className="space-y-4">
                    
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">تاريخ المعاملة</label>
                      <input
                        type="date"
                        value={supplierForm.date}
                        onChange={(e) => setSupplierForm({ ...supplierForm, date: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs font-bold focus:ring-1 focus:ring-amber-500 outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">اسم المورد</label>
                      <input
                        type="text"
                        value={supplierForm.supplierName}
                        onChange={(e) => setSupplierForm({ ...supplierForm, supplierName: e.target.value })}
                        placeholder="اكتب اسم الشركة أو المورد للذهب الغفل..."
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none font-bold"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">القيمة المالية (ج.م)</label>
                        <input
                          type="number"
                          step="any"
                          value={supplierForm.value}
                          onChange={(e) => setSupplierForm({ ...supplierForm, value: e.target.value })}
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:ring-1 focus:ring-amber-500 outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">الوزن المورد (جرام)</label>
                        <input
                          type="number"
                          step="any"
                          value={supplierForm.weight}
                          onChange={(e) => setSupplierForm({ ...supplierForm, weight: e.target.value })}
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 focus:ring-1 focus:ring-amber-500 outline-none"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-slate-900 border border-slate-850 text-amber-400 hover:text-white rounded-xl text-xs font-black hover:bg-slate-800 transition-transform active:scale-98 flex items-center justify-center gap-1.5 mt-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-amber-500" />
                      <span>{editingId ? 'حفظ تعديل المورد' : 'إدراج التوريد لدفتر الأرصدة'}</span>
                    </button>

                  </form>
                </div>

                {/* Suppliers table list */}
                <div className="lg:col-span-8 bg-white rounded-2xl shadow-xs border border-slate-250 overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-850 font-sans">سجل أسماء وبيانات الموردين</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        العدد الحالي: {filteredSuppliers.length} مورد من أصل {suppliers.length}
                      </p>
                    </div>
                    <div className="p-1.5 px-3 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-900 text-[11px] font-black font-mono">
                      إجمالي قيمة التوريدات المصفاة: {totalSuppliersValue.toLocaleString()} ج.م
                    </div>
                  </div>

                  {filteredSuppliers.length === 0 ? (
                    <div className="p-12 text-center">
                      <Users className="w-12 h-12 text-slate-350 mx-auto mb-3" />
                      <p className="text-xs font-bold text-slate-600">لا يوجد موردين مطابقين للبحث حالياً</p>
                      <button onClick={loadDefaultMockData} className="mt-2 text-amber-600 text-xs font-bold hover:underline cursor-pointer">
                        تحميل عينات افتراضية
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold">
                            <th className="p-3.5">م</th>
                            <th className="p-3.5">التاريخ</th>
                            <th className="p-3.5">اسم المورد</th>
                            <th className="p-3.5 text-center">وزن الذهب الغفل</th>
                            <th className="p-3.5 text-center">القيمة الإجمالية للتوريد</th>
                            <th className="p-3.5 text-center">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredSuppliers.map((item, index) => (
                            <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="p-3.5 text-slate-455 font-mono">{index + 1}</td>
                              <td className="p-3.5 font-semibold text-slate-600">{item.date}</td>
                              <td className="p-3.5">
                                <span className="font-extrabold text-slate-900 block">{item.supplierName}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedLedgerSupplier(item.supplierName);
                                    setSupplierSubTab('ledger');
                                  }}
                                  className="text-[10px] text-indigo-600 font-bold hover:underline mt-1 cursor-pointer block"
                                >
                                  👤 فتح صفحة المورد وجدول خزينته الخاص ➔
                                </button>
                              </td>
                              <td className="p-3.5 text-center font-bold">
                                <span className="px-1.5 py-0.5 bg-amber-50 text-amber-805 rounded font-mono text-[10px] border border-amber-100">
                                  {item.weight} جرام
                                </span>
                              </td>
                              <td className="p-3.5 text-center font-black text-slate-850 bg-slate-50/40">
                                {item.value.toLocaleString()} ج.م
                              </td>
                              <td className="p-3.5 text-center">
                                <div className="flex justify-center gap-1.5">
                                  <button 
                                    onClick={() => loadEditSupplier(item)}
                                    className="p-1 px-1.5 bg-slate-50 hover:bg-amber-100 hover:text-amber-955 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                    title="تعديل المورد"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button 
                                    onClick={() => handleDeleteSupplier(item.id)}
                                    className="p-1 px-1.5 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                    title="حذف"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-100/60 font-black text-slate-900 border-t border-slate-200">
                            <td className="p-3.5" colSpan={3}>إجمالي الصفحة الحالية للموردين:</td>
                            <td className="p-3.5 text-center text-amber-805 font-mono">{totalSuppliersWeight} جرام</td>
                            <td className="p-3.5 text-center text-slate-950 bg-amber-500/10 font-bold" colSpan={2}>{totalSuppliersValue.toLocaleString()} ج.م</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              /* DEDICATED SUPPLIER PRIVATE PAGE (LEDGER SCREEN) */
              <div className="space-y-6">
                
                {/* Supplier selection bar */}
                <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200">
                  <label className="block text-xs font-black text-slate-700 mb-2">اختر مورد لفتح ميزانيته وخزينته الخاصة لعمليات الصرف:</label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <select
                      value={selectedLedgerSupplier}
                      onChange={(e) => setSelectedLedgerSupplier(e.target.value)}
                      className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-800 outline-none cursor-pointer"
                    >
                      {uniqueSupplierNames.length === 0 ? (
                        <option value="">-- لم يتم تسجيل أي مورد بالدفتر بعد --</option>
                      ) : (
                        uniqueSupplierNames.map(name => (
                          <option key={name} value={name}>{name}</option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                {selectedLedgerSupplier ? (() => {
                  const stats = getSupplierStats(selectedLedgerSupplier);
                  return (
                    <div className="space-y-6">
                      
                      {/* BENTO COUNTERS FOR INDIVIDUAL SUPPLIER PORTFOLIO */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                        
                        {/* Remaining Cash budget available in the supplier's treasury */}
                        <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-sm border border-slate-800 relative overflow-hidden">
                          <span className="text-[10px] font-bold text-slate-400 block mb-2">💵 رصيد الخزينة المتبقي (الميزانية المتاحة)</span>
                          <div className={`text-base sm:text-lg font-black tracking-tight ${stats.remainingCash < 0 ? 'text-red-400 animate-pulse font-bold' : 'text-emerald-400 font-mono'}`}>
                            {stats.remainingCash.toLocaleString()} ج.م
                          </div>
                          <p className="text-[9px] text-slate-350 mt-1.5 leading-relaxed">
                            رأس مال نقدية متوفر في خزينة المورد لشراء الذهب من العملاء حالياً
                          </p>
                        </div>

                        {/* Total Acquired Gold of this supplier */}
                        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200">
                          <span className="text-[10px] font-bold text-slate-500 block mb-2 font-black">⚖️ رصيد الذهب المتراكم الحالي</span>
                          <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight text-amber-600 font-mono">
                            {stats.currentGoldBalance.toFixed(2)} جرام
                          </div>
                          <p className="text-[9px] text-slate-400 mt-1.5 leading-relaxed">
                            مجموع الذهب المورد + الذهب المشترى من العملاء
                          </p>
                        </div>

                        {/* Total cash deposited under supplier's account */}
                        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200">
                          <span className="text-[10px] font-bold text-slate-550 block mb-2">📥 إجمالي الأموال المودعة بالخزينة</span>
                          <div className="text-base sm:text-lg font-black text-slate-805 tracking-tight font-mono">
                            {stats.totalDepositedCash.toLocaleString()} ج.م
                          </div>
                          <p className="text-[9px] text-slate-400 mt-1.5 leading-relaxed">
                            السيولة الكلية المدفوعة للمورد لتغذية ميزانية الصرف
                          </p>
                        </div>

                        {/* Total cash spent for purchases funded by this supplier */}
                        <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200">
                          <span className="text-[10px] font-bold text-slate-550 block mb-2">💸 مسحوبات خروج المشتريات والتحليل</span>
                          <div className="text-base sm:text-lg font-black text-rose-600 tracking-tight font-mono">
                            {stats.totalSpentCash.toLocaleString()} ج.م
                          </div>
                          <p className="text-[9px] text-slate-400 mt-1.5 leading-relaxed">
                            قيمة الشراء المدفوعة للجمهور + مصاريف المعاملة
                          </p>
                        </div>

                      </div>

                      {/* INDIVIDUAL LEDGER TABLES */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        
                        {/* Section 1: Capital inputs for this supplier */}
                        <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                          <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                              <TrendingDown className="w-4 h-4 text-emerald-500" />
                              <span>عمليات تمويل الخزينة ورأس المال الخاص</span>
                            </h4>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[9px]">
                              {stats.deposits.length} تمويل
                            </span>
                          </div>
                          
                          {stats.deposits.length === 0 ? (
                            <div className="p-6 text-center text-slate-400 text-xs font-bold">
                              لم يتم تسجيل أي عمليات تمويل ميزانية لهذا المورد بعد.
                            </div>
                          ) : (
                            <div className="overflow-x-auto max-h-80 overflow-y-auto">
                              <table className="w-full text-right text-[11px]">
                                <thead>
                                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-150 font-bold">
                                    <th className="p-2">التاريخ</th>
                                    <th className="p-2 text-center">الذهب المورد</th>
                                    <th className="p-2 text-center text-emerald-700">الميزانية المودوعة</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {stats.deposits.map(dep => (
                                    <tr key={dep.id} className="hover:bg-slate-50/60 font-semibold text-slate-700">
                                      <td className="p-2 font-mono whitespace-nowrap">{dep.date}</td>
                                      <td className="p-2 text-center text-amber-700 font-black">{dep.weight} جم</td>
                                      <td className="p-2 text-center text-emerald-600 font-black">{dep.value.toLocaleString()} ج.م</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        {/* Section 2: Clients purchases linked to this supplier's treasury */}
                        <div className="md:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                          <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                              <TrendingUp className="w-4 h-4 text-amber-500" />
                              <span>المشتريات اليومية الممولة والمسحوبة من خزينة المورد ({selectedLedgerSupplier})</span>
                            </h4>
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-bold rounded-full text-[9px]">
                              {stats.linkedPurchases.length} عملية ممولة
                            </span>
                          </div>

                          {stats.linkedPurchases.length === 0 ? (
                            <div className="p-12 text-center">
                              <Coins className="w-10 h-10 text-slate-300 mx-auto mb-2 animate-bounce" />
                              <p className="text-xs font-bold text-slate-500">خزينة هذا المورد لم تُموّل عمليات شراء مكسورة بعد</p>
                              <p className="text-[10px] text-slate-455 mt-1 leading-relaxed">عند تسجيل عمليات شراء جديدة، اختر هذا المورد تحت مسمى "المورد المموّل" ليتم الخصم من خزينته تلقائياً</p>
                            </div>
                          ) : (
                            <div className="overflow-x-auto max-h-80 overflow-y-auto">
                              <table className="w-full text-right text-[11px] border-collapse">
                                <thead>
                                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-150 font-bold">
                                    <th className="p-2">التاريخ</th>
                                    <th className="p-2">العميل</th>
                                    <th className="p-2 text-center">العيار والوزن</th>
                                    <th className="p-2 text-center">قيمة المشتري</th>
                                    <th className="p-2 text-center">رسوم التحليل</th>
                                    <th className="p-2 text-center text-indigo-700 bg-indigo-50/20">المدفوع من الخزنة</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {stats.linkedPurchases.map(p => (
                                    <tr key={p.id} className="hover:bg-slate-50/60 font-semibold text-slate-750">
                                      <td className="p-2 font-mono whitespace-nowrap">{p.date}</td>
                                      <td className="p-2 font-extrabold text-slate-900">{p.clientName}</td>
                                      <td className="p-2 text-center font-bold">
                                        عيار {p.carat} / {p.weight} جم
                                      </td>
                                      <td className="p-2 text-center font-bold text-amber-700">{p.totalPrice.toLocaleString()} ج.م</td>
                                      <td className="p-2 text-center font-mono text-slate-500">{p.assayFee} ج.م</td>
                                      <td className="p-2 text-center font-extrabold text-indigo-600 bg-indigo-50/30">{p.paidAmount.toLocaleString()} ج.م</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                      </div>

                      {/* Section 3: SPECIAL PURCHASE INTERFACE FOR THE SELECTED SUPPLIER */}
                      <div className="bg-gradient-to-r from-amber-500/5 to-slate-50 border border-slate-200 rounded-3xl p-6 shadow-xs">
                        <div className="border-b border-slate-200 pb-3 mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                          <div>
                            <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                              <Plus className="w-5 h-5 text-amber-500" />
                              <span>واجهة الشراء السريع لحساب المورد: <span className="text-amber-700 underline underline-offset-4">{selectedLedgerSupplier}</span></span>
                            </h4>
                            <p className="text-[10px] text-slate-500 mt-0.5 font-semibold">يقوم بإنشاء عملية شراء ذهب تابعة ماليًا لخزينة هذا المورد مباشرة</p>
                          </div>
                          <span className="text-[10px] bg-slate-900 text-amber-400 py-1 px-3 rounded-full font-bold self-start">
                            رصيد الخزينة المتاح حالياً: {stats.remainingCash.toLocaleString()} ج.م
                          </span>
                        </div>

                        <form onSubmit={(e) => {
                          e.preventDefault();
                          const foundSupplier = suppliers.find(s => s.supplierName.trim().toLowerCase() === selectedLedgerSupplier.trim().toLowerCase());
                          const weightNum = parseFloat(purchaseForm.weight) || 0;
                          const priceNum = parseFloat(purchaseForm.pricePerGram) || 0;
                          const totalPriceNum = parseFloat(purchaseForm.totalPrice) || (weightNum * priceNum);
                          const paidNum = parseFloat(purchaseForm.paidAmount) || 0;
                          const assayFeeNum = parseFloat(purchaseForm.assayFee) || 0;
                          const discountNum = parseFloat(purchaseForm.discount) || 0;
                          const remainingNum = (totalPriceNum + assayFeeNum) - paidNum - discountNum;

                          const newPurchase: PurchaseItem = {
                            id: `purchase_${Date.now()}`,
                            date: purchaseForm.date,
                            clientName: purchaseForm.clientName,
                            weight: weightNum,
                            carat: purchaseForm.carat,
                            pricePerGram: priceNum,
                            totalPrice: totalPriceNum,
                            assayType: purchaseForm.assayType,
                            assayFee: assayFeeNum,
                            paidAmount: paidNum,
                            discount: discountNum,
                            remaining: remainingNum,
                            status: remainingNum > 0 ? 'دفع جزئي' : 'مكتمل',
                            supplierId: foundSupplier ? foundSupplier.id : '',
                            supplierName: selectedLedgerSupplier
                          };

                          setPurchases(prev => [newPurchase, ...prev]);
                          showNotification(`تم تسجيل الشراء بنجاح وخصم المدفوعات والرسوم من خزينة ${selectedLedgerSupplier} وقيد وزن الذهب في رصيده!`);
                          
                          setPurchaseForm({
                            date: new Date().toISOString().split('T')[0],
                            clientName: '',
                            weight: '',
                            carat: '21',
                            pricePerGram: '',
                            totalPrice: '',
                            assayType: 'بلدي',
                            assayFee: '',
                            paidAmount: '',
                            discount: '',
                            remaining: '',
                            status: 'مكتمل',
                            supplierId: '',
                            supplierName: ''
                          });
                        }} className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">تاريخ العملية</label>
                              <input
                                type="date"
                                value={purchaseForm.date}
                                onChange={(e) => setPurchaseForm({ ...purchaseForm, date: e.target.value })}
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">نوع التحليل</label>
                              <select
                                value={purchaseForm.assayType}
                                onChange={(e) => setPurchaseForm({ ...purchaseForm, assayType: e.target.value as 'بلدي' | 'XRF' })}
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none cursor-pointer"
                              >
                                <option value="بلدي">بلدي</option>
                                <option value="XRF">XRF (تحليل دقيق)</option>
                              </select>
                            </div>
                            <div className="md:col-span-2">
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">اسم العميل (البائع للذهب)</label>
                              <input
                                type="text"
                                value={purchaseForm.clientName}
                                onChange={(e) => setPurchaseForm({ ...purchaseForm, clientName: e.target.value })}
                                placeholder="اسم العميل كاملاً..."
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none"
                                required
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">الوزن المشترى (جم)</label>
                              <input
                                type="number"
                                step="any"
                                value={purchaseForm.weight}
                                onChange={(e) => {
                                  const w = e.target.value;
                                  const p = purchaseForm.pricePerGram;
                                  const cal = (parseFloat(w) || 0) * (parseFloat(p) || 0);
                                  setPurchaseForm(prev => ({ ...prev, weight: w, totalPrice: cal > 0 ? String(cal) : '' }));
                                }}
                                placeholder="0.00"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">العيار لذهب غفل</label>
                              <input
                                type="text"
                                value={purchaseForm.carat}
                                onChange={(e) => setPurchaseForm({ ...purchaseForm, carat: e.target.value })}
                                placeholder="مثال: 21"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold' outline-none"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">سعر الجرام (ج.م)</label>
                              <input
                                type="number"
                                step="any"
                                value={purchaseForm.pricePerGram}
                                onChange={(e) => {
                                  const p = e.target.value;
                                  const w = purchaseForm.weight;
                                  const cal = (parseFloat(w) || 0) * (parseFloat(p) || 0);
                                  setPurchaseForm(prev => ({ ...prev, pricePerGram: p, totalPrice: cal > 0 ? String(cal) : '' }));
                                }}
                                placeholder="0.00"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">إجمالي الحساب (ج.م)</label>
                              <input
                                type="number"
                                step="any"
                                value={purchaseForm.totalPrice}
                                onChange={(e) => setPurchaseForm({ ...purchaseForm, totalPrice: e.target.value })}
                                placeholder="يرتفع تلقائياً..."
                                className="w-full px-3 py-2 bg-amber-50/70 border border-amber-200 rounded-xl text-xs font-extrabold text-slate-900 outline-none"
                                required
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-100 p-4 rounded-3xl border border-slate-200/60 mt-3 font-sans">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">رسوم التحليل (ج.م)</label>
                              <input
                                type="number"
                                value={purchaseForm.assayFee}
                                onChange={(e) => setPurchaseForm({ ...purchaseForm, assayFee: e.target.value })}
                                placeholder="0"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-indigo-700 mb-1">المدفوع للعميل (ج.م)</label>
                              <input
                                type="number"
                                value={purchaseForm.paidAmount}
                                onChange={(e) => setPurchaseForm({ ...purchaseForm, paidAmount: e.target.value })}
                                placeholder="0"
                                className="w-full px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-extrabold text-indigo-900 outline-none"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">الخصم المسموح (ج.م)</label>
                              <input
                                type="number"
                                value={purchaseForm.discount}
                                onChange={(e) => setPurchaseForm({ ...purchaseForm, discount: e.target.value })}
                                placeholder="0"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none"
                              />
                            </div>
                            <div className="flex items-end">
                              <button
                                type="submit"
                                className="w-full py-2.5 bg-slate-900 text-amber-400 hover:text-white rounded-xl text-xs font-black hover:bg-slate-800 transition-all flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <CheckCircle className="w-4 h-4 text-amber-500" />
                                <span>تسجيل وشراء لحساب الخزينة ➔</span>
                              </button>
                            </div>
                          </div>
                        </form>
                      </div>

                    </div>
                  );
                })() : (
                  <div className="bg-slate-100/50 p-12 text-center border border-dashed border-slate-300 rounded-2xl font-sans">
                    <Users className="w-12 h-12 text-slate-350 mx-auto mb-2" />
                    <p className="text-xs font-bold text-slate-500">برجاء اختيار المورد من القائمة أعلاه لمشاهدة الميزانية الدقيقة لصفحته خزينته</p>
                  </div>
                )}

              </div>
            )}
          </div>
        )}

        {/* ======================================= */}
        {/* TAB 3: MERCHANTS DIRECTORY REGISTER (التجار) */}
        {/* ======================================= */}
        {activeTab === 'merchants' && (
          <div className="space-y-6 lg:col-span-12 w-full animate-fade-in font-sans">
            
            {/* SUB-TABS SELECTOR */}
            <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMerchantSubTab('all')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${merchantSubTab === 'all' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'}`}
              >
                <Users className="w-4 h-4 text-amber-600" />
                <span>سجل أرصدة وحسابات التجار العام</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMerchantSubTab('ledger');
                  if (!selectedLedgerMerchant && uniqueMerchantNames.length > 0) {
                    setSelectedLedgerMerchant(uniqueMerchantNames[0]);
                  }
                }}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${merchantSubTab === 'ledger' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'}`}
              >
                <Lock className="w-4 h-4 text-amber-600" />
                <span>👤 الخزائن والميزانيات الخاصة لكل تاجر</span>
              </button>
              <button
                type="button"
                onClick={() => setMerchantSubTab('sales')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${merchantSubTab === 'sales' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'}`}
              >
                <TrendingUp className="w-4 h-4 text-amber-600" />
                <span>🛍️ نظام وفواتير البيع الكلي للتجار</span>
              </button>
            </div>

            {/* SUB-TAB 1: ALL MERCHANTS REGISTER & DIRECT CREDIT ENTRY */}
            {merchantSubTab === 'all' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Left Form: Register/Deposit under merchant */}
                <div className="lg:col-span-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200 border-t-4 border-amber-500">
                  <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                    <h2 className="font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-1.5 font-sans">
                      <TrendingUp className="w-5 h-5 text-amber-500 animate-pulse" />
                      <span>{editingId ? 'تعديل المعاملة للمستفيد' : 'سجل حركة كاش/ذهب لتاجر'}</span>
                    </h2>
                    {editingId && (
                      <button 
                        onClick={resetMerchantForm}
                        className="p-1 px-2 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer font-sans"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>إلغاء</span>
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleMerchantSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans">تاريخ المعاملة</label>
                      <input
                        type="date"
                        value={merchantForm.date}
                        onChange={(e) => setMerchantForm({ ...merchantForm, date: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs font-bold focus:ring-1 focus:ring-amber-500 outline-none font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans">اسم التاجر</label>
                      <input
                        type="text"
                        value={merchantForm.merchantName}
                        onChange={(e) => setMerchantForm({ ...merchantForm, merchantName: e.target.value })}
                        placeholder="اكتب اسم صائغ أو محل تجارة الذهب..."
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-amber-500 outline-none font-bold font-sans"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans">توريد كاش للخزنة (ج.م)</label>
                        <input
                          type="number"
                          step="any"
                          value={merchantForm.value}
                          onChange={(e) => setMerchantForm({ ...merchantForm, value: e.target.value })}
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:ring-1 focus:ring-amber-500 outline-none font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans">توريد ذهب كسر (جرام)</label>
                        <input
                          type="number"
                          step="any"
                          value={merchantForm.weight}
                          onChange={(e) => setMerchantForm({ ...merchantForm, weight: e.target.value })}
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-800 focus:ring-1 focus:ring-amber-500 outline-none font-mono"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 bg-slate-900 border border-slate-850 text-amber-400 hover:text-white rounded-xl text-xs font-black hover:bg-slate-800 transition-transform active:scale-98 flex items-center justify-center gap-1.5 mt-2 cursor-pointer font-sans"
                    >
                      <Plus className="w-4 h-4 text-amber-500" />
                      <span>{editingId ? 'حفظ تعديل التاجر' : 'إدراج حركة التمويل العادية بالخزينة'}</span>
                    </button>
                  </form>
                </div>

                {/* Right Panel: List of Merchants with Accounts overview */}
                <div className="lg:col-span-8 bg-white rounded-2xl shadow-xs border border-slate-250 overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50/50 gap-2">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-855 font-sans">سجل الدفعات والتوريدات المبادلة للتجار</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-sans">
                        العدد الحالي: {filteredMerchants.length} تاجر من أصل {merchants.length}
                      </p>
                    </div>
                    <div className="p-1.5 px-3 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-900 text-[11px] font-black font-mono">
                      إجمالي المبالغ المدفوعة والمستودعة المحددة: {totalMerchantsValue.toLocaleString()} ج.م
                    </div>
                  </div>

                  {filteredMerchants.length === 0 ? (
                    <div className="p-12 text-center">
                      <TrendingUp className="w-12 h-12 text-slate-350 mx-auto mb-3" />
                      <p className="text-xs font-bold text-slate-600 font-sans">لا يوجد حركات أو تجار مطابقين للبحث حالياً</p>
                      <button onClick={loadDefaultMockData} className="mt-2 text-amber-600 text-xs font-bold hover:underline cursor-pointer font-sans">
                        تحميل عينات افتراضية
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs text-slate-700">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold">
                            <th className="p-3.5 text-right font-sans">م</th>
                            <th className="p-3.5 text-right font-sans">التاريخ</th>
                            <th className="p-3.5 text-right font-sans">اسم التاجر المستفيد</th>
                            <th className="p-3.5 text-center font-sans">الذهب الكسر المودع</th>
                            <th className="p-3.5 text-center font-sans">القيمة المالية والمدفوعات</th>
                            <th className="p-3.5 text-center font-sans">الإجراءات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredMerchants.map((item, index) => (
                            <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="p-3.5 text-slate-455 font-mono">{index + 1}</td>
                              <td className="p-3.5 font-semibold text-slate-600 font-sans">{item.date}</td>
                              <td className="p-3.5">
                                <span className="font-extrabold text-slate-900 block font-sans">{item.merchantName}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedLedgerMerchant(item.merchantName);
                                    setMerchantSubTab('ledger');
                                  }}
                                  className="text-[10px] text-indigo-700 font-bold hover:underline mt-1 cursor-pointer block text-right font-sans font-sans"
                                >
                                  💼 الخزنة المالية والذهبية وعقد الصفقات ➔
                                </button>
                              </td>
                              <td className="p-3.5 text-center font-bold font-sans">
                                <span className="px-1.5 py-0.5 bg-amber-50 text-amber-850 rounded font-mono text-[10px] border border-amber-100">
                                  {item.weight} جرام
                                </span>
                              </td>
                              <td className="p-3.5 text-center font-black text-slate-850 bg-slate-50/40 font-mono">
                                {item.value.toLocaleString()} ج.م
                              </td>
                              <td className="p-3.5 text-center">
                                <div className="flex justify-center gap-1.5">
                                  <button 
                                    onClick={() => loadEditMerchant(item)}
                                    className="p-1 px-1.5 bg-slate-50 hover:bg-amber-100 hover:text-amber-955 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                    title="تعديل بيانات التاجر"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button 
                                    onClick={() => handleDeleteMerchant(item.id)}
                                    className="p-1 px-1.5 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                    title="حذف"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-100/60 font-black text-slate-900 border-t border-slate-200">
                            <td className="p-3.5 font-sans" colSpan={3}>إجمالي الصفحة الحالية للتجار:</td>
                            <td className="p-3.5 text-center text-amber-805 font-mono">{totalMerchantsWeight} جرام</td>
                            <td className="p-3.5 text-center text-slate-950 bg-amber-500/10 font-bold font-mono" colSpan={2}>{totalMerchantsValue.toLocaleString()} ج.م</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* SUB-TAB 2: INDIVIDUAL MERCHANT TREASURY & INLINE SALE BILLING */}
            {merchantSubTab === 'ledger' && (
              <div className="space-y-6">
                
                {/* Dropdown Selection */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <label className="block text-xs font-black text-slate-800 mb-2 font-sans">اختر اسم التاجر لفتح خزينته المالية والذهبية المستقلة:</label>
                  <select
                    value={selectedLedgerMerchant}
                    onChange={(e) => setSelectedLedgerMerchant(e.target.value)}
                    className="w-full sm:w-1/2 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-800 outline-none cursor-pointer font-sans"
                  >
                    {uniqueMerchantNames.length === 0 ? (
                      <option value="">-- لم يتم تسجيل أي تاجر بالدفتر بعد --</option>
                    ) : (
                      uniqueMerchantNames.map(name => (
                        <option key={name} value={name}>{name}</option>
                      ))
                    )}
                  </select>
                </div>

                {selectedLedgerMerchant ? (() => {
                  const stats = getMerchantStats(selectedLedgerMerchant);
                  return (
                    <div className="space-y-6">
                      
                      {/* BENTO GRID: FINANCIAL & GOLD TREASURIES */}
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-fade-in">
                        
                        {/* Box 1: Cash Debt status */}
                        <div className={`p-5 rounded-2xl border ${stats.netCashDebt > 0 ? 'bg-red-50 border-red-200 text-red-950' : 'bg-emerald-50 border-emerald-250 text-emerald-955'}`}>
                          <span className="text-[10px] font-bold block mb-1 font-sans">💵 الخزينة المالية للتاجر (الكاش المالي)</span>
                          <div className="text-sm font-black mt-1 font-sans">
                            {stats.netCashDebt > 0 ? (
                              <span className="text-red-700 block text-lg font-black font-mono">
                                📈 مديونية للتاجر علينا: {stats.netCashDebt.toLocaleString()} ج.م
                              </span>
                            ) : (
                              <span className="text-emerald-700 block text-lg font-black font-mono">
                                📥 رصيد فائض كاش للتاجر: {Math.abs(stats.netCashDebt).toLocaleString()} ج.م
                              </span>
                            )}
                          </div>
                          <p className="text-[9px] mt-2 leading-relaxed opacity-80 font-semibold font-sans">
                            قيمة مشتريات الذهب منّا: {stats.totalSoldValue.toLocaleString()} ج.م <br />
                            إجمالي المدفوعات المستلمة منه: {(stats.totalGeneralCash + stats.totalReceivedCashFromSales).toLocaleString()} ج.م
                          </p>
                        </div>

                        {/* Box 2: Gold Debt status */}
                        <div className={`p-5 rounded-2xl border ${stats.netGoldDebt > 0 ? 'bg-red-50 border-red-250 text-red-955' : 'bg-amber-50 border-amber-200 text-amber-950'}`}>
                          <span className="text-[10px] font-bold block mb-1 font-sans">⚖️ ميزان الذهب الكسر المكسور</span>
                          <div className="text-sm font-black mt-1 font-sans">
                            {stats.netGoldDebt > 0 ? (
                              <span className="text-red-700 block text-lg font-black font-mono">
                                ⚖️ مطلوب ذهب كسر منه: {stats.netGoldDebt.toFixed(2)} جرام
                              </span>
                            ) : (
                              <span className="text-amber-800 block text-lg font-black font-mono">
                                📥 له رصيد كسر مخزن: {Math.abs(stats.netGoldDebt).toFixed(2)} جرام
                              </span>
                            )}
                          </div>
                          <p className="text-[9px] mt-2 leading-relaxed opacity-80 font-semibold font-sans">
                            إجمالي ما بعناه له: {stats.totalSoldGold.toFixed(2)} غرام <br />
                            إجمالي الكسر المورد من قبله: {(stats.totalGeneralGold + stats.totalReceivedGoldFromSales).toFixed(2)} غرام
                          </p>
                        </div>

                        {/* Box 3: Total Sales Invoices to him */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xxs">
                          <span className="text-[10px] font-bold text-slate-500 block mb-1 font-sans">🛍️ فواتير المبيعات الصادرة</span>
                          <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight font-mono">
                            {stats.linkedSales.length} فاتورة مفلترة
                          </div>
                          <p className="text-[9px] text-slate-400 mt-1.5 leading-relaxed font-semibold font-sans">
                            قيمة المبيعات الكلية: {stats.totalSoldValue.toLocaleString()} ج.م بوزن {stats.totalSoldGold.toFixed(2)} جرام
                          </p>
                        </div>

                        {/* Box 4: Direct General deposits info */}
                        <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-xxs font-sans">
                          <span className="text-[10px] font-bold text-slate-400 block mb-1 font-sans">📥 الودائع والتوريدات المودوعة بالخزينة</span>
                          <div className="text-base sm:text-lg font-black font-mono text-amber-400">
                            {stats.totalGeneralCash.toLocaleString()} ج.م
                          </div>
                          <p className="text-[9px] text-slate-350 mt-1.5 leading-relaxed font-sans">
                            مستودعات الذهب اليدوية المستقرة: {stats.totalGeneralGold.toFixed(2)} جرام كسر
                          </p>
                        </div>

                      </div>

                      {/* INLINE FORM: SALES ACTION BILLING FOR THIS MERCHANT */}
                      <div className="bg-gradient-to-r from-amber-500/5 to-slate-100 rounded-3xl p-6 border border-slate-200 shadow-xs">
                        <div className="border-b border-slate-200 pb-3 mb-4">
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2 font-sans font-bold">
                            <Plus className="w-5 h-5 text-amber-500 animate-bounce" />
                            <span>إنشاء فاتورة بيع جديدة وحفظها لحساب التاجر: <span className="text-amber-800 underline underline-offset-4">{selectedLedgerMerchant}</span></span>
                          </h4>
                          <p className="text-[10px] text-slate-500 mt-0.5 font-bold font-sans">تسجيل مبيعات ذهب (مجوهرات أو سبائك) للتاجر مع تحديد المدفوع نقداً والذهب الكسر المستلم كحركة سداد بالخزنتين</p>
                        </div>

                        <form onSubmit={(e) => {
                          saleForm.merchantName = selectedLedgerMerchant;
                          handleSaleSubmit(e);
                        }} className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans">تاريخ الفاتورة</label>
                              <input
                                type="date"
                                value={saleForm.date}
                                onChange={(e) => setSaleForm({ ...saleForm, date: e.target.value })}
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none font-mono"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans font-sans">العيار للذهب المباع</label>
                              <select
                                value={saleForm.carat}
                                onChange={(e) => setSaleForm({ ...saleForm, carat: e.target.value })}
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-extrabold outline-none cursor-pointer font-sans"
                              >
                                <option value="24">عيار 24</option>
                                <option value="22">عيار 22</option>
                                <option value="21">عيار 21</option>
                                <option value="18">عيار 18</option>
                                <option value="14">عيار 14</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans">الوزن المباع (جرام)</label>
                              <input
                                type="number"
                                step="any"
                                value={saleForm.weight}
                                onChange={(e) => updateSaleCalculations({ weight: e.target.value })}
                                placeholder="0.00"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none font-mono"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans">سعر الجرام المتفق عليه (ج.م)</label>
                              <input
                                type="number"
                                step="any"
                                value={saleForm.pricePerGram}
                                onChange={(e) => updateSaleCalculations({ pricePerGram: e.target.value })}
                                placeholder="0"
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-900 outline-none font-mono"
                                required
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xxs">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1 font-sans">قيمة الإجمالي للفاتورة</label>
                              <input
                                type="number"
                                step="any"
                                value={saleForm.totalPrice}
                                onChange={(e) => updateSaleCalculations({ totalPrice: e.target.value })}
                                placeholder="يرتفع تلقائياً..."
                                className="w-full px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-xs font-black text-slate-950 font-mono"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-indigo-700 mb-1 font-sans">المدفوع نقداً الآن (ج.م)</label>
                              <input
                                type="number"
                                step="any"
                                value={saleForm.receivedCash}
                                onChange={(e) => setSaleForm({ ...saleForm, receivedCash: e.target.value })}
                                placeholder="0"
                                className="w-full px-3 py-2 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-black text-indigo-950 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-orange-700 mb-1 font-sans">سداد بذهب كسر مستلم (جرام)</label>
                              <input
                                type="number"
                                step="any"
                                value={saleForm.receivedGold}
                                onChange={(e) => setSaleForm({ ...saleForm, receivedGold: e.target.value })}
                                placeholder="0.00"
                                className="w-full px-3 py-2 bg-amber-50 border border-amber-250 rounded-xl text-xs font-black text-amber-955 font-mono"
                              />
                            </div>
                            <div className="flex items-end">
                              <button
                                type="submit"
                                className="w-full py-2.5 bg-slate-900 text-amber-400 hover:text-white rounded-xl text-xs font-black hover:bg-slate-800 transition-all flex items-center justify-center gap-1 cursor-pointer font-sans"
                              >
                                <CheckCircle className="w-4 h-4 text-amber-500" />
                                <span>إصدار فاتورة البيع والخصم ➔</span>
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1 font-sans font-sans">ملاحظات الفاتورة</label>
                            <input
                              type="text"
                              value={saleForm.notes}
                              onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })}
                              placeholder="اكتب تفاصيل المجوهرات، نسبة السداد، إلخ..."
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none font-semibold font-sans"
                            />
                          </div>
                        </form>
                      </div>

                      {/* INDIVIDUAL LEDGER RECOLLECTION */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-4">
                        
                        {/* Section A: Direct Deposits/Credits */}
                        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xxs">
                          <div className="p-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
                            <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5 font-sans">
                              <Calendar className="w-4 h-4 text-emerald-500" />
                              <span>عمليات توريد كاش و كسر مستقلة</span>
                            </h4>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-805 font-bold rounded-full text-[9px] font-mono">
                              {stats.generalEntries.length} إيداع
                            </span>
                          </div>

                          {stats.generalEntries.length === 0 ? (
                            <div className="p-8 text-center text-slate-400 text-xs font-bold leading-normal font-sans">
                              لا توجد عمليات توريد أو دفع كاش وكسر خارج الفواتير. سجل حركة جديدة من صفحة "سجل الحسابات" لبدء الإيداع.
                            </div>
                          ) : (
                            <div className="overflow-x-auto max-h-72 overflow-y-auto">
                              <table className="w-full text-right text-[11px]">
                                <thead>
                                  <tr className="bg-slate-100 text-slate-500 border-b border-slate-200 font-black">
                                    <th className="p-2 font-sans">التاريخ</th>
                                    <th className="p-2 text-center font-sans">الذهب المورد</th>
                                    <th className="p-2 text-center text-emerald-705 font-sans">الكاش المستودع</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                                  {stats.generalEntries.map(e => (
                                    <tr key={e.id} className="hover:bg-slate-50/40 text-[10px]">
                                      <td className="p-2 font-mono whitespace-nowrap">{e.date}</td>
                                      <td className="p-2 text-center text-amber-700 font-black font-mono">{e.weight} جم</td>
                                      <td className="p-2 text-center text-emerald-600 font-black font-mono">{e.value.toLocaleString()} ج.م</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        {/* Section B: Previous Sales Bills */}
                        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xxs">
                          <div className="p-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
                            <h4 className="text-xs font-black text-slate-850 flex items-center gap-1.5 font-sans">
                              <TrendingUp className="w-4 h-4 text-amber-500" />
                              <span>حركات ومبيعات الذهب المسجلة للتاجر ({selectedLedgerMerchant})</span>
                            </h4>
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-900 font-bold rounded-full text-[9px] font-mono">
                              {stats.linkedSales.length} فاتورة
                            </span>
                          </div>

                          {stats.linkedSales.length === 0 ? (
                            <div className="p-12 text-center">
                              <Coins className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                              <p className="text-xs font-black text-slate-500 font-sans">لا يوجد فواتير مبيعات سابقة لهذا التاجر</p>
                              <p className="text-[10px] text-slate-455 mt-1 leading-relaxed font-semibold font-sans font-sans">استخدم النموذج ذو الحساب السريع أعلاه لإصدار وحفظ فاتورة بيع جديدة فوراً</p>
                            </div>
                          ) : (
                            <div className="overflow-x-auto max-h-72 overflow-y-auto">
                              <table className="w-full text-right text-[11px] border-collapse animate-fade-in">
                                <thead>
                                  <tr className="bg-slate-100 text-slate-500 border-b border-slate-200 font-bold">
                                    <th className="p-2 text-right font-sans">م</th>
                                    <th className="p-2 font-sans">التاريخ</th>
                                    <th className="p-2 text-center font-sans">العيار / الوزن</th>
                                    <th className="p-2 text-center font-sans">قيمة الفاتورة</th>
                                    <th className="p-2 text-center text-indigo-700 font-sans">المدفوع كاش</th>
                                    <th className="p-2 text-center text-orange-700 font-sans">مسدد بذهب</th>
                                    <th className="p-2 text-center font-sans">الإجراءات</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                                  {stats.linkedSales.map((s, idx) => (
                                    <tr key={s.id} className="hover:bg-slate-50/40 text-[10px]">
                                      <td className="p-2 text-slate-450 font-mono">{idx + 1}</td>
                                      <td className="p-2 font-mono whitespace-nowrap">{s.date}</td>
                                      <td className="p-2 text-center font-bold">عيار {s.carat} / {s.weight} جم</td>
                                      <td className="p-2 text-center text-slate-900 font-black font-mono">{s.totalPrice.toLocaleString()} ج.م</td>
                                      <td className="p-2 text-center text-indigo-600 bg-indigo-50/20 font-black font-mono">{s.receivedCash.toLocaleString()} ج.م</td>
                                      <td className="p-2 text-center text-amber-700 bg-amber-50/20 font-black font-mono">{s.receivedGold} جم كسر</td>
                                      <td className="p-2 text-center">
                                        <button
                                          onClick={() => handleDeleteSale(s.id)}
                                          className="p-1 text-rose-600 bg-rose-50 rounded hover:bg-rose-100 transition-colors pointer-events-auto cursor-pointer"
                                          title="حذف الفاتورة"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                      </div>

                    </div>
                  );
                })() : (
                  <div className="bg-slate-50 p-12 text-center border border-dashed border-slate-300 rounded-2xl">
                    <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-black text-slate-500 font-sans">برجاء اختيار اسم التاجر من القائمة أعلاه لعرض خزائنه المالية والذهبية وتتبع فواتيره الدقيقة</p>
                  </div>
                )}

              </div>
            )}

            {/* SUB-TAB 3: COMPLETE SALES/BILLING INVOICING SYSTEM LIST */}
            {merchantSubTab === 'sales' && (() => {
              const globalSalesWeight = sales.reduce((sum, s) => sum + s.weight, 0);
              const globalSalesValue = sales.reduce((sum, s) => sum + s.totalPrice, 0);
              const globalSalesReceivedCash = sales.reduce((sum, s) => sum + s.receivedCash, 0);
              const globalSalesReceivedGold = sales.reduce((sum, s) => sum + s.receivedGold, 0);

              const filteredSales = sales.filter(s => {
                const matchesSearch = s.merchantName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                     (s.notes && s.notes.toLowerCase().includes(searchQuery.toLowerCase()));
                const matchesCarat = caratFilter === 'الكل' || s.carat === caratFilter;
                return matchesSearch && matchesCarat;
              });

              return (
                <div className="space-y-6">
                  
                  {/* Global Sales KPI Indicators */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 animate-fade-in">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xxs">
                      <span className="text-[10px] font-bold text-slate-500 block mb-1 font-sans">⚖️ وزن الذهب الكلي المباع</span>
                      <div className="text-base sm:text-lg font-black text-amber-600 tracking-tight font-mono">
                        {globalSalesWeight.toFixed(2)} جرام
                      </div>
                      <p className="text-[9px] text-slate-400 mt-1 font-semibold font-sans">مجموع أوزان فواتير المبيعات للتجار</p>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xxs">
                      <span className="text-[10px] font-bold text-slate-500 block mb-1 font-sans">💵 قيمة المبيعات الإجمالية</span>
                      <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight font-mono">
                        {globalSalesValue.toLocaleString()} ج.م
                      </div>
                      <p className="text-[9px] text-slate-400 mt-1 font-semibold font-sans">إجمالي المبالغ المطلوبة بالدفتر</p>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xxs">
                      <span className="text-[10px] font-bold text-slate-500 block mb-1 font-sans font-sans">📥 السيولة المستلمة من המביعات</span>
                      <div className="text-base sm:text-lg font-black text-emerald-600 tracking-tight font-mono">
                        {globalSalesReceivedCash.toLocaleString()} ج.م
                      </div>
                      <p className="text-[9px] text-slate-400 mt-1 font-semibold font-sans font-sans">إجمالي الكاش النقدي المسدد</p>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xxs">
                      <span className="text-[10px] font-bold text-slate-500 block mb-1 font-sans">🌾 الذهب الغفل / الكسر المستلم</span>
                      <div className="text-base sm:text-lg font-black text-indigo-600 tracking-tight font-mono">
                        {globalSalesReceivedGold.toFixed(2)} جرام
                      </div>
                      <p className="text-[9px] text-slate-405 mt-1 font-semibold font-sans">مجموع الذهب الكسر المسدد كدفعة</p>
                    </div>
                  </div>

                  {/* Table List of Sales */}
                  <div className="bg-white rounded-2xl shadow-xs border border-slate-250 overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center bg-slate-50/50 gap-2">
                      <div>
                        <h3 className="font-extrabold text-sm text-slate-855 font-sans font-sans">جدول الفواتير ونظام المبيعات للتاجر</h3>
                        <p className="text-[11px] text-slate-500 mt-0.5 font-sans">
                          العدد الحالي: {filteredSales.length} فاتورة من أصل {sales.length}
                        </p>
                      </div>
                      <div className="flex gap-2 font-sans">
                        <select
                          value={caratFilter}
                          onChange={(e) => setCaratFilter(e.target.value)}
                          className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold outline-none cursor-pointer"
                        >
                          <option value="الكل">كل العيارات</option>
                          <option value="24">عيار 24</option>
                          <option value="21">عيار 21</option>
                          <option value="18">عيار 18</option>
                        </select>
                      </div>
                    </div>

                    {filteredSales.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 font-bold text-xs font-sans">
                        لا توجد أي فواتير مبيعات مطابقة لمعايير التصفية والبحث حالياً.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead>
                            <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold">
                              <th className="p-3.5 font-sans">م</th>
                              <th className="p-3.5 font-sans">التاريخ</th>
                              <th className="p-3.5 font-sans">اسم التاجر</th>
                              <th className="p-3.5 text-center font-sans">العيار / الوزن المباع</th>
                              <th className="p-3.5 text-center font-sans font-sans">سعر الجرام</th>
                              <th className="p-3.5 text-center bg-slate-50 font-sans">قيمة الفاتورة</th>
                              <th className="p-3.5 text-center text-emerald-800 font-sans">السيولة المستلمة</th>
                              <th className="p-3.5 text-center text-indigo-800 font-sans">كسر الذهب المستلم</th>
                              <th className="p-3.5 font-sans animate-fade-in">ملاحظات</th>
                              <th className="p-3.5 text-center font-sans">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {filteredSales.map((item, idx) => (
                              <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="p-3.5 text-slate-405 font-mono">{idx + 1}</td>
                                <td className="p-3.5 font-mono text-slate-600">{item.date}</td>
                                <td className="p-3.5">
                                  <span className="font-extrabold text-slate-900 block font-sans">{item.merchantName}</span>
                                </td>
                                <td className="p-3.5 text-center font-bold font-sans">
                                  عيار {item.carat} / {item.weight} جم
                                </td>
                                <td className="p-3.5 text-center font-mono">{item.pricePerGram.toLocaleString()} ج.م</td>
                                <td className="p-3.5 text-center font-black text-slate-900 bg-slate-50/50 font-mono">
                                  {item.totalPrice.toLocaleString()} ج.م
                                </td>
                                <td className="p-3.5 text-center text-emerald-700 font-extrabold font-mono">
                                  {item.receivedCash.toLocaleString()} ج.م
                                </td>
                                <td className="p-3.5 text-center text-slate-900 font-bold font-mono">
                                  {item.receivedGold || 0} جرام
                                </td>
                                <td className="p-3.5 text-slate-500 max-w-xs truncate font-semibold font-sans">{item.notes || '-'}</td>
                                <td className="p-3.5 text-center">
                                  <div className="flex justify-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        loadEditSale(item);
                                        setSelectedLedgerMerchant(item.merchantName);
                                        setMerchantSubTab('ledger');
                                        window.scrollTo({ top: 380, behavior: 'smooth' });
                                      }}
                                      className="p-1 text-slate-600 bg-slate-50 rounded hover:bg-amber-50 hover:text-amber-850 cursor-pointer"
                                      title="تعديل الفاتورة"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSale(item.id)}
                                      className="p-1 text-rose-600 bg-rose-50 rounded hover:bg-rose-100 cursor-pointer"
                                      title="حذف الفاتورة"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                </div>
              );
            })()}

          </div>
        )}

        {/* ======================================= */}
        {/* TAB 5: FACTORIES SYSTEM (المصانع والخزائن الخاصة) */}
        {/* ======================================= */}
        {activeTab === 'factories' && (
          <div className="space-y-6 lg:col-span-12 w-full animate-fade-in font-sans">
            
            {/* SUB-TABS SELECTOR */}
            <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFactorySubTab('sales')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${factorySubTab === 'sales' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'}`}
              >
                <Scale className="w-4 h-4 text-amber-600" />
                <span>سجل مبيعات المصانع والتوريد الفني</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFactorySubTab('ledger');
                  if (!selectedLedgerFactory && uniqueFactoryNames.length > 0) {
                    setSelectedLedgerFactory(uniqueFactoryNames[0]);
                  }
                }}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${factorySubTab === 'ledger' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'}`}
              >
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>👤 خزائن ميزانيات المصانع الخاصة والمستقلة</span>
              </button>
            </div>

            {/* SUB-TAB 1: FACTORY SALES REGISTER & INPUT */}
            {factorySubTab === 'sales' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Right Form: Register Sale to Factory */}
                <div className="lg:col-span-4 bg-white p-6 rounded-2xl shadow-xs border border-slate-200 border-t-4 border-amber-500">
                  <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                    <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                      <Scale className="w-5 h-5 text-amber-500" />
                      {editingFactorySaleId ? 'تعديل فاتورة بيع مصنع' : 'تسجيل مبيعات ذهب للمصنع'}
                    </h3>
                    {editingFactorySaleId && (
                      <button onClick={resetFactoryForm} className="text-xs text-rose-500 font-bold hover:underline">
                        إلغاء التعديل
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleFactorySaleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">تاريخ الفاتورة</label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                        <input
                          type="date"
                          value={factoryForm.date}
                          onChange={e => setFactoryForm(prev => ({ ...prev, date: e.target.value }))}
                          className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2 px-3 pr-9 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-amber-500 focus:bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">اسم المصنع المستلم</label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          list="factories-datalist"
                          value={factoryForm.factoryName}
                          onChange={e => setFactoryForm(prev => ({ ...prev, factoryName: e.target.value }))}
                          placeholder="مثال: مصنع الأمل سويس جولد"
                          className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-amber-500 focus:bg-white"
                        />
                        <datalist id="factories-datalist">
                          {uniqueFactoryNames.map(f => (
                            <option key={f} value={f} />
                          ))}
                        </datalist>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">الوزن المسلم (جرام)</label>
                        <input
                          type="number"
                          step="any"
                          required
                          value={factoryForm.weight}
                          onChange={e => {
                            const val = e.target.value;
                            setFactoryForm(prev => {
                              const updated = { ...prev, weight: val };
                              const weightNum = parseFloat(val) || 0;
                              const priceNum = parseFloat(updated.pricePerGram) || 0;
                              return { ...updated, totalPrice: String(Number((weightNum * priceNum).toFixed(2))) };
                            });
                          }}
                          placeholder="0.00"
                          className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-amber-500 focus:bg-white text-left"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">العيار بالسهم (من 1000)</label>
                        <input
                          type="number"
                          step="any"
                          required
                          value={factoryForm.caliberShare}
                          onChange={e => setFactoryForm(prev => ({ ...prev, caliberShare: e.target.value }))}
                          placeholder="999.9"
                          className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-amber-500 focus:bg-white text-left"
                        />
                      </div>
                    </div>

                    {/* Caliber presets wrapper */}
                    <div>
                      <span className="block text-[9px] font-bold text-slate-400 mb-1.5">محدد العيارات المسبقة بالسهم:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: 'سهم 999.9 (بندقي خالص)', val: '999.9' },
                          { label: 'سهم 875 (عيار 21)', val: '875' },
                          { label: 'سهم 750 (عيار 18)', val: '750' },
                          { label: 'سهم 1000 (ذهب مصفى كلي)', val: '1000' }
                        ].map(preset => (
                          <button
                            key={preset.val}
                            type="button"
                            onClick={() => setFactoryForm(prev => ({ ...prev, caliberShare: preset.val }))}
                            className={`px-2 py-1 rounded-md text-[9px] font-extrabold border transition-all cursor-pointer ${factoryForm.caliberShare === preset.val ? 'bg-amber-100 border-amber-400 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">سعر الجرام (ج.م)</label>
                        <input
                          type="number"
                          step="any"
                          required
                          value={factoryForm.pricePerGram}
                          onChange={e => {
                            const val = e.target.value;
                            setFactoryForm(prev => {
                              const updated = { ...prev, pricePerGram: val };
                              const priceNum = parseFloat(val) || 0;
                              const weightNum = parseFloat(updated.weight) || 0;
                              return { ...updated, totalPrice: String(Number((weightNum * priceNum).toFixed(2))) };
                            });
                          }}
                          placeholder="مثال: 3650"
                          className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-amber-500 focus:bg-white text-left"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">السعر الإجمالي المالي</label>
                        <input
                          type="number"
                          step="any"
                          value={factoryForm.totalPrice}
                          onChange={e => setFactoryForm(prev => ({ ...prev, totalPrice: e.target.value }))}
                          placeholder="تلقائي الضرب والصب"
                          className="w-full bg-amber-50 border border-amber-200 rounded-xl py-2 px-3 text-xs font-extrabold text-amber-900 focus:outline-hidden focus:border-amber-500 focus:bg-white text-left"
                        />
                      </div>
                    </div>

                    {/* Pure gold calculation badge */}
                    {parseFloat(factoryForm.weight) > 0 && parseFloat(factoryForm.caliberShare) > 0 && (
                      <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-emerald-800 text-[11px] font-black leading-relaxed">
                        ⚡ وزن الذهب الصافي المحسوب (عيار 1000):
                        <span className="block text-[13px] text-emerald-950 font-black mt-1">
                          {((parseFloat(factoryForm.weight) * parseFloat(factoryForm.caliberShare)) / 1000).toFixed(4)} جرام ذهب صافي خالص
                        </span>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">بيانات أو ملاحظات إضافية</label>
                      <textarea
                        value={factoryForm.notes}
                        onChange={e => setFactoryForm(prev => ({ ...prev, notes: e.target.value }))}
                        placeholder="اكتب أي ملاحظة فنية متعلقة بالفاتورة هنا..."
                        rows={2}
                        className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-amber-500 focus:bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-slate-900 text-white hover:bg-slate-950 active:bg-black font-extrabold text-xs py-3 rounded-xl transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4 text-amber-500" />
                      <span>{editingFactorySaleId ? 'حفظ وتحديث التغييرات' : 'تسجيل وترحيل فاتورة بيع المصنع'}</span>
                    </button>
                  </form>
                </div>

                {/* Left Table: Factory Sales list */}
                <div className="lg:col-span-8 space-y-4">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="bg-slate-50 px-5 py-4 border-b border-slate-150 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Scale className="w-4 h-4 text-amber-500" />
                        <h4 className="font-extrabold text-xs sm:text-sm text-slate-800">بيان وجدول مبيعات الذهب للمصانع المسجلة سلفاً</h4>
                      </div>
                      <span className="text-[10px] bg-slate-200 text-slate-800 px-2.5 py-1 rounded-full font-bold">
                        العدد الإجمالي: {filteredFactorySales.length} فاتورة
                      </span>
                    </div>

                    {filteredFactorySales.length === 0 ? (
                      <div className="p-12 text-center text-slate-400">
                        <Scale className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <span className="block text-xs font-bold">لا يوجد فواتير مبيعات مصانع مطابقة لبحثك المحاسبي الحالي</span>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-right border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 text-slate-500 font-extrabold border-b border-slate-150">
                              <th className="py-3.5 px-4">م</th>
                              <th className="py-3.5 px-4 text-center">التاريخ</th>
                              <th className="py-3.5 px-4">اسم المصنع المستلم</th>
                              <th className="py-3.5 px-4 text-left">الوزن (جرام)</th>
                              <th className="py-3.5 px-4 text-center">عيار السهم</th>
                              <th className="py-3.5 px-4 text-left">الصافي (غ)</th>
                              <th className="py-3.5 px-4 text-left">سعر الجرام</th>
                              <th className="py-3.5 px-4 text-left">الإجمالي</th>
                              <th className="py-3.5 px-4 text-center">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-150 font-bold text-slate-700">
                            {filteredFactorySales.map((item, idx) => (
                              <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3 px-4 text-slate-400 font-mono text-[10px]">{idx + 1}</td>
                                <td className="py-3 px-4 text-center font-mono text-slate-500 whitespace-nowrap">{item.date}</td>
                                <td className="py-3 px-4 text-slate-900 font-extrabold">{item.factoryName}</td>
                                <td className="py-3 px-4 text-left font-mono">{item.weight.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                <td className="py-3 px-4 text-center">
                                  <span className="p-1 px-1.5 bg-slate-100 text-slate-800 rounded font-mono text-[11px]">{item.caliberShare}</span>
                                </td>
                                <td className="py-3 px-4 text-left font-mono text-emerald-700">{item.fineGoldWeight.toLocaleString(undefined, { minimumFractionDigits: 3 })}</td>
                                <td className="py-3 px-4 text-left font-mono text-slate-500">{item.pricePerGram.toLocaleString()} ج.م</td>
                                <td className="py-3 px-4 text-left font-mono text-slate-900 font-extrabold">{(item.totalPrice).toLocaleString()} ج.م</td>
                                <td className="py-3 px-4 text-center whitespace-nowrap">
                                  <div className="flex gap-2 justify-center">
                                    <button
                                      onClick={() => loadEditFactorySale(item)}
                                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                                      title="تعديل الفاتورة"
                                    >
                                      <Edit3 className="w-3.5 h-3.5 text-blue-500" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteFactorySale(item.id)}
                                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                                      title="حذف الفاتورة"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* SUB-TAB 2: FACTORIES PRIVATE TREASURY & SAFE */}
            {factorySubTab === 'ledger' && (
              <div className="space-y-6">
                
                {/* Factory selector card */}
                <div className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200">
                  <label className="block text-[11px] font-bold text-slate-550 mb-2">👤 اختر الخزنة والعهدة الخاصة بالمصنع المراد فحصه ومتابعته:</label>
                  <div className="flex flex-wrap gap-2">
                    {uniqueFactoryNames.length === 0 ? (
                      <span className="text-xs text-slate-400">لا يوجد مصانع مسجلة بالصندوق حالياً لتفقد خزنتها الخاصة</span>
                    ) : (
                      uniqueFactoryNames.map(fName => {
                        const stats = getFactoryStats(fName);
                        const isSelected = selectedLedgerFactory === fName;
                        return (
                          <button
                            key={fName}
                            type="button"
                            onClick={() => setSelectedLedgerFactory(fName)}
                            className={`px-4 py-3 rounded-xl text-xs font-extrabold border transition-all cursor-pointer flex flex-col items-start gap-1 ${isSelected ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}
                          >
                            <span>{fName}</span>
                            <span className={`text-[10px] ${isSelected ? 'text-amber-400 font-bold' : 'text-emerald-700 font-extrabold'}`}>
                              الصافي: {stats.netGoldDebt.toFixed(2)} جرام ذهب | {stats.netCashDebt.toLocaleString()} ج.م
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {selectedLedgerFactory ? (
                  (() => {
                    const stats = getFactoryStats(selectedLedgerFactory);
                    return (
                      <div className="space-y-6">
                        
                        {/* Premium bento-grid stats for selected factory */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          
                          {/* Bento 1: Financial Debt */}
                          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-xs">
                            <span className="text-[10px] font-black text-slate-500 block">💵 ميزان حساب الصندوق المالي</span>
                            <div className="mt-3">
                              <span className={`text-lg sm:text-xl font-black ${stats.netCashDebt >= 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                {Math.abs(stats.netCashDebt).toLocaleString()} ج.م
                              </span>
                              <span className="block text-[10px] text-slate-400 mt-1">
                                {stats.netCashDebt >= 0 ? 'مستحق لنا بذمة المصنع نقداً' : 'فائض للمصنع لدينا كعهدة نقدية'}
                              </span>
                            </div>
                          </div>

                          {/* Bento 2: Pure Gold Debt */}
                          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-xs">
                            <span className="text-[10px] font-black text-slate-500 block">⚖️ ميزان الذهب الصافي (عيار 1000)</span>
                            <div className="mt-3">
                              <span className={`text-lg sm:text-xl font-black ${stats.netGoldDebt >= 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                                {Math.abs(stats.netGoldDebt).toFixed(3)} جرام
                              </span>
                              <span className="block text-[10px] text-slate-400 mt-1">
                                {stats.netGoldDebt >= 0 ? 'ذهب عيار ٢٤ مطلوب تسليمه من المصنع' : 'رصيد غفل خالص للمصنع في سبائكنا'}
                              </span>
                            </div>
                          </div>

                          {/* Bento 3: Total Deliveries to Factory */}
                          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-xs">
                            <span className="text-[10px] font-black text-slate-500 block">📦 إجمالي إرساليات الذهب المباعة للمصنع</span>
                            <div className="mt-3">
                              <span className="text-lg sm:text-xl font-black text-slate-800">
                                {stats.totalSoldWeight.toFixed(2)} جرام
                              </span>
                              <span className="block text-[10px] text-slate-400 mt-1">
                                يعادل {stats.totalFineGoldWeight.toFixed(2)} جرام ذهب عيار ٢٤
                              </span>
                            </div>
                          </div>

                          {/* Bento 4: Cash & Gold Settlements */}
                          <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col justify-between shadow-xs">
                            <span className="text-[10px] font-black text-slate-500 block">📥 مقبوضات الخزينة ومستردات المصنع</span>
                            <div className="mt-3 text-xs text-slate-655 leading-relaxed font-black">
                              <div className="flex justify-between">
                                <span>مقبوضات نقدية:</span>
                                <span className="text-emerald-700 font-extrabold">{stats.totalReceivedCash.toLocaleString()} ج.م</span>
                              </div>
                              <div className="flex justify-between mt-1">
                                <span>ذهب مصفى مسترد:</span>
                                <span className="text-amber-600 font-extrabold">{stats.totalReceivedGoldFine.toFixed(2)} جرام</span>
                              </div>
                            </div>
                          </div>

                        </div>

                        {/* Transaction Ledger & Input Form for Factory Safe */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                          
                          {/* Right side: Recording safe movement on factory treasury */}
                          <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 border-t-4 border-emerald-500 shadow-xs">
                            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                                <Lock className="w-5 h-5 text-emerald-500" />
                                📥 عملية لعهدة: <span className="text-emerald-600 font-black">{selectedLedgerFactory}</span>
                              </h3>
                              {editingFactoryTxId && (
                                <button onClick={resetFactoryTransactionForm} className="text-xs text-rose-500 font-bold hover:underline">
                                  إلغاء
                                </button>
                              )}
                            </div>

                            <form onSubmit={handleFactoryTransactionSubmit} className="space-y-4">
                              <input type="hidden" value={selectedLedgerFactory} />

                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">تاريخ عملية الخزنة</label>
                                <div className="relative">
                                  <Calendar className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                                  <input
                                    type="date"
                                    value={factoryTransactionForm.date}
                                    onChange={e => setFactoryTransactionForm(prev => ({ ...prev, date: e.target.value, factoryName: selectedLedgerFactory }))}
                                    className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2 px-3 pr-9 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">نوع حركة العهدة والخزينة</label>
                                <select
                                  value={factoryTransactionForm.type}
                                  onChange={e => setFactoryTransactionForm(prev => ({
                                    ...prev,
                                    type: e.target.value as any,
                                    factoryName: selectedLedgerFactory,
                                    amountCash: e.target.value === 'استلام ذهب صافي' ? '' : prev.amountCash,
                                    amountGoldFine: e.target.value === 'استلام كاش' ? '' : prev.amountGoldFine
                                  }))}
                                  className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2.5 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                                >
                                  <option value="استلام كاش">💵 استلام نقدية من المصنع (تسوية كاش)</option>
                                  <option value="استلام ذهب صافي">⚖️ استلام ذهب بندقي صافي (تسوية ذهبية)</option>
                                  <option value="رصيد أول المدة">🗳️ قيد رصيد أول المدة بالدفاتر السابقة</option>
                                </select>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-500 mb-1">القيمة النقدية (ج.م)</label>
                                  <input
                                    type="number"
                                    step="any"
                                    disabled={factoryTransactionForm.type === 'استلام ذهب صافي'}
                                    value={factoryTransactionForm.amountCash}
                                    onChange={e => setFactoryTransactionForm(prev => ({ ...prev, amountCash: e.target.value, factoryName: selectedLedgerFactory }))}
                                    placeholder={factoryTransactionForm.type === 'استلام ذهب صافي' ? 'مغلق' : '0'}
                                    className="w-full bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 border border-slate-250 disabled:border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 focus:bg-white text-left"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-bold text-slate-500 mb-1">وزن ذهب صافي (جرام)</label>
                                  <input
                                    type="number"
                                    step="any"
                                    disabled={factoryTransactionForm.type === 'استلام كاش'}
                                    value={factoryTransactionForm.amountGoldFine}
                                    onChange={e => setFactoryTransactionForm(prev => ({ ...prev, amountGoldFine: e.target.value, factoryName: selectedLedgerFactory }))}
                                    placeholder={factoryTransactionForm.type === 'استلام كاش' ? 'مغلق' : '0.00'}
                                    className="w-full bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 border border-slate-250 disabled:border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 focus:bg-white text-left"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-1">ملاحظة القيد لحركة الخزنة</label>
                                <textarea
                                  value={factoryTransactionForm.notes}
                                  onChange={e => setFactoryTransactionForm(prev => ({ ...prev, notes: e.target.value, factoryName: selectedLedgerFactory }))}
                                  placeholder="مثل: تسليم يدوي مع المندوب..."
                                  rows={2}
                                  className="w-full bg-slate-50 border border-slate-250 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-emerald-500 focus:bg-white"
                                />
                              </div>

                              <button
                                type="submit"
                                className="w-full bg-slate-900 text-white hover:bg-slate-950 active:bg-black font-extrabold text-xs py-3 rounded-xl transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5"
                              >
                                <Lock className="w-4 h-4 text-emerald-500" />
                                <span>{editingFactoryTxId ? 'حفظ تعديل حركة الخزنة' : 'ترحيل وقيد حركة بالخزنة'}</span>
                              </button>
                            </form>
                          </div>

                          {/* Left side: Ledger of safe entries/deposits of selected factory */}
                          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                            <div className="bg-slate-50 px-5 py-4 border-b border-slate-150">
                              <h4 className="font-extrabold text-xs sm:text-sm text-slate-800">📋 دفتر حركات القيود والتسويات لخزنة: <span className="text-indigo-600 font-black">{selectedLedgerFactory}</span></h4>
                            </div>

                            {stats.linkedTransactions.length === 0 ? (
                              <div className="p-12 text-center text-slate-400">
                                <Lock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                <span>لا يوجد حركات قيود مسجلة بخزنة هذا المصنع بعد...</span>
                              </div>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-right border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-100 text-slate-500 font-extrabold border-b border-slate-150">
                                      <th className="py-3.5 px-4 font-extrabold">م</th>
                                      <th className="py-3.5 px-4 text-center">التاريخ</th>
                                      <th className="py-3.5 px-4">نوع حركة الخزينة</th>
                                      <th className="py-3.5 px-4 text-left">النقدية ج.م</th>
                                      <th className="py-3.5 px-4 text-left">ذهب عيار 24 الصافي غ</th>
                                      <th className="py-3.5 px-4">تفاصيل القيد</th>
                                      <th className="py-3.5 px-4 text-center">الإجراءات</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-150 font-bold text-slate-700">
                                    {stats.linkedTransactions.map((tx, idx) => (
                                      <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="py-3 px-4 text-slate-400 font-mono text-[10px]">{idx + 1}</td>
                                        <td className="py-3 px-4 text-center font-mono text-slate-450">{tx.date}</td>
                                        <td className="py-3 px-4">
                                          <span className={`p-1 px-2.5 rounded-full text-[10px] sm:text-[11px] font-black ${
                                            tx.type === 'استلام كاش' ? 'bg-emerald-50 text-emerald-850 border border-emerald-200' :
                                            tx.type === 'استلام ذهب صافي' ? 'bg-amber-50 text-amber-900 border border-amber-250' : 'bg-slate-100 text-slate-800'
                                          }`}>
                                            {tx.type}
                                          </span>
                                        </td>
                                        <td className="py-3 px-4 text-left font-mono font-black text-slate-800">
                                          {tx.amountCash > 0 ? `${tx.amountCash.toLocaleString()} ج.م` : '-'}
                                        </td>
                                        <td className="py-3 px-4 text-left font-mono font-black text-amber-800">
                                          {tx.amountGoldFine > 0 ? `${tx.amountGoldFine.toLocaleString()} جرام` : '-'}
                                        </td>
                                        <td className="py-3 px-4 text-slate-500 text-[11px] font-medium max-w-xs truncate" title={tx.notes}>
                                          {tx.notes || '--'}
                                        </td>
                                        <td className="py-3 px-4 text-center whitespace-nowrap">
                                          <div className="flex gap-2 justify-center">
                                            <button
                                              onClick={() => loadEditFactoryTx(tx)}
                                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                                              title="تعديل القيد"
                                            >
                                              <Edit3 className="w-3.5 h-3.5 text-blue-500" />
                                            </button>
                                            <button
                                              onClick={() => handleDeleteFactoryTx(tx.id)}
                                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                                              title="حذف القيد"
                                            >
                                              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                          </div>

                        </div>

                      </div>
                    );
                  })()
                ) : (
                  <div className="bg-white p-12 text-center text-slate-400 rounded-2xl border border-slate-200 shadow-xs">
                    <Lock className="w-16 h-16 text-slate-200 mx-auto mb-3 animate-pulse" />
                    <span className="block text-sm font-extrabold">الرجاء اختيار أحد المصانع من اللوحة أعلاه لعرض وتفعيل خزنتها ودفاتر حركاتها الخاصة</span>
                  </div>
                )}

              </div>
            )}

          </div>
        )}

        {/* ======================================= */}
        {/* TAB 4: ADVANCED RECOVERY & EXCEL SYNC INFO */}
        {/* ======================================= */}
        {activeTab === 'sync' && (
          <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-12">
            
            {/* Title banner */}
            <div className="bg-slate-900 border-r-4 border-amber-500 rounded-2xl p-5 text-white shadow-xs">
              <div className="flex items-center gap-3">
                <Settings className="w-8 h-8 text-amber-500 animate-spin-slow" />
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white">إعدادات النظام والربط السحابي ومزامنة الجداول</h2>
                  <p className="text-[11px] text-slate-350 mt-1 font-semibold">تحكم بالكامل في دفتريات مشتريات الذهب، الموردين، والتجار، وقم بتصدير البيانات أو تهيئتها سحابياً ومحلياً</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Cloud Google Sheets Integration */}
              <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center border border-amber-500/20">
                        <Cloud className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-sm text-slate-950">بيانات جوجل والمزامنة السحابية</h3>
                        <p className="text-[10px] text-slate-500 mt-0.5">ربط وتصدير مباشر لـ Google Sheets في Google Drive</p>
                      </div>
                    </div>

                    {googleUser && (
                      <button
                        onClick={handleGoogleLogout}
                        className="py-1.5 px-3 bg-red-50 hover:bg-red-100 hover:text-red-700 text-red-600 text-[10px] font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>تسجيل الخروج</span>
                      </button>
                    )}
                  </div>

                  {!googleUser ? (
                    <div className="py-6 text-center flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mb-3">
                        <Lock className="w-5 h-5 text-slate-400" />
                      </div>
                      <h4 className="text-xs font-black text-slate-700 mb-1">حساب جوجل غير مرتبط حالياً</h4>
                      <p className="text-[11px] text-slate-450 max-w-sm mb-5 leading-relaxed">
                        بمجرد ربط حسابك، سيقوم النظام تلقائياً بإنشاء أو اختيار ملفات الجداول الذكية ورفع بيانات (المشتريات والموردين والتجار) وتحديثها لحظياً.
                      </p>
                      
                      <div className="flex flex-col gap-3 w-full max-w-sm mb-5">
                        {/* Option 1: Redirect (100% Reliable, works everywhere) */}
                        <button
                          onClick={handleGoogleSignInRedirect}
                          disabled={isGoogleLoading}
                          className="py-3.5 px-5 bg-slate-900 hover:bg-slate-800 text-amber-500 hover:text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50 shadow-sm"
                        >
                          <svg className="w-4 h-4 fill-current text-amber-500 shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                            <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.08H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.92l2.85-2.22.81-.6z" fill="#FBBC05"/>
                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.08l3.66 2.84c.87-2.6 3.3-4.54 6.16-4.54z" fill="#EA4335"/>
                          </svg>
                          <span className="mr-2">
                            {isGoogleLoading ? 'جاري الاتصال بجوجل...' : 'ربط مضمون عبر إعادة التوجيه (Redirect)'}
                          </span>
                        </button>
                        
                        <div className="flex items-center gap-2">
                          <span className="h-[1px] bg-slate-100 flex-1"></span>
                          <span className="text-[10px] text-slate-400 font-bold">أو جرب</span>
                          <span className="h-[1px] bg-slate-100 flex-1"></span>
                        </div>

                        {/* Option 2: Popup (Fallback) */}
                        <button
                          onClick={handleGoogleSignIn}
                          disabled={isGoogleLoading}
                          className="py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-xl text-[11px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
                        >
                          <span className="mr-2">
                            {isGoogleLoading ? 'جاري الاتصال...' : 'ربط عبر نافذة منبثقة (Popup)'}
                          </span>
                        </button>
                      </div>

                      {/* Explicit diagnostic errors & step-by-step resolve for GitHub/Vercel */}
                      {googleAuthLastError && (
                        <div className="mt-4 w-full text-right bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-xs text-rose-900 space-y-2 max-w-sm">
                          <div className="flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-extrabold text-rose-950">تفاصيل خطأ الاتصال والربط السحابي:</p>
                              <code className="block bg-rose-100 p-1 rounded font-mono text-[10px] mt-1 text-rose-800 break-all select-all">
                                {googleAuthLastError.code}: {googleAuthLastError.message}
                              </code>
                            </div>
                          </div>
                          
                          {googleAuthLastError.code === 'auth/unauthorized-domain' && (
                            <p className="text-[10px] text-rose-800 leading-relaxed font-semibold">
                              💡 <b>السبب الأساسي:</b> نطاق موقعك الحالي <b>({window.location.hostname})</b> غير مفعل في قائمة النطاقات المعتمدة لتسجيل الدخول في لوحة تحكم Firebase Auth الخاصة بمشروعك لتأمين العمليات.
                            </p>
                          )}
                        </div>
                      )}

                      {/* Detailed Step-by-Step interactive Help Center */}
                      <div className="mt-5 w-full border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => setShowFaqGuide(!showFaqGuide)}
                          className="text-xs font-bold text-amber-700 hover:text-amber-900 flex items-center justify-center gap-1.5 mx-auto bg-amber-500/5 hover:bg-amber-500/10 p-2.5 rounded-xl cursor-pointer transition-all border border-amber-300/20"
                        >
                          <span>⚠️ تواجه مشكلة في ربط جوجل على فرسيل (Vercel) أو GitHub؟</span>
                          <span className="text-[10px] px-1.5 py-0.5 bg-amber-500 text-slate-950 rounded font-black mr-2">
                            {showFaqGuide ? 'إخفاء دليل الحل' : 'انقر لعرض حل المشكلة'}
                          </span>
                        </button>

                        {showFaqGuide && (
                          <div className="mt-4 text-right bg-slate-50 text-slate-700 text-xs p-4 rounded-xl space-y-3.5 border border-slate-250 leading-relaxed shadow-xs">
                            <h5 className="font-black text-slate-900 text-center text-xs pb-1.5 border-b border-slate-200">
                              🛠️ حل مشكلة تسجيل الدخول بـ Google على Vercel و GitHub Pages
                            </h5>
                            
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              نظراً لأن المشروع يستخدم ربطاً مباشراً لحساب Google لضمان سرية حساباتك بالذهب، فإن جوجل وفيسبوك وفايربيز تشترط تفعيل عنوان النطاق الخاص بك يدوياً لحماية الموقع من الاختراقات. اتبع الخطوات الـ 3 البسيطة أدناه لطلب التفعيل:
                            </p>

                            <ol className="space-y-3 list-decimal list-inside text-[11px] text-slate-850 font-semibold">
                              <li className="space-y-1">
                                <b>إضافة النطاق المعتمد لـ Firebase:</b>
                                <p className="text-[10px] text-slate-500 font-normal mr-4 block">
                                  1. اذهب إلى لوحة تحكم فايربيز:{' '}
                                  <a 
                                    href="https://console.firebase.google.com/project/gen-lang-client-0718410343/authentication/settings" 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-blue-600 underline font-extrabold"
                                  >
                                    إعدادات Firebase Authentication
                                  </a>
                                  <br />
                                  2. توجه إلى علامة التبويب <b>Authorized Domains (النطاقات المعتمدة)</b>.
                                  <br />
                                  3. اضغط على زر <b>إضافة نطاق (Add Domain)</b>.
                                  <br />
                                  4. انسخ نطاقك الحالي والصقه واكبس حفظ:
                                </p>
                                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white font-mono rounded-lg justify-between select-all max-w-xs text-[10px] mr-4 mt-1">
                                  <span>{window.location.hostname}</span>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(window.location.hostname);
                                      showNotification('تم نسخ النطاق إلى الحافظة!', 'success');
                                    }}
                                    className="p-1 px-1.5 bg-amber-500 text-slate-950 text-[8px] sm:text-[9px] rounded font-black cursor-pointer hover:bg-amber-400"
                                  >
                                    نسخ النطاق 📋
                                  </button>
                                </div>
                              </li>

                              <li className="space-y-1">
                                <b>تحديث نطاق إعادة التوجيه لـ Google APIs:</b>
                                <p className="text-[10px] text-slate-500 font-normal mr-4 block">
                                  1. اذهب وتوجه إلى لوحة جوجل كلاود لمشروعك:{' '}
                                  <a 
                                    href="https://console.cloud.google.com/apis/credentials?project=gen-lang-client-0718410343" 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-blue-600 underline font-extrabold"
                                  >
                                    أوراق اعتماد Google OAuth
                                  </a>
                                  <br />
                                  2. اضغط على تعديل لـ <b>Web Client ID</b>.
                                  <br />
                                  3. تحت <b>Authorized JavaScript origins</b>، تأكد من إضافة رابط موقعك كاملاً:
                                </p>
                                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white font-mono rounded-lg justify-between select-all max-w-xs text-[10px] mr-4 mt-1">
                                  <span>{window.location.origin}</span>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(window.location.origin);
                                      showNotification('تم نسخ الرابط بالكامل!', 'success');
                                    }}
                                    className="p-1 px-1.5 bg-amber-500 text-slate-950 text-[8px] sm:text-[9px] rounded font-black cursor-pointer hover:bg-amber-400"
                                  >
                                    نسخ 📋
                                  </button>
                                </div>
                              </li>
                            </ol>
                            
                            <div className="p-2.5 bg-amber-50 border border-amber-200/50 text-amber-900 rounded-lg text-[10px] font-semibold">
                              💡 <b>مكسب إضافي:</b> يمكنك أيضاً دائماً استخدام ميزة التصدير والاستيراد اليدوي لملفات الاكسل <b>(.xlsx)</b> المتكاملة بنقرة واحدة من اللوحة المجاورة في أي وقت كحل بديل ومستقر تماماً في وضع عدم الاتصال!
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {/* Connected user bar */}
                      <div className="bg-slate-50 border border-slate-200/60 p-3.5 rounded-xl flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5">
                          {googleUser.photoURL ? (
                            <img 
                              src={googleUser.photoURL} 
                              alt="Profile" 
                              className="w-9 h-9 rounded-full border border-slate-300"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-9 h-9 bg-amber-500 text-slate-950 rounded-full flex items-center justify-center font-bold">
                              {googleUser.email?.charAt(0).toUpperCase()}
                            </div>
                           )}
                          <div>
                            <p className="font-extrabold text-slate-900">{googleUser.displayName || 'مستشار الصاغة'}</p>
                            <p className="text-[10px] text-slate-500 font-mono">{googleUser.email}</p>
                          </div>
                        </div>
                        <span className="p-1 px-2.5 bg-emerald-50 text-emerald-700 border border-emerald-200/40 rounded-lg text-[9px] font-bold">
                          نشط ومتصل بالخادم ●
                        </span>
                      </div>

                      {/* Spreadsheet configurations */}
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                          <div className="md:col-span-2 space-y-1">
                            <label className="text-[11px] font-black text-slate-600 block">الملفات النشطة بجوجل درايف</label>
                            <select
                              value={spreadsheetId}
                              onChange={(e) => {
                                setSpreadsheetId(e.target.value);
                                localStorage.setItem('google_sheets_spreadsheet_id', e.target.value);
                                showNotification('تم تحديد جدول العمل المستهدف بنجاح', 'success');
                              }}
                              className="w-full text-xs font-bold p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-slate-800"
                            >
                              <option value="">-- اختر جدول مستند عمل من جوجل --</option>
                              {userSheetsList.map(sh => (
                                <option key={sh.id} value={sh.id}>{sh.name}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <button
                              onClick={handleCreateNewSheet}
                              disabled={isGoogleLoading}
                              className="w-full text-xs py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl border border-amber-400 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                            >
                              <Plus className="w-4 h-4 text-slate-950" />
                              <span>إنشاء جدول جديد</span>
                            </button>
                          </div>
                        </div>

                        {spreadsheetId && (
                          <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-xl space-y-3">
                            <div className="flex items-center justify-between text-[11px] text-slate-600 flex-wrap gap-2">
                              <div>
                                <span className="font-bold text-slate-800">رقم مستند المعرف:</span>{' '}
                                <code className="bg-white p-1 px-1.5 border border-slate-200 rounded text-[10px] font-mono">{spreadsheetId.slice(0, 14)}...</code>
                              </div>
                              <a
                                href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-amber-700 hover:text-amber-900 font-extrabold flex items-center gap-1 underline"
                              >
                                <span>فتح في جدول جوجل</span>
                                <ExternalLink className="w-3.5 h-3.5 text-amber-700" />
                              </a>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                              <button
                                onClick={handlePushToSheets}
                                disabled={isGoogleLoading}
                                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 hover:text-white rounded-lg text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                              >
                                <Cloud className="w-4 h-4 text-amber-400" />
                                <span>رفع ومزامنة للغيمة ↑</span>
                              </button>

                              <button
                                onClick={handlePullFromSheets}
                                disabled={isGoogleLoading}
                                className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                              >
                                <RefreshCw className="w-4 h-4 text-slate-950 animate-spin" />
                                <span>جلب ومزامنة محلي ↓</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-4 mt-6 text-[10px] text-slate-450 leading-relaxed">
                  * تستخدم المزامنة السحابية بروتوكول Google OAuth2 الآمن. ترفع البيانات مباشرة لبيئة العمل الخاصة بجدول Sheets ولا يتم تخزين أي سجل بجودة وسيطة خارج المتصفح لضمان أمان عملك المحاسبي.
                </div>
              </div>

              {/* Right Column: Offline Excel Export */}
              <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 border-b border-slate-100 pb-4 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-505/10 text-emerald-600 flex items-center justify-center border border-emerald-500/20">
                      <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-955">التصدير والاستيراد لملفات إكسل</h3>
                      <p className="text-[10px] text-slate-500 mt-0.5">تبادل الملفات يدوياً (Excel Backup)</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
                    تنزيل كامل القاعدة أو رفع ملف احتياطي معدل مسبقاً، حيث يقوم النظام بقراءة أوراق العمل وإعادة تركيب السجلات بالكامل.
                  </p>

                  <div className="space-y-3">
                    <button
                      onClick={handleExportExcel}
                      className="w-full p-3 bg-slate-900 hover:bg-slate-800 text-amber-400 hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-transform active:scale-98 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-amber-500" />
                      <span>تنزيل ملف إكسل المتكامل (.xlsx)</span>
                    </button>

                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-transform active:scale-98 cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-white" />
                      <span>استيراد وترميم من ملف إكسل</span>
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-150 text-[10px] text-slate-500 leading-relaxed mt-4">
                  يقوم النظام ببناء 6 صفحات محاسبية عمل متكاملة <b>(العمليات، الموردين، التجار، الشركاء، مبيعات المصانع، الخزائن)</b> بالإضافة لصفحة تلقائية منفردة لذكاء حسابات كل عميل على حدة.
                </div>
              </div>

            </div>

            {/* Real-time Connection Status Indicators & Individual Partner Worksheets */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-150 pb-4 gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center border border-amber-500/10">
                    <RefreshCw className={`w-5 h-5 text-amber-600 ${isAutoSyncing ? 'animate-spin' : ''}`} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-950">حالة الاتصال والخدمة السحابية التلقائية</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">متابعة دقة الاتصال والمزامنة الذكية بدون تدخل يدوي</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <span className="text-[11px] font-bold text-slate-550">المزامنة التلقائية اللحظية:</span>
                  {autoSyncStatus === 'syncing' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 font-extrabold text-[10px] rounded-lg border border-amber-200/50 shadow-2xs">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                      جاري مزامنة التعديلات سحابياً...
                    </span>
                  )}
                  {autoSyncStatus === 'success' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 font-extrabold text-[10px] rounded-lg border border-emerald-250/50 shadow-2xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      متصل ومحدث تلقائياً ومحفوظ آمن !
                    </span>
                  )}
                  {autoSyncStatus === 'error' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-700 font-extrabold text-[10px] rounded-lg border border-red-200/50 shadow-2xs">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-bounce" />
                      فشل تحديث السحاب (تحقق من الاتصال)
                    </span>
                  )}
                  {autoSyncStatus === 'idle' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-600 font-extrabold text-[10px] rounded-lg border border-slate-200">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      بانتظار ربط الحساب والجدول للبداية
                    </span>
                  )}
                </div>
              </div>

              {autoSyncError && (
                <div className="bg-red-50 border border-red-150 p-3 rounded-xl text-[11px] text-red-700 font-mono flex items-center gap-2">
                  <span className="font-bold">تفاصيل الخطأ:</span>
                  <span>{autoSyncError}</span>
                </div>
              )}

              {/* Individual Account Sheets Board */}
              <div>
                <div className="mb-4">
                  <h4 className="text-xs font-black text-slate-800">حسابات الشركاء والعملاء المستقلة (صفحات أوراق مخصصة لكل اسم)</h4>
                  <p className="text-[10px] text-slate-550 mt-0.5 font-semibold">يقوم محرك العمل المطور ببناء فروع أوراق كاملة لكل عميل ومورد وتاجر ومصنع على حدى لعرضها أون لاين أو تحميلها مستقلة تفصيلياً</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Card for Clients */}
                  <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="font-black text-xs text-rose-700 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-rose-600" />
                        <span>كشوفات حساب العملاء المخصصين ({
                          Array.from(new Set(purchases.map(p => p.clientName.trim()).filter(Boolean))).length
                        })</span>
                      </span>
                    </div>
                    {Array.from(new Set(purchases.map(p => p.clientName.trim()).filter(Boolean))).length === 0 ? (
                      <p className="text-[10px] text-slate-450 italic py-2 text-center">لا توجد سجلات شراء لحساب عملاء حالياً.</p>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {Array.from(new Set(purchases.map(p => p.clientName.trim()).filter(Boolean))).map(cName => (
                          <div key={cName as string} className="flex items-center justify-between bg-white p-2 rounded-xl border border-slate-150 text-[11px]">
                            <span className="font-extrabold text-slate-800">{cName as string}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleExportPartnerExcel(cName as string, 'client')}
                                className="p-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[9px] font-black transition-all cursor-pointer"
                                title="تحميل شيت إكسل منفصل"
                              >
                                تحميل إكسل 📥
                              </button>
                              {spreadsheetId ? (
                                <a
                                  href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-100/40 rounded-lg text-[9px] font-black flex items-center gap-1 cursor-pointer transition-all"
                                  title="عرض شيت جوجل أون لاين"
                                >
                                  <span>جوجل شيت أون لاين</span>
                                  <ExternalLink className="w-2.5 h-2.5 text-amber-700" />
                                </a>
                              ) : (
                                <span className="text-[8px] text-slate-400">اربط جوجل للاستعراض</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card for Suppliers */}
                  <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                      <span className="font-black text-xs text-indigo-700 flex items-center gap-1">
                        <UserPlus className="w-3.5 h-3.5 text-indigo-600" />
                        <span>كشوف حساب الموردين الممولين ({
                          Array.from(new Set(suppliers.map(s => s.supplierName.trim()).filter(Boolean))).length
                        })</span>
                      </span>
                    </div>
                    {Array.from(new Set(suppliers.map(s => s.supplierName.trim()).filter(Boolean))).length === 0 ? (
                      <p className="text-[10px] text-slate-450 italic py-2 text-center">لا توجد حسابات للموردين حالياً.</p>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {Array.from(new Set(suppliers.map(s => s.supplierName.trim()).filter(Boolean))).map(sName => (
                          <div key={sName as string} className="flex items-center justify-between bg-white p-2 rounded-xl border border-slate-150 text-[11px]">
                            <span className="font-extrabold text-slate-800">{sName as string}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleExportPartnerExcel(sName as string, 'supplier')}
                                className="p-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[9px] font-black transition-all cursor-pointer"
                              >
                                تحميل إكسل 📥
                              </button>
                              {spreadsheetId ? (
                                <a
                                  href={getWorksheetUrl(getPartnerWorksheetTitle('مورد', sName as string))}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-100/40 rounded-lg text-[9px] font-black flex items-center gap-1 cursor-pointer transition-all"
                                >
                                  <span>جوجل شيت أون لاين</span>
                                  <ExternalLink className="w-2.5 h-2.5 text-amber-700" />
                                </a>
                              ) : (
                                <span className="text-[8px] text-slate-400">اربط جوجل للاستعراض</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card for Merchants */}
                  <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between border-b border-amber-100 pb-2">
                      <span className="font-black text-xs text-amber-700 flex items-center gap-1">
                        <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
                        <span>كشوف وحسابات مبيعات التجار في الصاغة ({
                          Array.from(new Set(merchants.map(m => m.merchantName.trim()).filter(Boolean))).length
                        })</span>
                      </span>
                    </div>
                    {Array.from(new Set(merchants.map(m => m.merchantName.trim()).filter(Boolean))).length === 0 ? (
                      <p className="text-[10px] text-slate-450 italic py-2 text-center">لا توجد حسابات للتجار حالياً.</p>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {Array.from(new Set(merchants.map(m => m.merchantName.trim()).filter(Boolean))).map(mName => (
                          <div key={mName as string} className="flex items-center justify-between bg-white p-2 rounded-xl border border-slate-150 text-[11px]">
                            <span className="font-extrabold text-slate-800">{mName as string}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleExportPartnerExcel(mName as string, 'merchant')}
                                className="p-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[9px] font-black transition-all cursor-pointer"
                              >
                                تحميل إكسل 📥
                              </button>
                              {spreadsheetId ? (
                                <a
                                  href={getWorksheetUrl(getPartnerWorksheetTitle('تاجر', mName as string))}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-100/40 rounded-lg text-[9px] font-black flex items-center gap-1 cursor-pointer transition-all"
                                >
                                  <span>جوجل شيت أون لاين</span>
                                  <ExternalLink className="w-2.5 h-2.5 text-amber-700" />
                                </a>
                              ) : (
                                <span className="text-[8px] text-slate-400">اربط جوجل للاستعراض</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card for Factories */}
                  <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="font-black text-xs text-slate-700 flex items-center gap-1">
                        <Factory className="w-3.5 h-3.5 text-slate-600" />
                        <span>كشوف مصانع السبائك وعقود الخزائن ({
                          Array.from(new Set([
                            ...factorySales.map(fs => fs.factoryName.trim()),
                            ...factoryTransactions.map(ft => ft.factoryName.trim())
                          ].filter(Boolean))).length
                        })</span>
                      </span>
                    </div>
                    {Array.from(new Set([
                      ...factorySales.map(fs => fs.factoryName.trim()),
                      ...factoryTransactions.map(ft => ft.factoryName.trim())
                    ].filter(Boolean))).length === 0 ? (
                      <p className="text-[10px] text-slate-450 italic py-2 text-center">لا توجد حسابات للمصانع والمسحوبات.</p>
                    ) : (
                      <div className="max-h-60 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                        {Array.from(new Set([
                          ...factorySales.map(fs => fs.factoryName.trim()),
                          ...factoryTransactions.map(ft => ft.factoryName.trim())
                        ].filter(Boolean))).map(fName => (
                          <div key={fName as string} className="flex items-center justify-between bg-white p-2 rounded-xl border border-slate-150 text-[11px]">
                            <span className="font-extrabold text-slate-800">{fName as string}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleExportPartnerExcel(fName as string, 'factory')}
                                className="p-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[9px] font-black transition-all cursor-pointer"
                              >
                                تحميل إكسل 📥
                              </button>
                              {spreadsheetId ? (
                                <a
                                  href={getWorksheetUrl(getPartnerWorksheetTitle('مصنع', fName as string))}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-1 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-100/40 rounded-lg text-[9px] font-black flex items-center gap-1 cursor-pointer transition-all"
                                >
                                  <span>جوجل شيت أون لاين</span>
                                  <ExternalLink className="w-2.5 h-2.5 text-amber-700" />
                                </a>
                              ) : (
                                <span className="text-[8px] text-slate-400">اربط جوجل للاستعراض</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Middle Section: Database Control (Reset database & Generate Fake Data for all departments) */}
            <div className="bg-slate-50 p-6 sm:p-8 rounded-3xl border border-slate-205">
              <div className="border-b border-slate-150 pb-4 mb-6">
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-amber-500" />
                  <span>لوحة إدارة البيانات المحاسبية وخيارات التهيئة</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-semibold">خيارات تصفير السجلات تماماً أو توليد عينات محاسبية وهمية لتسهيل معاينة الجداول والاحصائيات الفورية لجميع الأقسام</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Seed Fake Data Block */}
                <div className="bg-white p-5 rounded-2xl border border-amber-200 hover:border-amber-400 transition-all shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                        <Plus className="w-4.5 h-4.5 text-amber-600 font-bold" />
                      </span>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900">إنشاء بيانات تجريبية وهمية لكل الأقسام</h4>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
                      سيقوم النظام بملء دفتريات الشراء، وحسابات الموردين، وقائمة الصاغة من التجار بمجموعة بيانات (٥ مشتريات ذهب، ٣ موردين، و٣ تجار مسبك) مع احتساب الأوزان الصافية، والعيارات (١٨، ٢١، ٢٤) وتكلفة تحليل XRF مع الحسابات الحقيقية لتسهيل التدريب والمعاينة.
                    </p>
                  </div>
                  
                  <button
                    onClick={loadDefaultMockData}
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs border border-amber-400"
                  >
                    توليد وحقن البيانات النموذجية الوهمية
                  </button>
                </div>

                {/* Reset / Erase Block */}
                <div className="bg-white p-5 rounded-2xl border border-red-200 hover:border-red-400 transition-all shadow-2xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="p-2 rounded-xl bg-red-50 text-red-600 border border-red-200">
                        <Trash2 className="w-4.5 h-4.5 text-red-600" />
                      </span>
                      <h4 className="font-extrabold text-xs sm:text-sm text-red-700">تصفير ومحو سجلات الدفتر كلياً (مسح عام)</h4>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
                      إجراء فوري يقوم بحذف وتدمير كافة المدخلات من سجل مشتريات الذهب اليومية وسجل قائمة الموردين بجانب قائمة الصاغة التجار وتصفير تخزين المتصفح بالكامل. يرجى الحذر الشديد حيث لا يمكن التراجع عن هذا الإجراء إلا باسترجاع نسخة إكسل سابقة.
                    </p>
                  </div>
                  
                  <button
                    onClick={clearAllData}
                    className="w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-black transition-all cursor-pointer"
                  >
                    تنبيه: محو وتصفير الدفتر بالكامل
                  </button>
                </div>

              </div>
            </div>

            {/* Quick Operational Guide Checklist */}
            <div className="bg-white p-6 rounded-3xl border border-slate-250 font-sans">
              <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 mb-3 flex items-center gap-1.5 border-b border-slate-100 pb-3">
                <HelpCircle className="w-4.5 h-4.5 text-slate-600" />
                <span>دليل العمل الفني والمحاسبي للبرنامج</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] leading-relaxed text-slate-500">
                <div className="space-y-2">
                  <p className="flex items-start gap-1.5">
                    <span className="text-amber-500 font-extrabold">١.</span>
                    <span><b>الحفظ التلقائي:</b> النظام يسجل الحركات والمدفوعات والمتبقي تلقائياً لكل تحديث على ذاكرة متصفحك لضمان عدم فقد البيانات بحالات الطوارئ.</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <span className="text-amber-500 font-extrabold">٢.</span>
                    <span><b>المطابقة مع مجمع الذهب:</b> يدعم الدفتر تحليل الذهب بلدي (عن طريق العينات) أو فحص الأشعة XRF لتحديد نسبة الشوائب وقيمة رسوم الصاغة.</span>
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="flex items-start gap-1.5">
                    <span className="text-amber-500 font-extrabold">٣.</span>
                    <span><b>ميكانيكية الاستيراد:</b> تأكد عند تحميل ملف إكسل أن تحمل أسماء أوراق العمل نفس العناوين العربية "سجل العمليات" أو "سجل الموردين" أو "سجل التجار" لضمان المزامنة الدقيقة لقاعدة البيانات الحالية.</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <span className="text-amber-500 font-extrabold">٤.</span>
                    <span><b>أمان النطاق:</b> التطبيق لا يدعم تخزين كلمات المرور أو أسرار الصاغة على خوادم خارجية؛ كافة الحسابات والبيانات مشفرة ومحفوظة بمساحتك الخاصة فقط.</span>
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="mt-16 text-center text-[11px] text-slate-400 border-t border-slate-100 pt-6 max-w-7xl mx-auto pb-8">
        <p>© {new Date().getFullYear()} دفتر مشتريات الذهب واليومية الذكية - لغايات مسبك الصاغة وتصنيف عيارات الذهب</p>
        <p className="mt-1">صمم هذا النظام خصيصاً لتيسير الإحصائيات الفورية والميدانية ومزامنتها على إكسل بدقة متناهية</p>
      </footer>

      {/* CUSTOM CONFIRMATION MODAL */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in" dir="rtl">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-scale-up">
            <div className="p-6 pb-2 flex items-start gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                confirmModal.type === 'danger' ? 'bg-red-50 text-red-600 border border-red-200' :
                confirmModal.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' :
                confirmModal.type === 'info' ? 'bg-blue-50 text-blue-600 border border-blue-200' :
                'bg-amber-50 text-amber-600 border border-amber-200'
              }`}>
                {confirmModal.type === 'danger' ? (
                  <Trash2 className="w-6 h-6 text-red-600" />
                ) : confirmModal.type === 'success' ? (
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                ) : confirmModal.type === 'info' ? (
                  <SlidersHorizontal className="w-6 h-6 text-blue-600" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-amber-600" />
                )}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-900">{confirmModal.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed whitespace-pre-line">{confirmModal.message}</p>
              </div>
            </div>
            
            <div className="bg-slate-50 px-6 py-4 mt-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={confirmModal.onCancel || (() => setConfirmModal(prev => ({ ...prev, isOpen: false })))}
                className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                {confirmModal.cancelText || 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className={`px-5 py-2 text-white rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs ${
                  confirmModal.type === 'danger' ? 'bg-red-600 hover:bg-red-700' :
                  confirmModal.type === 'success' ? 'bg-emerald-600 hover:bg-emerald-700' :
                  confirmModal.type === 'info' ? 'bg-blue-600 hover:bg-blue-700' :
                  'bg-amber-500 hover:bg-amber-600 !text-slate-950'
                }`}
              >
                {confirmModal.confirmText || 'موافق'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}