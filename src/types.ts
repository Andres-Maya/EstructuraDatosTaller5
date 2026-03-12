// ============================================================
// TIENDA DE DOÑA ROSA - Order Management System
// TypeScript 5.9.3 - Clean Architecture with OOP
// ============================================================

export type OrderStatus =
  | "PENDING_REQUISITION"
  | "QUOTE_REQUESTED"
  | "QUOTE_UNDER_REVIEW"
  | "QUOTE_APPROVED"
  | "QUOTE_REJECTED"
  | "QUOTE_SENT"
  | "QUOTE_ACCEPTED"
  | "QUOTE_DECLINED"
  | "ORDER_PLACED"
  | "ORDER_REVIEW"
  | "ORDER_ACCEPTED"
  | "ORDER_REJECTED"
  | "FULFILLING"
  | "INVOICED"
  | "PAYMENT_RECEIVED"
  | "DELIVERED"
  | "COMPLETED";

export type UserRole =
  | "SHIPPING_OFFICE"
  | "BUYER_AGENT"
  | "SUPERVISOR"
  | "SELLER"
  | "RECEIVE_AGENT";

export interface IProduct {
  id: string;
  name: string;
  description: string;
  unitPrice: number;
  stock: number;
  category: string;
}

export interface IQuoteItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface IQuote {
  id: string;
  orderId: string;
  items: IQuoteItem[];
  totalAmount: number;
  validUntil: Date;
  notes: string;
  createdAt: Date;
  isRevised: boolean;
}

export interface IOrder {
  id: string;
  requisitionId: string;
  status: OrderStatus;
  buyerAgent: string;
  supervisor: string;
  seller: string;
  receiveAgent: string;
  shippingOffice: string;
  products: IQuoteItem[];
  quote: IQuote | null;
  invoice: IInvoice | null;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
  needsSupervisorReview: boolean;
  history: IOrderHistoryEntry[];
}

export interface IRequisition {
  id: string;
  requestedBy: string;
  description: string;
  products: Array<{ productId: string; quantity: number; productName: string }>;
  priority: "LOW" | "MEDIUM" | "HIGH";
  createdAt: Date;
}

export interface IInvoice {
  id: string;
  orderId: string;
  amount: number;
  deliveryNote: string;
  issuedAt: Date;
  isPaid: boolean;
}

export interface IOrderHistoryEntry {
  timestamp: Date;
  status: OrderStatus;
  actor: string;
  role: UserRole;
  notes: string;
}

export interface IUser {
  id: string;
  name: string;
  role: UserRole;
  email: string;
}
