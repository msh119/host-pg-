import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';
import { PurchaseItem, SupplierItem, MerchantItem, SaleItem, FactorySaleItem, FactoryTransactionItem, AssayInspectionItem } from './types';

// Initialize Firebase App for Google Authentication (reusing workspace configuration)
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Google Sign-In Provider with required Google Sheets & Drive scopes
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.addScope('https://www.googleapis.com/auth/drive.file');

// In-session token caching (Crucial: survivable across redirects/refreshes, but deleted once tab closes)
let cachedAccessToken: string | null = typeof window !== 'undefined' ? sessionStorage.getItem('google_access_token_mas_2026') : null;
let isSigningIn = false;

const updateCachedToken = (token: string | null) => {
  cachedAccessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      sessionStorage.setItem('google_access_token_mas_2026', token);
    } else {
      sessionStorage.removeItem('google_access_token_mas_2026');
    }
  }
};

/**
 * Initialize Auth State Listener.
 * Calls callback on Auth state change.
 */
export const initAuth = (
  onAuthSuccess: (user: User, token: string) => void,
  onAuthFailure: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // Clear state if no token cached yet but auth state thought it had a user
        onAuthFailure();
      }
    } else {
      updateCachedToken(null);
      onAuthFailure();
    }
  });
};

/**
 * Perform Sign In with Google via Popup
 */
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Google.');
    }
    updateCachedToken(credential.accessToken);
    return { user: result.user, accessToken: credential.accessToken };
  } catch (error: any) {
    console.error('Google Auth Sign-In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

/**
 * Perform Sign In with Google via Redirect (Very robust on Safari/Mobile/Brave)
 */
export const googleSignInRedirect = async (): Promise<void> => {
  try {
    isSigningIn = true;
    await signInWithRedirect(auth, provider);
  } catch (error: any) {
    console.error('Google Auth Sign-In Redirect Error:', error);
    isSigningIn = false;
    throw error;
  }
};

/**
 * Check for Redirect Result on page mount to process redirect logins
 */
export const checkRedirectResult = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    const result = await getRedirectResult(auth);
    if (result) {
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        updateCachedToken(credential.accessToken);
        return { user: result.user, accessToken: credential.accessToken };
      }
    }
  } catch (error: any) {
    console.error('getRedirectResult error:', error);
    throw error;
  }
  return null;
};

/**
 * Perform Sign Out and clear cached tokens
 */
export const logoutGoogle = async () => {
  await auth.signOut();
  updateCachedToken(null);
};

/**
 * Fetch Google Sheets of the user to find potential existing spreadsheets
 */
export const listSpreadsheets = async (token: string): Promise<Array<{ id: string; name: string }>> => {
  try {
    const q = encodeURIComponent("mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false");
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=50`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      throw new Error('Failed to list spreadsheets from Drive.');
    }
    const data = await res.json();
    return data.files || [];
  } catch (err) {
    console.error('listSpreadsheets error:', err);
    return [];
  }
};

/**
 * Initialize a new Spreadsheet with the standard daily gold log tabs
 */
export const createSpreadsheet = async (token: string): Promise<string> => {
  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: 'دفتر مشتريات الذهب واليومية الذكية'
      },
      sheets: [
        { properties: { title: 'عمليات الفحص', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'سجل العمليات', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'سجل الموردين', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'سجل التجار', gridProperties: { frozenRowCount: 1 } } }
      ]
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create spreadsheet: ${errText}`);
  }

  const data = await res.json();
  if (!data.spreadsheetId) {
    throw new Error('Spreadsheet ID missing in creation response.');
  }
  return data.spreadsheetId;
};

/**
 * Clear data ranges for rewrite
 */
