import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';
import { PurchaseItem, SupplierItem, MerchantItem } from './types';

// Initialize Firebase App for Google Authentication (reusing workspace configuration)
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Google Sign-In Provider with required Google Sheets & Drive scopes
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.addScope('https://www.googleapis.com/auth/drive.file');

// In-memory token caching (Crucial: do NOT store tokens in localStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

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
      cachedAccessToken = null;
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
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Auth Sign-In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

/**
 * Perform Sign Out and clear cached tokens
 */
export const logoutGoogle = async () => {
  await auth.signOut();
  cachedAccessToken = null;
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
  const ranges = ['سجل العمليات!A1:Z1000', 'سجل الموردين!A1:Z1000', 'سجل التجار!A1:Z1000'];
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
 * Push app state to Google Sheets
 */
export const pushToGoogleSheets = async (
  token: string,
  spreadsheetId: string,
  purchases: PurchaseItem[],
  suppliers: SupplierItem[],
  merchants: MerchantItem[]
) => {
  // 1. Prepare Purchases data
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
      'الحالة'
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
      p.status
    ])
  ];

  // 2. Prepare Suppliers data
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

  // 3. Prepare Merchants data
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

  // Force sheet structure (creation if missing sheet sheets list)
  // To avoid crash, let's post values. To make sure tabs exist, we can fetch metadata first.
  const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  
  if (!metaRes.ok) {
    throw new Error('Spreadsheet not found or access denied.');
  }

  const metaData = await metaRes.json();
  const existingTitles = (metaData.sheets || []).map((s: any) => s.properties.title);

  // If missing worksheets, add them
  const sheetsToAdd = [];
  if (!existingTitles.includes('سجل العمليات')) sheetsToAdd.push('سجل العمليات');
  if (!existingTitles.includes('سجل الموردين')) sheetsToAdd.push('سجل الموردين');
  if (!existingTitles.includes('سجل التجار')) sheetsToAdd.push('سجل التجار');

  if (sheetsToAdd.length > 0) {
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        requests: sheetsToAdd.map(title => ({
          addSheet: { properties: { title } }
        }))
      })
    });
  }

  // Clear existing ranges to avoid remaining old data
  await clearRanges(token, spreadsheetId);

  // Push datasets
  const batchData = [
    { range: 'سجل العمليات!A1', values: purchasesValues },
    { range: 'سجل الموردين!A1', values: suppliersValues },
    { range: 'سجل التجار!A1', values: merchantsValues }
  ];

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
 * Fetch and parse data from Google Sheets to sync back into the app
 */
export const pullFromGoogleSheets = async (
  token: string,
  spreadsheetId: string
): Promise<{
  purchases: PurchaseItem[];
  suppliers: SupplierItem[];
  merchants: MerchantItem[];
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

  const ranges = [
    `${purchasesTitle}!A1:Z1000`,
    `${suppliersTitle}!A1:Z1000`,
    `${merchantsTitle}!A1:Z1000`
  ];
  
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?ranges=${ranges.map(encodeURIComponent).join('&ranges=')}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to read spreadsheet data: ${errText}`);
  }

  const data = await res.json();
  const valueRanges = data.valueRanges || [];

  const purchasesVal = valueRanges[0]?.values || [];
  const suppliersVal = valueRanges[1]?.values || [];
  const merchantsVal = valueRanges[2]?.values || [];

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
          status: row[12] || 'مكتمل'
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

  return {
    purchases: parsedPurchases,
    suppliers: parsedSuppliers,
    merchants: parsedMerchants
  };
};
