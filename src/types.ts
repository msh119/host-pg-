/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PurchaseItem {
  id: string;
  date: string;         // التاريخ
  clientName: string;   // اسم العميل
  weight: number;       // الوزن
  carat: string;        // العيار (مثال: 18، 21، 24)
  pricePerGram: number; // سعر الجرام
  totalPrice: number;   // قيمة الاجمالي
  assayType: 'بلدي' | 'XRF'; // نوع التحليل
  assayFee: number;     // قيمة التحليل
  paidAmount: number;   // المدفوع
  discount: number;     // الخصم
  remaining: number;    // الباقي
  status: string;       // الحالة
  supplierId?: string;  // معرف المورد المرتبط (الممول للعملية)
  supplierName?: string;// اسم المورد المرتبط
}

export interface SupplierItem {
  id: string;
  date: string;         // التاريخ
  supplierName: string; // اسم المورد
  value: number;        // القيمة
  weight: number;       // الوزن
}

export interface SaleItem {
  id: string;
  date: string;         // تاريخ البيع
  merchantName: string; // اسم التاجر
  weight: number;       // وزن الذهب المباع (جرام)
  carat: string;        // العيار (18، 21، 24)
  pricePerGram: number; // سعر البيع للجرام
  totalPrice: number;   // إجمالي سعر البيع
  receivedCash: number; // النقدية المدفوعة/المستلمة (الداخلة للخزينة المالية)
  receivedGold: number; // وزن الذهب كسر/السبائك المستلم كمقابل (الداخل للخزينة الذهبية)
  remainingCash: number;// المتبقي المالي المديونية
  remainingGold: number;// المتبقي الذهبي إن وجد
  notes?: string;       // ملاحظات
}

export interface MerchantItem {
  id: string;
  date: string;         // التاريخ
  merchantName: string; // اسم التاجر
  value: number;        // القيمة
  weight: number;       // الوزن
}

export interface FactorySaleItem {
  id: string;
  date: string;          // التاريخ
  factoryName: string;   // اسم المصنع
  weight: number;        // الوزن (جرام)
  caliberShare: number;  // العيار ب السهم (مثال: 999.9)
  pricePerGram: number;  // سعر الجرام
  totalPrice: number;    // الإجمالي
  fineGoldWeight: number;// الذهب الصافي بالسهم (الوزن * العيار / 1000)
  notes?: string;        // ملاحظات
}

export interface FactoryTransactionItem {
  id: string;
  date: string;          // التاريخ
  factoryName: string;   // اسم المصنع
  type: 'استلام كاش' | 'استلام ذهب صافي' | 'رصيد أول المدة'; // نوع الحركة بالخزنة
  amountCash: number;    // القيمة النقدية المستلمة (ج.م)
  amountGoldFine: number;// وزن الذهب الصافي المستلم (جرام)
  notes?: string;        // ملاحظات
}

export interface AssayInspectionItem {
  id: string;
  date: string;         // التاريخ
  clientName: string;   // اسم العميل
  weight: number;       // الوزن
  carat: string;        // العيار (مثال: 18، 21، 24)
  pricePerGram: number; // سعر الجرام
  totalPrice: number;   // الاجمالي (الوزن * سعر الجرام)
  assayFee: number;     // قيمة التحليل
  ingotNumber: string;  // رقم السبيكة
  assayType: 'بلدي' | 'XRF'; // نوع التحليل
}

