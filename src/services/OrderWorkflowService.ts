// ============================================================
// OrderWorkflowService - Implements the full flowchart logic
// ============================================================

import { IQuoteItem } from "../types.js";
import { Order, Quote, Invoice, OrderRepository, RequisitionRepository, Requisition } from "../models/Order.js";
import { ProductCatalog } from "../models/Product.js";
import { IdGenerator } from "../utils/IdGenerator.js";

export type WorkflowResult<T = void> =
  | { success: true; data: T; message: string }
  | { success: false; message: string };

export class OrderWorkflowService {
  private static instance: OrderWorkflowService;
  private readonly orderRepo: OrderRepository;
  private readonly requisitionRepo: RequisitionRepository;
  private readonly catalog: ProductCatalog;

  private constructor() {
    this.orderRepo = OrderRepository.getInstance();
    this.requisitionRepo = RequisitionRepository.getInstance();
    this.catalog = ProductCatalog.getInstance();
  }

  public static getInstance(): OrderWorkflowService {
    if (!OrderWorkflowService.instance) {
      OrderWorkflowService.instance = new OrderWorkflowService();
    }
    return OrderWorkflowService.instance;
  }

  // ── STEP 1: Shipping Office prepares requisition ──────────

  public prepareRequisition(
    shippingOfficer: string,
    description: string,
    items: Array<{ productId: string; quantity: number }>,
    priority: "LOW" | "MEDIUM" | "HIGH"
  ): WorkflowResult<{ requisition: Requisition; order: Order }> {
    const productItems = items.map((item) => {
      const product = this.catalog.findById(item.productId);
      if (!product) throw new Error(`Product not found: ${item.productId}`);
      return {
        productId: item.productId,
        productName: product.name,
        quantity: item.quantity,
      };
    });

    const requisition = new Requisition(shippingOfficer, description, productItems, priority);
    this.requisitionRepo.save(requisition);

    const quoteItems: IQuoteItem[] = productItems.map((pi) => {
      const p = this.catalog.findById(pi.productId)!;
      return {
        productId: pi.productId,
        productName: p.name,
        quantity: pi.quantity,
        unitPrice: p.unitPrice,
        totalPrice: p.unitPrice * pi.quantity,
      };
    });

    const order = new Order(requisition.id, shippingOfficer, quoteItems);
    order.shippingOffice = shippingOfficer;
    order.transition("QUOTE_REQUESTED", shippingOfficer, "SHIPPING_OFFICE", "Requisición preparada");
    this.orderRepo.save(order);

    return { success: true, data: { requisition, order }, message: "Requisición creada exitosamente" };
  }

  // ── STEP 2: Buyer Agent prepares RFQ ──────────────────────

  public buyerAgentPrepareRFQ(
    orderId: string,
    buyerAgent: string,
    needsReview: boolean
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "QUOTE_REQUESTED") return { success: false, message: "Estado inválido para esta operación" };

    order.buyerAgent = buyerAgent;
    order.needsSupervisorReview = needsReview;

    if (needsReview) {
      order.transition("QUOTE_UNDER_REVIEW", buyerAgent, "BUYER_AGENT", "RFQ requiere revisión del supervisor");
    } else {
      order.transition("QUOTE_SENT", buyerAgent, "BUYER_AGENT", "RFQ enviada directamente al vendedor");
    }