export const clearRanges = async (token: string, spreadsheetId: string) => {
  const ranges = ['عمليات الفحص!A1:Z1000', 'سجل العمليات!A1:Z1000', 'سجل الموردين!A1:Z1000', 'سجل التجار!A1:Z1000'];
  for (const range of ranges) {
    try {
      await fetch(`https://www.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:clear`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (e) {
      try {
        // Fallback with base Google Sheets URL
        await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:clear`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (innerErr) {
        console.warn('Could not clear range, but continuing: ', range, innerErr);
      }
    }
  }
};

/**
 * Push app state to Google Sheets including dedicated, separate sheets for each partner/client
 */
export const pushAllClientsToGoogleSheets = async (
  token: string,
  spreadsheetId: string,
  purchases: PurchaseItem[],
  suppliers: SupplierItem[],
  merchants: MerchantItem[],
  sales: SaleItem[],
  factorySales: FactorySaleItem[],
  factoryTransactions: FactoryTransactionItem[],
  assayInspections: AssayInspectionItem[] = []
) => {
  // 0. Prepare Assay Inspections sheet values
  const assayInspectionsValues = [
    [
      'المعرف',
      'التاريخ',
      'اسم العميل',
      'الوزن (جرام)',
      'العيار',
      'سعر الجرام (ج.م)',
      'قيمة الإجمالي (ج.م)',
      'قيمة التحليل (ج.م)',
      'رقم السبيكة',
      'نوع التحليل'
    ],
    ...assayInspections.map(ai => [
      ai.id,
      ai.date,
      ai.clientName,
      ai.weight,
      ai.carat,
      ai.pricePerGram,
      ai.totalPrice,
      ai.assayFee,
      ai.ingotNumber,
      ai.assayType
    ])
  ];

  // 1. Prepare Core Purchases sheet values
  const purchasesValues = [
    [
      'المعرف',
      'التاريخ',
      'اسم العميل',
      'الوزن (جرام)',
      'العيار',
      'سعر الجرام (ج.م)',
      'قيمة الإجمالي (ج.م)',
      'نوع التحليل',
      'قيمة التحليل (ج.م)',
      'المدفوع (ج.م)',
      'الخصم (ج.م)',
      'الباقي (ج.م)',
      'الحالة',
      'اسم المورد المرتبط'
    ],
    ...purchases.map(p => [
      p.id,
      p.date,
      p.clientName,
      p.weight,
      p.carat,
      p.pricePerGram,
      p.totalPrice,
      p.assayType,
      p.assayFee,
      p.paidAmount,
      p.discount,
      p.remaining,
      p.status,
      p.supplierName || ''
    ])
  ];

  // 2. Prepare Core Suppliers sheet values
  const suppliersValues = [
    ['المعرف', 'التاريخ', 'اسم المورد', 'القيمة والمديونية (ج.م)', 'الوزن المشغول (جرام)'],
    ...suppliers.map(s => [
      s.id,
      s.date,
      s.supplierName,
      s.value,
      s.weight
    ])
  ];

  // 3. Prepare Core Merchants sheet values
  const merchantsValues = [
    ['المعرف', 'التاريخ', 'اسم التاجر', 'القيمة والمديونية (ج.م)', 'الوزن المشغول (جرام)'],
    ...merchants.map(m => [
      m.id,
      m.date,
      m.merchantName,
      m.value,
      m.weight
    ])
  ];

  // 4. Prepare Core Sales sheet values
  const salesValues = [
    [
      'المعرف', 
      'التاريخ', 
      'اسم التاجر', 
      'الوزن المباع (جرام)', 
      'العيار', 
      'سعر الجرام (ج.م)', 
      'إجمالي المبيعات (ج.م)', 
      'النقدية المستلمة (ج.م)', 
      'وزن الذهب المستلم (جرام)', 
      'المتبقي المالي (ج.م)', 
      'ملاحظات'
    ],
    ...sales.map(s => [
      s.id,
      s.date,
      s.merchantName,
      s.weight,
      s.carat,
      s.pricePerGram,
      s.totalPrice,
      s.receivedCash,
      s.receivedGold,
      s.remainingCash,
      s.notes || ''
    ])
  ];

  // 5. Prepare Core Factory Sales sheet values
  const factorySalesValues = [
    [
      'المعرف', 
      'التاريخ', 
      'اسم المصنع', 
      'الوزن (جرام)', 
      'العيار بالسهم', 
      'الذهب الصافي (عيار 1000)', 
      'سعر الجرام (ج.م)', 
      'إجمالي المبيعات (ج.م)', 
      'ملاحظات'
    ],
    ...factorySales.map(fs => [
      fs.id,
      fs.date,
      fs.factoryName,
      fs.weight,
      fs.caliberShare,
      fs.fineGoldWeight,
      fs.pricePerGram,
      fs.totalPrice,
      fs.notes || ''
    ])
  ];

  // 6. Prepare Core Factory Safe transactions values
  const factoryTransactionsValues = [
    ['المعرف', 'التاريخ', 'اسم المصنع', 'نوع حركة الخزنة', 'النقدية المسددة ج.م', 'الذهب الصافي المسترد جرام', 'ملاحظات'],
    ...factoryTransactions.map(ft => [
      ft.id,
      ft.date,
      ft.factoryName,
      ft.type,
      ft.amountCash,
      ft.amountGoldFine,
      ft.notes || ''
    ])
  ];

  // Helper to format tab name cleanly (Google Sheet tab title limit is 31 chars)
  const cleanTabTitle = (prefix: string, rawName: string): string => {
    const clean = rawName.replace(/[*?:/\\\[\]]/g, '').trim();
    return `${prefix} - ${clean}`.slice(0, 30);
  };

  // Generate unique list of partners in the current state
  const uniqueSuppliers = Array.from(new Set(suppliers.map(s => s.supplierName.trim()).filter(Boolean)));
  const uniqueMerchants = Array.from(new Set(merchants.map(m => m.merchantName.trim()).filter(Boolean)));
  const uniqueFactories = Array.from(new Set([
    ...factorySales.map(fs => fs.factoryName.trim()),
    ...factoryTransactions.map(ft => ft.factoryName.trim())
  ].filter(Boolean)));
  const uniqueClients = Array.from(new Set(purchases.map(p => p.clientName.trim()).filter(Boolean)));

  // The 7 main dashboard sheets
  const baseTabs = [
    'عمليات الفحص',
    'سجل العمليات',
    'سجل الموردين',
    'سجل التجار',
    'سجل المبيعات',
    'مبيعات المصانع',
    'حركات خزائن المصانع'
  ];

  const requiredTabs = [...baseTabs];
  const customSheetsData: { [title: string]: any[][] } = {};

  // Build Supplier custom sheets
  uniqueSuppliers.forEach(sName => {
    const title = cleanTabTitle('مورد', sName);
    requiredTabs.push(title);

    const sDeposits = suppliers.filter(s => s.supplierName.trim() === sName);
    const sPurchases = purchases.filter(p => p.supplierName?.trim() === sName);

    const dataRows: any[][] = [
      [`كشف حساب تفصيلي للمورد: ${sName}`],
      [],
      ['التاريخ', 'نوع العملية', 'القيمة المالية المسلمة (ج.م)', 'الوزن المشغول/الذهب المورد (جرام)', 'التفاصيل']
    ];

    sDeposits.forEach(d => {
      dataRows.push([d.date, 'إيداع نقدي / توريد ذهب خام من المورد', d.value, d.weight, 'إيداع رصيد بالدفتر']);
    });
    sPurchases.forEach(p => {
      dataRows.push([p.date, `تمويل شراء لعميل: ${p.clientName}`, -(p.paidAmount + p.assayFee), p.weight, `شراء عيار ${p.carat} بسعر ${p.pricePerGram}`]);
    });

    const chronData = dataRows.slice(3).sort((a, b) => String(a[0]).localeCompare(String(b[0])));

    const totalReceivedCash = sDeposits.reduce((sum, d) => sum + d.value, 0);
    const totalSpentCash = sPurchases.reduce((sum, p) => sum + p.paidAmount + p.assayFee, 0);
    const totalGoldBalance = sDeposits.reduce((sum, d) => sum + d.weight, 0) + sPurchases.reduce((sum, p) => sum + p.weight, 0);

    customSheetsData[title] = [
      ...dataRows.slice(0, 3),
      ...chronData,
      [],
      ['إجمالي الإيداعات النقدية:', totalReceivedCash, 'ج.م'],
      ['إجمالي المسحوبات النقدية:', totalSpentCash, 'ج.م'],
      ['صافي الرصيد المالي المتبقي بميزانية المورد:', totalReceivedCash - totalSpentCash, 'ج.م'],
      ['إجمالي رصيد الذهب المتراكم عهدة المورد:', totalGoldBalance, 'جرام مشغولات/خام']
    ];
  });

  // Build Merchant custom sheets
  uniqueMerchants.forEach(mName => {
    const title = cleanTabTitle('تاجر', mName);
    requiredTabs.push(title);

    const mGeneral = merchants.filter(m => m.merchantName.trim().toLowerCase() === mName.toLowerCase());
    const mSales = sales.filter(s => s.merchantName.trim().toLowerCase() === mName.toLowerCase());

    const dataRows: any[][] = [
      [`كشف حساب تفصيلي للتاجر: ${mName}`],
      [],
      ['التاريخ', 'نوع العملية', 'المبلغ المالي ج.م', 'الوزن المشغول المباع (جرام)', 'الذهب الكسر/السداد المسترد (جرام)', 'تفاصيل']
    ];

    mGeneral.forEach(g => {
      dataRows.push([g.date, 'إيداع دفعات بالخزينة كاش', g.value, 0, g.weight, 'رصيد إضافي مسدد']);
    });
    mSales.forEach(s => {
      dataRows.push([s.date, 'شراء ذهب منا (فاتورة بيع)', -s.totalPrice, s.weight, 0, `سعر ${s.pricePerGram}، عيار ${s.carat}، سدد ${s.receivedCash} ج.م`]);
      if (s.receivedCash > 0) {
        dataRows.push([s.date, 'دفعة سداد نقدي للمبيعات', s.receivedCash, 0, 0, 'مسدد نقداً للفاتورة']);
      }
      if (s.receivedGold > 0) {
        dataRows.push([s.date, 'تسوية سداد بذهب كسر ومسبوكات', 0, 0, s.receivedGold, 'مسدد بذهب لكسر الفاتورة']);
      }
    });

    const chronData = dataRows.slice(3).sort((a, b) => String(a[0]).localeCompare(String(b[0])));

    const totalGeneralCash = mGeneral.reduce((sum, e) => sum + e.value, 0);
    const totalGeneralGold = mGeneral.reduce((sum, e) => sum + e.weight, 0);
    const totalSoldGold = mSales.reduce((sum, s) => sum + s.weight, 0);
    const totalReceivedGoldFromSales = mSales.reduce((sum, s) => sum + s.receivedGold, 0);
    const totalSoldValue = mSales.reduce((sum, s) => sum + s.totalPrice, 0);
    const totalReceivedCashFromSales = mSales.reduce((sum, s) => sum + s.receivedCash, 0);
    const netCashDebt = totalSoldValue - (totalReceivedCashFromSales + totalGeneralCash);
    const netGoldDebt = totalSoldGold - (totalReceivedGoldFromSales + totalGeneralGold);

    customSheetsData[title] = [
      ...dataRows.slice(0, 3),
      ...chronData,
      [],
      ['إجمالي قيمة المبيعات للتاجر:', totalSoldValue, 'ج.م'],
      ['إجمالي المقبوضات النقدية المسددة:', totalReceivedCashFromSales + totalGeneralCash, 'ج.م'],
      ['ميزان المديونية النقدية المتبقية (مطلوب منه):', netCashDebt, 'ج.م'],
      ['إجمالي وزن الذهب المباع له:', totalSoldGold, 'جرام'],
      ['إجمالي وزن كسر الذهب المسدد منه:', totalReceivedGoldFromSales + totalGeneralGold, 'جرام'],
      ['ميزان مديونية الذهب المتبقية (مطلوب منه وزن):', netGoldDebt, 'جرام']
    ];
  });

  // Build Factory custom sheets
  uniqueFactories.forEach(fName => {
    const title = cleanTabTitle('مصنع', fName);
    requiredTabs.push(title);

    const fSales = factorySales.filter(fs => fs.factoryName.trim().toLowerCase() === fName.toLowerCase());
    const fTransactions = factoryTransactions.filter(ft => ft.factoryName.trim().toLowerCase() === fName.toLowerCase());

    const dataRows: any[][] = [
      [`كشف حساب تفصيلي للمصنع: ${fName}`],
      [],
      ['التاريخ', 'نوع الحركة', 'المبلغ المالي ج.م', 'الذهب المورد الصافي (جرام) عيار 1000', 'ملاحظات/تفاصيل']
    ];

    fSales.forEach(fs => {
      dataRows.push([fs.date, 'فاتورة بيع للمصنع (تصدير ذهب غفل)', -fs.totalPrice, fs.fineGoldWeight, `وزن ${fs.weight} جرام، عيار سهم ${fs.caliberShare} بسعر ${fs.pricePerGram}`]);
    });
    fTransactions.forEach(ft => {
      dataRows.push([ft.date, ft.type, ft.amountCash, ft.amountGoldFine, ft.notes || 'تسوية بحركة خزنة']);
    });

    const chronData = dataRows.slice(3).sort((a, b) => String(a[0]).localeCompare(String(b[0])));

    const totalSoldValue = fSales.reduce((sum, fs) => sum + fs.totalPrice, 0);
    const totalFineGoldWeight = fSales.reduce((sum, fs) => sum + fs.fineGoldWeight, 0);
    const totalReceivedCash = fTransactions.filter(t => t.type === 'استلام كاش').reduce((sum, t) => sum + t.amountCash, 0);
    const totalReceivedGoldFine = fTransactions.filter(t => t.type === 'استلام ذهب صافي').reduce((sum, t) => sum + t.amountGoldFine, 0);
    const totalStartingBalanceCash = fTransactions.filter(t => t.type === 'رصيد أول المدة').reduce((sum, t) => sum + t.amountCash, 0);
    const totalStartingBalanceGoldFine = fTransactions.filter(t => t.type === 'رصيد أول المدة').reduce((sum, t) => sum + t.amountGoldFine, 0);
    const netCashDebt = totalSoldValue - (totalReceivedCash + totalStartingBalanceCash);
    const netGoldDebt = totalFineGoldWeight - (totalReceivedGoldFine + totalStartingBalanceGoldFine);

    customSheetsData[title] = [
      ...dataRows.slice(0, 3),
      ...chronData,
      [],
      ['إجمالي قيمة مبيعات المصنع:', totalSoldValue, 'ج.م'],
      ['إجمالي المقبوضات النقدية والبداية المسددة:', totalReceivedCash + totalStartingBalanceCash, 'ج.م'],
      ['صافي مديونيتنا النقدية طرف المصنع (مستحق لنا):', netCashDebt, 'ج.م'],
      ['إجمالي وزن الذهب الصافي المسلم للمصنع:', totalFineGoldWeight, 'جرام صافي عيار 1000'],
      ['إجمالي وزن الذهب الصافي المسترد والبداية:', totalReceivedGoldFine + totalStartingBalanceGoldFine, 'جرام صافي عيار 1000'],
      ['صافي عهدة الذهب الصافي المتبقية المطلوب سدادها:', netGoldDebt, 'جرام صافي عيار 1000']
    ];
  });

  // Build Client custom sheets
  uniqueClients.forEach(cName => {
    const title = cleanTabTitle('عميل', cName);
    requiredTabs.push(title);

    const cPurchases = purchases.filter(p => p.clientName.trim() === cName);

    const dataRows: any[][] = [
      [`كشف مشتريات الذهب اليومية للعميل: ${cName}`],
      [],
      ['التاريخ', 'الوزن (جرام)', 'العيار', 'سعر الجرام ج.م', 'قيمة الإجمالي ج.م', 'المدفوع ج.م', 'المتبقي ج.م', 'الحالة']
    ];

    cPurchases.forEach(p => {
      dataRows.push([p.date, p.weight, p.carat, p.pricePerGram, p.totalPrice, p.paidAmount, p.remaining, p.status]);
    });

    const chronData = dataRows.slice(3).sort((a, b) => String(a[0]).localeCompare(String(b[0])));

    const totalWeight = cPurchases.reduce((sum, p) => sum + p.weight, 0);
    const totalCost = cPurchases.reduce((sum, p) => sum + p.totalPrice, 0);
    const totalPaid = cPurchases.reduce((sum, p) => sum + p.paidAmount, 0);
    const totalRemaining = cPurchases.reduce((sum, p) => sum + p.remaining, 0);

    customSheetsData[title] = [
      ...dataRows.slice(0, 3),
      ...chronData,
      [],
      ['إجمالي الوزن المشترى:', totalWeight, 'جرام'],
      ['إجمالي القيمة الحسابية:', totalCost, 'ج.م'],
      ['إجمالي المبالغ المسددة:', totalPaid, 'ج.م'],
      ['إجمالي المديونية المتبقية بذمته:', totalRemaining, 'ج.م']
    ];
  });

  // 1. Fetch spreadsheet metadata
  const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!metaRes.ok) {
    throw new Error('Spreadsheet not found or access denied in Google Drive.');
  }

  const metaData = await metaRes.json();
  const existingTitles = (metaData.sheets || []).map((s: any) => s.properties.title);

  // 2. Add missing worksheets
  const missingTabs = requiredTabs.filter(t => !existingTitles.includes(t));

  if (missingTabs.length > 0) {
    const addSheetsRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        requests: missingTabs.map(title => ({
          addSheet: { properties: { title } }
        }))
      })
    });
    if (!addSheetsRes.ok) {
      console.warn('Could not add some individual sheets in batchUpdate:', await addSheetsRes.text());
    }
  }

  // 3. Clear all active ranges to prevent residual old rows
  for (const tab of requiredTabs) {
    try {
      await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(tab + '!A1:Z5000')}:clear`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (e) {
      console.warn('Could not clear tab', tab, e);
    }
  }

  // 4. Assemble values content
  const batchData: Array<{ range: string; values: any[][] }> = [
    { range: 'عمليات الفحص!A1', values: assayInspectionsValues },
    { range: 'سجل العمليات!A1', values: purchasesValues },
    { range: 'سجل الموردين!A1', values: suppliersValues },
    { range: 'سجل التجار!A1', values: merchantsValues },
    { range: 'سجل المبيعات!A1', values: salesValues },
    { range: 'مبيعات المصانع!A1', values: factorySalesValues },
    { range: 'حركات خزائن المصانع!A1', values: factoryTransactionsValues }
  ];

  // Add individual sheets content
  Object.keys(customSheetsData).forEach(tabTitle => {
    batchData.push({
      range: `${tabTitle}!A1`,
      values: customSheetsData[tabTitle]
    });
  });

  // 5. Write data in batch
  const uploadRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: batchData
    })
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text();
    throw new Error(`Data write failed: ${errText}`);
  }
};

/**
 * Standard compatibility wrapper for pushToGoogleSheets calling the full sync engine
 */
export const pushToGoogleSheets = async (
  token: string,
  spreadsheetId: string,
  purchases: PurchaseItem[],
  suppliers: SupplierItem[],
  merchants: MerchantItem[]
) => {
  // Gracefully fallback sales, factorySales, and factoryTransactions to empty if not supplied
  await pushAllClientsToGoogleSheets(
    token,
    spreadsheetId,
    purchases,
    suppliers,
    merchants,
    [], // empty sales
    [], // empty factory sales
    [], // empty factory transactions
    []  // empty assayInspections
  );
};

/**
 * Fetch and parse data from Google Sheets to sync back into the app
 */
export const pullFromGoogleSheets = async (
  token: string,
  spreadsheetId: string
): Promise<{
  purchases: PurchaseItem[];
  suppliers: SupplierItem[];
  merchants: MerchantItem[];
  sales: SaleItem[];
  factorySales: FactorySaleItem[];
  factoryTransactions: FactoryTransactionItem[];
  assayInspections: AssayInspectionItem[];
}> => {
  // First, fetch sheet metadata to know which worksheets are present
  const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  
  if (!metaRes.ok) {
    throw new Error('Failed to read spreadsheet worksheets metadata.');
  }

  const metaData = await metaRes.json();
  const existingTitles: string[] = (metaData.sheets || []).map((s: any) => s.properties.title);

  // Match optimal names or fallback to old names
  let purchasesTitle = 'سجل العمليات';
  if (!existingTitles.includes(purchasesTitle)) {
    if (existingTitles.includes('المشتريات')) purchasesTitle = 'المشتريات';
    else if (existingTitles.includes('مشتريات الذهب اليومية')) purchasesTitle = 'مشتريات الذهب اليومية';
  }

  let suppliersTitle = 'سجل الموردين';
  if (!existingTitles.includes(suppliersTitle)) {
    if (existingTitles.includes('الموردين')) suppliersTitle = 'الموردين';
    else if (existingTitles.includes('سجل قائمة الموردين')) suppliersTitle = 'سجل قائمة الموردين';
    else if (existingTitles.includes('سجل المواردين')) suppliersTitle = 'سجل المواردين';
  }

  let merchantsTitle = 'سجل التجار';
  if (!existingTitles.includes(merchantsTitle)) {
    if (existingTitles.includes('التجار')) merchantsTitle = 'التجار';
    else if (existingTitles.includes('سجل قائمة التجار')) merchantsTitle = 'سجل قائمة التجار';
    else if (existingTitles.includes('سجل صاغة التجار')) merchantsTitle = 'سجل صاغة التجار';
  }

  const rangesToFetch: string[] = [];
  if (existingTitles.includes('عمليات الفحص')) rangesToFetch.push('عمليات الفحص!A1:Z2000');
  if (existingTitles.includes(purchasesTitle)) rangesToFetch.push(`${purchasesTitle}!A1:Z2000`);
  if (existingTitles.includes(suppliersTitle)) rangesToFetch.push(`${suppliersTitle}!A1:Z2000`);
  if (existingTitles.includes(merchantsTitle)) rangesToFetch.push(`${merchantsTitle}!A1:Z2000`);
  if (existingTitles.includes('سجل المبيعات')) rangesToFetch.push('سجل المبيعات!A1:Z2000');
  if (existingTitles.includes('مبيعات المصانع')) rangesToFetch.push('مبيعات المصانع!A1:Z2000');
  if (existingTitles.includes('حركات خزائن المصانع')) rangesToFetch.push('حركات خزائن المصانع!A1:Z2000');

  let batchGetUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?ranges=${rangesToFetch.map(encodeURIComponent).join('&ranges=')}`;
  
  const res = await fetch(batchGetUrl, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to read spreadsheet data: ${errText}`);
  }

  const data = await res.json();
  const valueRanges = data.valueRanges || [];

  // Map returned valueRanges to correct datasets based on labels
  const getValuesForRange = (label: string): any[][] => {
    const matched = valueRanges.find((vr: any) => vr.range && vr.range.includes(label));
    return matched ? (matched.values || []) : [];
  };

  const assayInspectionsVal = getValuesForRange('عمليات الفحص');
  const purchasesVal = getValuesForRange(purchasesTitle);
  const suppliersVal = getValuesForRange(suppliersTitle);
  const merchantsVal = getValuesForRange(merchantsTitle);
  const salesVal = getValuesForRange('سجل المبيعات');
  const factorySalesVal = getValuesForRange('مبيعات المصانع');
  const factoryTransactionsVal = getValuesForRange('حركات خزائن المصانع');

  // Parse assayInspections
  const parsedAssayInspections: AssayInspectionItem[] = [];
  if (assayInspectionsVal.length > 1) {
    const rows = assayInspectionsVal.slice(1);
    rows.forEach((row: any) => {
      if (row[1] || row[2]) {
        parsedAssayInspections.push({
          id: row[0] || String(Date.now() + Math.random()),
          date: row[1] || new Date().toISOString().split('T')[0],
          clientName: row[2] || '',
          weight: parseFloat(row[3]) || 0,
          carat: row[4] || '21',
          pricePerGram: parseFloat(row[5]) || 0,
          totalPrice: parseFloat(row[6]) || 0,
          assayFee: parseFloat(row[7]) || 0,
          ingotNumber: row[8] || '',
          assayType: row[9] === 'XRF' ? 'XRF' : 'بلدي'
        });
      }
    });
  }

  // Parse purchases
  const parsedPurchases: PurchaseItem[] = [];
  if (purchasesVal.length > 1) {
    const rows = purchasesVal.slice(1);
    rows.forEach((row: any) => {
      if (row[1] || row[2]) {
        parsedPurchases.push({
          id: row[0] || String(Date.now() + Math.random()),
          date: row[1] || new Date().toISOString().split('T')[0],
          clientName: row[2] || '',
          weight: parseFloat(row[3]) || 0,
          carat: row[4] || '21',
          pricePerGram: parseFloat(row[5]) || 0,
          totalPrice: parseFloat(row[6]) || 0,
          assayType: row[7] === 'XRF' ? 'XRF' : 'بلدي',
          assayFee: parseFloat(row[8]) || 0,
          paidAmount: parseFloat(row[9]) || 0,
          discount: parseFloat(row[10]) || 0,
          remaining: parseFloat(row[11]) || 0,
          status: row[12] || 'مكتمل',
          supplierName: row[13] || ''
        });
      }
    });
  }

  // Parse suppliers
  const parsedSuppliers: SupplierItem[] = [];
  if (suppliersVal.length > 1) {
    const rows = suppliersVal.slice(1);
    rows.forEach((row: any) => {
      if (row[1] || row[2]) {
        parsedSuppliers.push({
          id: row[0] || String(Date.now() + Math.random()),
          date: row[1] || new Date().toISOString().split('T')[0],
          supplierName: row[2] || '',
          value: parseFloat(row[3]) || 0,
          weight: parseFloat(row[4]) || 0
        });
      }
    });
  }

  // Parse merchants
  const parsedMerchants: MerchantItem[] = [];
  if (merchantsVal.length > 1) {
    const rows = merchantsVal.slice(1);
    rows.forEach((row: any) => {
      if (row[1] || row[2]) {
        parsedMerchants.push({
          id: row[0] || String(Date.now() + Math.random()),
          date: row[1] || new Date().toISOString().split('T')[0],
          merchantName: row[2] || '',
          value: parseFloat(row[3]) || 0,
          weight: parseFloat(row[4]) || 0
        });
      }
    });
  }

  // Parse sales
  const parsedSales: SaleItem[] = [];
  if (salesVal.length > 1) {
    const rows = salesVal.slice(1);
    rows.forEach((row: any) => {
      if (row[1] || row[2]) {
        parsedSales.push({
          id: row[0] || String(Date.now() + Math.random()),
          date: row[1] || new Date().toISOString().split('T')[0],
          merchantName: row[2] || '',
          weight: parseFloat(row[3]) || 0,
          carat: row[4] || '21',
          pricePerGram: parseFloat(row[5]) || 0,
          totalPrice: parseFloat(row[6]) || 0,
          receivedCash: parseFloat(row[7]) || 0,
          receivedGold: parseFloat(row[8]) || 0,
          remainingCash: parseFloat(row[9]) || 0,
          remainingGold: 0,
          notes: row[10] || ''
        });
      }
    });
  }

  // Parse factory sales
  const parsedFactorySales: FactorySaleItem[] = [];
  if (factorySalesVal.length > 1) {
    const rows = factorySalesVal.slice(1);
    rows.forEach((row: any) => {
      if (row[1] || row[2]) {
        parsedFactorySales.push({
          id: row[0] || String(Date.now() + Math.random()),
          date: row[1] || new Date().toISOString().split('T')[0],
          factoryName: row[2] || '',
          weight: parseFloat(row[3]) || 0,
          caliberShare: parseFloat(row[4]) || 0,
          fineGoldWeight: parseFloat(row[5]) || 0,
          pricePerGram: parseFloat(row[6]) || 0,
          totalPrice: parseFloat(row[7]) || 0,
          notes: row[8] || ''
        });
      }
    });
  }

  // Parse factory transactions
  const parsedFactoryTransactions: FactoryTransactionItem[] = [];
  if (factoryTransactionsVal.length > 1) {
    const rows = factoryTransactionsVal.slice(1);
    rows.forEach((row: any) => {
      if (row[1] || row[2]) {
        let rawType = row[3] || 'استلام كاش';
        let parsedType: 'استلام كاش' | 'استلام ذهب صافي' | 'رصيد أول المدة' = 'استلام كاش';
        if (rawType === 'استلام ذهب صافي') parsedType = 'استلام ذهب صافي';
        else if (rawType === 'رصيد أول المدة') parsedType = 'رصيد أول المدة';

        parsedFactoryTransactions.push({
          id: row[0] || String(Date.now() + Math.random()),
          date: row[1] || new Date().toISOString().split('T')[0],
          factoryName: row[2] || '',
          type: parsedType,
          amountCash: parseFloat(row[4]) || 0,
          amountGoldFine: parseFloat(row[5]) || 0,
          notes: row[6] || ''
        });
      }
    });
  }

  return {
    purchases: parsedPurchases,
    suppliers: parsedSuppliers,
    merchants: parsedMerchants,
    sales: parsedSales,
    factorySales: parsedFactorySales,
    factoryTransactions: parsedFactoryTransactions,
    assayInspections: parsedAssayInspections
  };
};

/**
 * Fetch the worksheets properties (titles and sheetIds/gids) for the spreadsheet
 */
export const fetchSpreadsheetWorksheets = async (
  token: string,
  spreadsheetId: string
): Promise<Array<{ title: string; sheetId: number }>> => {
  try {
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties(title,sheetId))`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      throw new Error('Failed to fetch spreadsheet worksheets.');
    }
    const data = await res.json();
    return (data.sheets || []).map((s: any) => ({
      title: s.properties.title as string,
      sheetId: s.properties.sheetId as number
    }));
  } catch (err) {
    console.error('fetchSpreadsheetWorksheets error:', err);
    return [];
  }
};

