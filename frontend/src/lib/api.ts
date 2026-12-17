import type { ApiErrorPayload, LoginRequest, LoginResponse } from '@/types/auth';
import type { CreateProductRequest, Product, ProductType, CreateProductTypeRequest, UpdateProductRequest, UpdateProductTypeRequest } from '@/types/catalog';
import type { AddOrderItemRequest, CreateOrderRequest, DailyStats, Order, OrderSummary, StatsSummary, UpdateOrderItemRequest, Workday, WorkdayAccess } from '@/types/orders';
import type { CreateUserRequest, ManagedUser, UpdateUserPasswordRequest, UpdateUserRequest, UserRole } from '@/types/users';

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(
  /\/$/,
  '',
);

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    isRecord(value) && Object.values(value).every((entry) => typeof entry === 'string')
  );
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' });

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`);
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiError(
      'No se pudo conectar con el servidor. Verifica que el gateway esté activo.',
      0,
    );
  }

  const text = await response.text();
  let payload: unknown = null;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const data: ApiErrorPayload = isRecord(payload) ? payload : {};
    const message =
      typeof data.message === 'string' && data.message.trim().length > 0
        ? data.message
        : `Error ${response.status}`;
    const fieldErrors = isStringRecord(data.fieldErrors) ? data.fieldErrors : undefined;

    throw new ApiError(message, response.status, fieldErrors);
  }

  return payload as T;
}

export function login(credentials: LoginRequest) {
  return apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

export function startCurrentWorkday(token: string) {
  return apiRequest<Workday>('/api/workdays/current/start', {
    method: 'POST',
    token,
  });
}

export function getProducts(token: string) {
  return apiRequest<Product[]>('/api/products', { token });
}

export function getProductTypes(token: string) {
  return apiRequest<ProductType[]>('/api/product-types', { token });
}

export function createProductType(token: string, productType: CreateProductTypeRequest) {
  return apiRequest<ProductType>('/api/product-types', {
    method: 'POST',
    body: productType,
    token,
  });
}

export function updateProductType(token: string, typeId: number, productType: UpdateProductTypeRequest) {
  return apiRequest<ProductType>(`/api/product-types/${typeId}`, {
    method: 'PUT',
    body: productType,
    token,
  });
}

export function createProduct(token: string, product: CreateProductRequest) {
  return apiRequest<Product>('/api/products', {
    method: 'POST',
    body: product,
    token,
  });
}

export function updateProduct(token: string, productId: number, product: UpdateProductRequest) {
  return apiRequest<Product>(`/api/products/${productId}`, {
    method: 'PUT',
    body: product,
    token,
  });
}

export function deleteProduct(token: string, productId: number) {
  return apiRequest<void>(`/api/products/${productId}`, {
    method: 'DELETE',
    token,
  });
}

export function getCurrentWorkday(token: string) {
  return apiRequest<Workday>('/api/workdays/current', { token });
}

export function getWorkdayAccess(token: string) {
  return apiRequest<WorkdayAccess>('/api/workdays/access', { token });
}

export function getWorkdayStats(token: string, from: string, to: string) {
  const params = new URLSearchParams({ from, to });
  return apiRequest<DailyStats[]>(`/api/stats/workdays?${params}`, { token });
}

export function getStatsSummary(token: string, workdayId: number) {
  const params = new URLSearchParams({ workdayId: workdayId.toString() });
  return apiRequest<StatsSummary>(`/api/stats/summary?${params}`, { token });
}

export function getOrders(token: string, workdayId: number) {
  const params = new URLSearchParams({ workdayId: workdayId.toString() });
  return apiRequest<OrderSummary[]>(`/api/orders?${params}`, { token });
}

export function getOrder(token: string, orderId: number) {
  return apiRequest<Order>(`/api/orders/${orderId}`, { token });
}

export function createOrder(token: string, order: CreateOrderRequest) {
  return apiRequest<Order>('/api/orders', { method: 'POST', body: order, token });
}

export function addOrderItem(token: string, orderId: number, item: AddOrderItemRequest) {
  return apiRequest<Order>(`/api/orders/${orderId}/items`, { method: 'POST', body: item, token });
}

export function updateOrderItem(token: string, orderId: number, itemId: number, item: UpdateOrderItemRequest) {
  return apiRequest<Order>(`/api/orders/${orderId}/items/${itemId}`, { method: 'PUT', body: item, token });
}

export function deleteOrderItem(token: string, orderId: number, itemId: number) {
  return apiRequest<Order>(`/api/orders/${orderId}/items/${itemId}`, { method: 'DELETE', token });
}

export function payOrder(token: string, orderId: number) {
  return apiRequest<Order>(`/api/orders/${orderId}/pay`, { method: 'PATCH', token });
}

export function cancelOrder(token: string, orderId: number) {
  return apiRequest<Order>(`/api/orders/${orderId}/cancel`, { method: 'PATCH', token });
}

export function closeCurrentWorkday(token: string, confirmation: string) {
  return apiRequest<Workday>('/api/workdays/current/close', {
    method: 'POST',
    body: { confirmation },
    token,
  });
}

export function getUsers(token: string) {
  return apiRequest<ManagedUser[]>('/api/users', { token });
}

export function getUserRoles(token: string) {
  return apiRequest<UserRole[]>('/api/roles', { token });
}

export function createUser(token: string, user: CreateUserRequest) {
  return apiRequest<ManagedUser>('/api/users', { method: 'POST', body: user, token });
}

export function updateUser(token: string, userId: number, user: UpdateUserRequest) {
  return apiRequest<ManagedUser>(`/api/users/${userId}`, { method: 'PUT', body: user, token });
}

export function updateUserPassword(token: string, userId: number, request: UpdateUserPasswordRequest) {
  return apiRequest<void>(`/api/users/${userId}/password`, { method: 'PATCH', body: request, token });
}

export function deleteUser(token: string, userId: number) {
  return apiRequest<void>(`/api/users/${userId}`, { method: 'DELETE', token });
}
