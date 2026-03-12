// ============================================================
// Order, Quote, Invoice, Requisition Classes
// ============================================================

import {
  IOrder,
  IQuote,
  IQuoteItem,
  IInvoice,
  IRequisition,
  IOrderHistoryEntry,
  OrderStatus,
  UserRole,
} from "../types.js";
import { IdGenerator } from "../utils/IdGenerator.js";
import { LinkedList } from "../data-structures/LinkedList.js";

// ─── Requisition ───────────────────────────────────────────

export class Requisition implements IRequisition {
  public readonly id: string;
  public requestedBy: string;
  public description: string;
  public products: Array<{ productId: string; quantity: number; productName: string }>;
  public priority: "LOW" | "MEDIUM" | "HIGH";
  public readonly createdAt: Date;

  constructor(
    requestedBy: string,
    description: string,
    products: Array<{ productId: string; quantity: number; productName: string }>,
    priority: "LOW" | "MEDIUM" | "HIGH" = "MEDIUM"
  ) {
    this.id = IdGenerator.generate("REQ");
    this.requestedBy = requestedBy;
    this.description = description;
    this.products = products;
    this.priority = priority;
    this.createdAt = new Date();
  }
}

// ─── Quote ─────────────────────────────────────────────────

export class Quote implements IQuote {
  public readonly id: string;
  public orderId: string;
  public items: IQuoteItem[];
  public totalAmount: number;
  public validUntil: Date;
  public notes: string;
  public readonly createdAt: Date;
  public isRevised: boolean;

  constructor(orderId: string, items: IQuoteItem[], notes: string = "", isRevised: boolean = false) {
    this.id = IdGenerator.generate("QT");
    this.orderId = orderId;
    this.items = items;
    this.totalAmount = items.reduce((sum, i) => sum + i.totalPrice, 0);
    const valid = new Date();
    valid.setDate(valid.getDate() + 7);
    this.validUntil = valid;
    this.notes = notes;
    this.createdAt = new Date();
    this.isRevised = isRevised;
  }
}

// ─── Invoice ───────────────────────────────────────────────

export class Invoice implements IInvoice {
  public readonly id: string;
  public orderId: string;
  public amount: number;
  public deliveryNote: string;
  public readonly issuedAt: Date;
  public isPaid: boolean;

  constructor(orderId: string, amount: number, deliveryNote: string) {
    this.id = IdGenerator.generate("INV");
    this.orderId = orderId;
    this.amount = amount;
    this.deliveryNote = deliveryNote;
    this.issuedAt = new Date();
    this.isPaid = false;
  }

  public markAsPaid(): void {
    this.isPaid = true;
  }
}

// ─── Order ─────────────────────────────────────────────────

export class Order implements IOrder {
  public readonly id: string;
  public requisitionId: string;
  public status: OrderStatus;
  public buyerAgent: string;
  public supervisor: string;
  public seller: string;
  public receiveAgent: string;
  public shippingOffice: string;
  public products: IQuoteItem[];
  public quote: IQuote | null;
  public invoice: IInvoice | null;
  public notes: string;
  public readonly createdAt: Date;
  public updatedAt: Date;
  public needsSupervisorReview: boolean;
  public history: IOrderHistoryEntry[];

  constructor(
    requisitionId: string,
    shippingOffice: string,
    products: IQuoteItem[],
    needsSupervisorReview: boolean = false
  ) {
    this.id = IdGenerator.generate("ORD");
    this.requisitionId = requisitionId;
    this.status = "PENDING_REQUISITION";
    this.buyerAgent = "";
    this.supervisor = "";
    this.seller = "";
    this.receiveAgent = "";
    this.shippingOffice = shippingOffice;
    this.products = products;
    this.quote = null;
    this.invoice = null;
    this.notes = "";
    this.createdAt = new Date();
    this.updatedAt = new Date();
    this.needsSupervisorReview = needsSupervisorReview;
    this.history = [];
  }

  public transition(
    newStatus: OrderStatus,
    actor: string,
    role: UserRole,
    notes: string = ""
  ): void {
    const entry: IOrderHistoryEntry = {
      timestamp: new Date(),
      status: newStatus,
      actor,
      role,
      notes,
    };
    this.history.push(entry);
    this.status = newStatus;
    this.updatedAt = new Date();
  }
}

// ─── Order Repository (LinkedList-backed) ──────────────────

export class OrderRepository {
  private static instance: OrderRepository;
  private orders: LinkedList<Order> = new LinkedList<Order>();

  private constructor() {}

  public static getInstance(): OrderRepository {
    if (!OrderRepository.instance) {
      OrderRepository.instance = new OrderRepository();
    }
    return OrderRepository.instance;
  }

  public save(order: Order): void {
    const exists = this.orders.find((o) => o.id === order.id);
    if (exists) {
      this.orders.update((o) => o.id === order.id, () => order);
    } else {
      this.orders.append(order);
    }
  }

  public findById(id: string): Order | null {
    return this.orders.find((o) => o.id === id);
  }

  public findByStatus(status: OrderStatus): Order[] {
    return this.orders.filter((o) => o.status === status);
  }

  public getAll(): Order[] {
    return this.orders.toArray();
  }

  public delete(id: string): boolean {
    return this.orders.remove((o) => o.id === id);
  }

  public get count(): number {
    return this.orders.size;
  }

  public getStats(): Record<OrderStatus, number> {
    const stats = {} as Record<OrderStatus, number>;
    this.orders.forEach((o) => {
      stats[o.status] = (stats[o.status] ?? 0) + 1;
    });
    return stats;
  }
}

// ─── Requisition Repository (LinkedList-backed) ────────────

export class RequisitionRepository {
  private static instance: RequisitionRepository;
  private requisitions: LinkedList<Requisition> = new LinkedList<Requisition>();

  private constructor() {}

  public static getInstance(): RequisitionRepository {
    if (!RequisitionRepository.instance) {
      RequisitionRepository.instance = new RequisitionRepository();
    }
    return RequisitionRepository.instance;
  }

  public save(req: Requisition): void {
    this.requisitions.append(req);
  }

  public findById(id: string): Requisition | null {
    return this.requisitions.find((r) => r.id === id);
  }

  public getAll(): Requisition[] {
    return this.requisitions.toArray();
  }

  public get count(): number {
    return this.requisitions.size;
  }
}
