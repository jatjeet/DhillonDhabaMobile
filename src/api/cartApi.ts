import { apiClient, getDemoMode } from './client';
import {
  CartResponseDto,
  CreateCartItemDto,
  UpdateCartItemDto,
  CartSummaryDto,
  CouponResponseDto,
} from '../types';
import { availableCoupons } from './mockData';

export const cartApi = {
  async getCart(): Promise<CartResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return {
        cartId: 1,
        outletId: 1,
        items: [],
        itemCount: 0,
        itemTotal: 0,
      };
    }
    const res = await apiClient.get<CartResponseDto>('/v1/cart');
    return res.data;
  },

  async addItem(dto: CreateCartItemDto): Promise<CartResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return { cartId: 1, items: [], itemCount: 1, itemTotal: 0 };
    }
    const res = await apiClient.post<CartResponseDto>('/v1/cart/items', dto);
    return res.data;
  },

  async updateItem(cartItemId: number, dto: UpdateCartItemDto): Promise<CartResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return { cartId: 1, items: [], itemCount: 1, itemTotal: 0 };
    }
    const res = await apiClient.patch<CartResponseDto>(`/v1/cart/items/${cartItemId}`, dto);
    return res.data;
  },

  async removeItem(cartItemId: number): Promise<CartResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return { cartId: 1, items: [], itemCount: 0, itemTotal: 0 };
    }
    const res = await apiClient.delete<CartResponseDto>(`/v1/cart/items/${cartItemId}`);
    return res.data;
  },

  async clearCart(): Promise<void> {
    const isDemo = await getDemoMode();
    if (isDemo) return;
    await apiClient.delete('/v1/cart');
  },

  async applyCoupon(code: string): Promise<CartSummaryDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return {
        itemTotal: 0,
        deliveryFee: 0,
        packagingFee: 0,
        taxes: 0,
        discountAmount: 50,
        totalAmount: 0,
        appliedCouponCode: code,
      };
    }
    const res = await apiClient.post<CartSummaryDto>('/v1/cart/apply-coupon', { code });
    return res.data;
  },

  async removeCoupon(): Promise<CartSummaryDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return {
        itemTotal: 0,
        deliveryFee: 40,
        packagingFee: 10,
        taxes: 0,
        discountAmount: 0,
        totalAmount: 50,
        appliedCouponCode: null,
      };
    }
    const res = await apiClient.delete<CartSummaryDto>('/v1/cart/coupon');
    return res.data;
  },

  async getAvailableCoupons(): Promise<CouponResponseDto[]> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return availableCoupons.map((c, idx) => ({
        id: idx + 1,
        code: c.code,
        description: c.description,
        discountType: c.discountPercentage ? 'percent' : 'flat',
        discountValue: c.discountPercentage || c.flatDiscount || 40,
        minOrderValue: c.minOrder || 0,
        maxDiscount: c.maxDiscount || null,
        validFrom: '2026-01-01T00:00:00Z',
        validTo: '2027-12-31T23:59:59Z',
        isActive: true,
      }));
    }
    const res = await apiClient.get<CouponResponseDto[]>('/v1/coupons');
    return Array.isArray(res.data) ? res.data : [];
  },

  async getSummary(): Promise<CartSummaryDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return {
        itemTotal: 0,
        deliveryFee: 40,
        packagingFee: 20,
        taxes: 0,
        discountAmount: 0,
        totalAmount: 60,
      };
    }
    const res = await apiClient.get<CartSummaryDto>('/v1/cart/summary');
    return res.data;
  },
};

