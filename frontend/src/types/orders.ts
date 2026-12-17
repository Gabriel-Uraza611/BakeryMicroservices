export type OrderType = 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
export type OrderState = 'OPEN' | 'PAID' | 'CANCELLED';

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  typeName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface OrderSummary {
  id: number;
  workdayId: number;
  cashierId: number;
  orderType: OrderType;
  tableNumber: number | null;
  customerLabel: string | null;
  state: OrderState;
  deliveryFee: number;
  total: number;
  createdAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
}

export interface Order extends OrderSummary {
  items: OrderItem[];
}

export interface CreateOrderRequest {
  orderType: OrderType;
  tableNumber: number | null;
}

export interface AddOrderItemRequest {
  productId: number;
  quantity: number;
}

export interface UpdateOrderItemRequest {
  quantity: number;
}

export interface Workday {
  id: number;
  date: string;
  openedAt: string;
  closedAt: string | null;
  closedBy: number | null;
  state: 'OPEN' | 'CLOSED';
}

export interface WorkdayAccess {
  canEnterCashier: boolean;
  canStart: boolean;
  workdayState: 'OPEN' | 'CLOSED' | null;
  message: string | null;
  startTime: string;
  closeTime: string;
}

export interface DailyStats {
  workdayId: number;
  date: string;
  state: 'OPEN' | 'CLOSED';
  totalOrdersPaid: number;
  totalProductsSold: number;
  totalSales: number;
  averageTicket: number;
}

export interface ProductStats {
  productId: number;
  productName: string;
  typeName: string;
  unitsSold: number;
  ordersCount: number;
  revenue: number;
}

export interface HourStats {
  hour: number;
  ordersCount: number;
  sales: number;
}

export interface StatsSummary {
  workdayId: number;
  date: string;
  totalOrdersPaid: number;
  totalProductsSold: number;
  totalSales: number;
  averageTicket: number;
  mostSoldProduct: ProductStats | null;
  leastSoldProduct: ProductStats | null;
  products: ProductStats[];
  ordersByHour: HourStats[];
}
