export type FeeFrequency = "ONE_TIME" | "MONTHLY";
export type DiscountType = "NONE" | "PERCENT" | "FIXED";
export type BillStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID" | "WAIVED";
export type PaymentMethod = "CASH" | "BANK" | "CHEQUE" | "ONLINE";
// The actual ASP.NET decimal DTOs serialize as plain JSON numbers.
export interface FeeHead {
  id: string;
  name: string;
  code: string;
  classId: string | null;
  amount: number;
  frequency: FeeFrequency;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface FeeHeadInput {
  name: string;
  code: string;
  classId: string | null;
  amount: number;
  frequency: FeeFrequency;
  isActive: boolean;
}
export interface FeeStudent {
  id: string;
  admissionNo: string;
  name: string;
  fatherName: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
}
export interface FeePlanItem {
  id: string;
  feeHead: FeeHead;
  discountType: DiscountType;
  discountValue: number;
  discountReason: string | null;
  effectiveAmount: number;
}
export interface StudentFeePlan {
  student: FeeStudent;
  items: FeePlanItem[];
}
export interface FeePlanInput {
  items: {
    feeHeadId: string;
    discountType: DiscountType;
    discountValue: number;
    discountReason?: string;
  }[];
}
export interface GenerateBillsInput {
  mode: FeeFrequency;
  year?: number;
  month?: number;
  classId?: string;
  studentId?: string;
  dueDate?: string;
}
export interface GenerateBillsResult {
  created: number;
  skipped: number;
}
export interface Bill {
  id: string;
  billNo: string;
  student: FeeStudent;
  frequency: FeeFrequency;
  year: number;
  month: number;
  dueDate: string;
  status: BillStatus;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  paidAmount: number;
  createdAt: string;
  updatedAt: string;
}
export interface BillItem {
  id: string;
  feeHeadId: string;
  headName: string;
  headCode: string;
  amount: number;
  discountAmount: number;
  netAmount: number;
}
export interface BillAllocation {
  paymentId: string;
  receiptNo: string;
  amount: number;
  paidAt: string;
  method: PaymentMethod;
}
export interface BillDetail {
  bill: Bill;
  items: BillItem[];
  allocations: BillAllocation[];
}
export interface Payment {
  id: string;
  receiptNo: string;
  student: FeeStudent;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  receivedByUserId: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  allocations: { billId: string; billNo: string; amount: number }[];
}
export interface PaymentInput {
  studentId: string;
  amount: number;
  method: PaymentMethod;
  note?: string;
  allocations?: { billId: string; amount: number }[];
}
export interface Defaulter {
  student: FeeStudent;
  overdueCount: number;
  totalDue: number;
  oldestDueDate: string;
}
export interface BillFilters {
  studentId?: string;
  classId?: string;
  year?: number;
  month?: number;
  status?: BillStatus;
  page?: number;
  pageSize?: number;
}
export interface PaymentFilters {
  studentId?: string;
  year?: number;
  month?: number;
  page?: number;
  pageSize?: number;
}
export interface DefaulterFilters {
  classId?: string;
  year?: number;
  month?: number;
  asOf?: string;
  page?: number;
  pageSize?: number;
}
export interface StudentRoll {
  id: string;
  rollNo: number | null;
}