    this.orderRepo.save(order);
    return { success: true, data: order, message: needsReview ? "Enviado a revisión del supervisor" : "RFQ enviada al vendedor" };
  }

  // ── STEP 3: Supervisor evaluates and approves ─────────────

  public supervisorEvaluate(
    orderId: string,
    supervisor: string,
    approves: boolean,
    notes: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "QUOTE_UNDER_REVIEW") return { success: false, message: "Estado inválido para esta operación" };

    order.supervisor = supervisor;

    if (approves) {
      order.transition("QUOTE_SENT", supervisor, "SUPERVISOR", `Aprobado: ${notes}`);
    } else {
      order.transition("QUOTE_REJECTED", supervisor, "SUPERVISOR", `Rechazado: ${notes}`);
    }

    this.orderRepo.save(order);
    return {
      success: true,
      data: order,
      message: approves ? "Solicitud aprobada y enviada al vendedor" : "Solicitud rechazada",
    };
  }

  // ── STEP 4: Seller reviews quotation request ──────────────

  public sellerReviewQuotationRequest(
    orderId: string,
    seller: string,
    decidesToQuote: boolean,
    notes: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "QUOTE_SENT") return { success: false, message: "Estado inválido" };

    order.seller = seller;

    if (decidesToQuote) {
      order.transition("QUOTE_APPROVED", seller, "SELLER", `Vendedor decide cotizar: ${notes}`);
    } else {
      order.transition("QUOTE_DECLINED", seller, "SELLER", `Vendedor rechaza cotizar: ${notes}`);
    }

    this.orderRepo.save(order);
    return { success: true, data: order, message: decidesToQuote ? "Procede a preparar cotización" : "Vendedor rechazó cotizar" };
  }

  // ── STEP 5: Seller prepares actual quote ──────────────────

  public sellerPrepareQuote(
    orderId: string,
    seller: string,
    items: IQuoteItem[],
    notes: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "QUOTE_APPROVED") return { success: false, message: "Estado inválido" };

    const quote = new Quote(orderId, items, notes);
    order.quote = quote;
    order.transition("QUOTE_SENT", seller, "SELLER", "Cotización preparada y enviada");
    this.orderRepo.save(order);

    return { success: true, data: order, message: "Cotización enviada al comprador" };
  }

  // ── STEP 6: Buyer reviews actual quote ────────────────────

  public buyerReviewActualQuote(
    orderId: string,
    buyerAgent: string,
    isAcceptable: boolean,
    notes: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (!order.quote) return { success: false, message: "No hay cotización para revisar" };

    if (isAcceptable) {
      order.transition("ORDER_PLACED", buyerAgent, "BUYER_AGENT", `Cotización aceptada: ${notes}`);
    } else {
      order.transition("QUOTE_DECLINED", buyerAgent, "BUYER_AGENT", `Cotización rechazada - se solicita respuesta: ${notes}`);
    }

    this.orderRepo.save(order);
    return {
      success: true,
      data: order,
      message: isAcceptable ? "Orden colocada" : "Cotización rechazada, se envía respuesta al vendedor",
    };
  }

  // ── STEP 7: Seller analyzes quote response ────────────────

  public sellerAnalyzeQuoteResponse(
    orderId: string,
    seller: string,
    revisedItems: IQuoteItem[],
    notes: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };

    const revisedQuote = new Quote(orderId, revisedItems, notes, true);
    order.quote = revisedQuote;
    order.transition("QUOTE_SENT", seller, "SELLER", `Cotización revisada: ${notes}`);
    this.orderRepo.save(order);

    return { success: true, data: order, message: "Cotización revisada enviada" };
  }

  // ── STEP 8: Seller order review ───────────────────────────

  public sellerOrderReview(
    orderId: string,
    seller: string,
    isAcceptable: boolean,
    notes: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "ORDER_PLACED") return { success: false, message: "Estado inválido" };

    if (isAcceptable) {
      order.transition("ORDER_ACCEPTED", seller, "SELLER", `Pedido aceptado: ${notes}`);
    } else {
      order.transition("ORDER_REJECTED", seller, "SELLER", `Pedido rechazado: ${notes}`);
    }

    this.orderRepo.save(order);
    return { success: true, data: order, message: isAcceptable ? "Pedido aceptado" : "Pedido rechazado con cotización revisada" };
  }

  // ── STEP 9: Seller fulfills order ─────────────────────────

  public sellerFulfillOrder(
    orderId: string,
    seller: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "ORDER_ACCEPTED") return { success: false, message: "Estado inválido" };

    order.transition("FULFILLING", seller, "SELLER", "Preparando pedido para despacho");
    this.orderRepo.save(order);
    return { success: true, data: order, message: "Pedido en proceso de preparación" };
  }

  // ── STEP 10: Generate invoice ─────────────────────────────

  public generateInvoice(
    orderId: string,
    seller: string,
    deliveryNote: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "FULFILLING") return { success: false, message: "Estado inválido" };

    const amount = order.quote?.totalAmount ?? order.products.reduce((s, p) => s + p.totalPrice, 0);
    const invoice = new Invoice(orderId, amount, deliveryNote);
    order.invoice = invoice;
    order.transition("INVOICED", seller, "SELLER", `Factura generada: ${invoice.id}`);
    this.orderRepo.save(order);

    return { success: true, data: order, message: "Factura generada exitosamente" };
  }

  // ── STEP 11: Receive payment ──────────────────────────────

  public receivePayment(
    orderId: string,
    seller: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "INVOICED") return { success: false, message: "Estado inválido" };

    if (order.invoice) {
      (order.invoice as Invoice).isPaid = true;
    }

    order.transition("PAYMENT_RECEIVED", seller, "SELLER", "Pago recibido del cliente");
    this.orderRepo.save(order);

    return { success: true, data: order, message: "Pago recibido" };
  }

  // ── STEP 12: Receive agent receives product ───────────────

  public receiveAgentConfirmDelivery(
    orderId: string,
    receiveAgent: string,
    notes: string
  ): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "PAYMENT_RECEIVED") return { success: false, message: "Estado inválido" };

    order.receiveAgent = receiveAgent;
    order.transition("DELIVERED", receiveAgent, "RECEIVE_AGENT", `Producto recibido: ${notes}`);
    this.orderRepo.save(order);

    return { success: true, data: order, message: "Producto recibido y entregado" };
  }

  // ── STEP 13: Complete order ───────────────────────────────

  public completeOrder(orderId: string, receiveAgent: string): WorkflowResult<Order> {
    const order = this.orderRepo.findById(orderId);
    if (!order) return { success: false, message: "Pedido no encontrado" };
    if (order.status !== "DELIVERED") return { success: false, message: "Estado inválido" };

    order.transition("COMPLETED", receiveAgent, "RECEIVE_AGENT", "Pedido completado satisfactoriamente");
    this.orderRepo.save(order);

    return { success: true, data: order, message: "¡Pedido completado!" };
  }

  // ── Helpers ───────────────────────────────────────────────

  public getAllOrders(): Order[] {
    return this.orderRepo.getAll();
  }

  public getOrderById(id: string): Order | null {
    return this.orderRepo.findById(id);
  }

  public getOrdersByStatus(status: import("../types.js").OrderStatus): Order[] {
    return this.orderRepo.findByStatus(status);
  }

  public getStats(): Record<string, number> {
    const orders = this.orderRepo.getAll();
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "PENDING_REQUISITION").length,
      inProgress: orders.filter((o) =>
        ["QUOTE_REQUESTED", "QUOTE_UNDER_REVIEW", "QUOTE_APPROVED", "QUOTE_SENT",
         "ORDER_PLACED", "ORDER_REVIEW", "ORDER_ACCEPTED", "FULFILLING", "INVOICED", "PAYMENT_RECEIVED"].includes(o.status)
      ).length,
      delivered: orders.filter((o) => o.status === "DELIVERED").length,
      completed: orders.filter((o) => o.status === "COMPLETED").length,
      rejected: orders.filter((o) =>
        ["QUOTE_REJECTED", "QUOTE_DECLINED", "ORDER_REJECTED"].includes(o.status)
      ).length,
    };
  }
}
