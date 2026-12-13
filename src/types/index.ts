// TypeScript types mirroring ASP.NET Core DTOs for Dhillon Dhaba

export interface UserDto {
  id: number;
  phone: string;
  name?: string | null;
  email?: string | null;
  role: string;
  profileComplete: boolean;
}

export interface OtpRequestDto {
  phone: string;
  deviceId: string;
}

export interface OtpRequestResponseDto {
  success: boolean;
  message: string;
  expiresInSeconds: number;
  retryAfterSeconds: number;
}

export interface OtpVerifyDto {
  phone: string;
  otp: string;
  deviceId: string;
  platform: 'android' | 'ios' | 'web';
  fcmToken?: string | null;
}

export interface OtpVerifyResponseDto {
  success: boolean;
  isNewUser: boolean;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserDto;
}

export interface VariantDto {
  id: number;
  name: string;
  price: number;
  isDefault: boolean;
}

export interface AddonOptionDto {
  id: number;
  name: string;
  priceDelta: number;
}

export interface AddonGroupDto {
  id: number;
  name: string;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  options: AddonOptionDto[];
}

export interface MenuItemSummaryDto {
  id: number;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  isVeg: boolean;
  spiceLevel: 'mild' | 'medium' | 'hot' | 'spicy' | 'not_applicable' | string;
  basePrice: number;
  tags: string[];
  variants: VariantDto[];
  addonGroups: AddonGroupDto[];
  isAvailable?: boolean;
}

export interface CategoryWithItemsDto {
  id: number;
  name: string;
  sortOrder: number;
  items: MenuItemSummaryDto[];
}

export interface MenuItemDetailDto extends MenuItemSummaryDto {
  categoryId: number;
  categoryName: string;
  isAvailable: boolean;
}

export interface UpdateMenuItemDto {
  name?: string;
  description?: string;
  imageUrl?: string;
  isVeg?: boolean;
  spiceLevel?: string;
  isAvailable?: boolean;
  basePrice?: number;
  tags?: string[];
}

export interface AdminMenuItemResponseDto {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  isVeg: boolean;
  spiceLevel: string;
  isAvailable: boolean;
  basePrice: number;
  variantCount: number;
  addonGroupCount: number;
}

export interface CartAddonLineDto {
  id: number;
  name: string;
  priceDelta: number;
}

export interface CartItemResponseDto {
  id: number;
  itemId: number;
  itemName: string;
  itemImageUrl?: string | null;
  variantId?: number | null;
  variantName?: string | null;
  quantity: number;
  unitPrice: number;
  addons: CartAddonLineDto[];
  lineTotal: number;
  itemNote?: string | null;
}

export interface CartResponseDto {
  cartId: number;
  outletId?: number | null;
  items: CartItemResponseDto[];
  itemCount: number;
  itemTotal: number;
  appliedCouponCode?: string | null;
}

export interface CreateCartItemDto {
  itemId: number;
  variantId?: number | null;
  quantity: number;
  addons: number[];
  itemNote?: string | null;
}

export interface UpdateCartItemDto {
  quantity?: number;
  addons?: number[];
  itemNote?: string | null;
}

export interface CartSummaryDto {
  itemTotal: number;
  deliveryFee: number;
  packagingFee: number;
  taxes: number;
  discountAmount: number;
  totalAmount: number;
  appliedCouponCode?: string | null;
  couponMessage?: string | null;
}

export interface AddressResponseDto {
  id: number;
  label: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  isDefault: boolean;
}

export interface CreateAddressDto {
  label: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
}

export interface UpdateAddressDto {
  label?: string;
  line1?: string;
  line2?: string | null;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
}

export interface OutletResponseDto {
  id: number;
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  opensAt: string;
  closesAt: string;
  isDeliveryEnabled: boolean;
  isPickupEnabled: boolean;
  deliveryRadiusKm: number;
  avgPrepTimeMinutes?: number;
  status: string;
  upiId?: string;
}

export interface OutletStatusDto {
  outletId: number;
  isOpen: boolean;
  reason: string;
  estimatedWaitMinutes?: number | null;
  opensAt: string;
  closesAt: string;
}

export interface OrderItemAddonSnapshotDto {
  id: number;
  name: string;
  priceDelta: number;
}

export interface OrderItemResponseDto {
  id: number;
  itemId: number;
  itemName: string;
  variantId?: number | null;
  variantName?: string | null;
  quantity: number;
  unitPrice: number;
  addons: OrderItemAddonSnapshotDto[];
  subtotal: number;
}

export interface OrderStatusHistoryDto {
  status: string;
  changedAt: string;
  note?: string | null;
}

export interface OrderSummaryDto {
  id: number;
  orderNumber: string;
  status: 'placed' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled' | string;
  orderType: 'delivery' | 'pickup' | string;
  itemCount: number;
  totalAmount: number;
  placedAt: string;
}

export interface OrderDetailDto {
  id: number;
  orderNumber: string;
  status: 'placed' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled' | string;
  orderType: 'delivery' | 'pickup' | string;
  outletId: number;
  items: OrderItemResponseDto[];
  itemTotal: number;
  deliveryFee: number;
  packagingFee: number;
  discountAmount: number;
  taxes: number;
  totalAmount: number;
  appliedCouponCode?: string | null;
  paymentMethod: 'cod' | 'online' | string;
  paymentStatus: 'pending' | 'success' | 'failed' | string;
  deliveryAddressLine1?: string | null;
  deliveryAddressLine2?: string | null;
  deliveryCity?: string | null;
  deliveryState?: string | null;
  deliveryPincode?: string | null;
  specialInstructions?: string | null;
  placedAt: string;
  estimatedDeliveryTime?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  statusHistory: OrderStatusHistoryDto[];
}

export interface CreateOrderDto {
  orderType: 'delivery' | 'pickup';
  deliveryAddressId?: number | null;
  paymentMethod: 'cod' | 'online';
  specialInstructions?: string | null;
  paymentStatus?: 'pending' | 'paid';
  transactionId?: string | null;
}

export interface CreatePaymentIntentDto {
  orderId: number;
  method: 'upi' | 'card' | 'netbanking' | 'wallet';
}

export interface PaymentIntentResponseDto {
  paymentId: number;
  providerOrderId: string;
  provider: string;
  amount: number;
  currency: string;
  clientCheckoutData: Record<string, string>;
}

export interface CreateReviewDto {
  rating: number;
  foodRating?: number | null;
  deliveryRating?: number | null;
  comment?: string | null;
}

export interface ReviewResponseDto {
  id: number;
  orderId: number;
  reviewerName: string;
  rating: number;
  foodRating?: number | null;
  deliveryRating?: number | null;
  comment?: string | null;
  createdAt: string;
}

export interface OutletRatingSummaryDto {
  averageRating?: number | null;
  averageFoodRating?: number | null;
  averageDeliveryRating?: number | null;
  totalReviews: number;
}

export interface PagedReviewsDto {
  summary: OutletRatingSummaryDto;
  reviews: ReviewResponseDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ApiErrorResponse {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

// --- Admin DTOs ---

export interface CreateVariantDto {
  name: string;
  price: number;
  isDefault: boolean;
}

export interface CreateAddonOptionDto {
  name: string;
  priceDelta: number;
}

export interface CreateAddonGroupDto {
  name: string;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  options: CreateAddonOptionDto[];
}

export interface CreateMenuItemDto {
  outletId: number;
  categoryId: number;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  isVeg: boolean;
  spiceLevel: 'mild' | 'medium' | 'hot' | string;
  isAvailable: boolean;
  basePrice: number;
  tags: string[];
  variants: CreateVariantDto[];
  addonGroups: CreateAddonGroupDto[];
}

export interface UpdateMenuItemDto {
  name?: string;
  description?: string;
  imageUrl?: string;
  isVeg?: boolean;
  spiceLevel?: string;
  isAvailable?: boolean;
  basePrice?: number;
  tags?: string[];
}

export interface AdminMenuItemResponseDto {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  isVeg: boolean;
  spiceLevel: string;
  isAvailable: boolean;
  basePrice: number;
  variantCount: number;
  addonGroupCount: number;
  tags?: string[];
  variants?: VariantDto[];
  addonGroups?: AddonGroupDto[];
}

export interface UploadImageResponseDto {
  success: boolean;
  imageUrl: string;
  fileName: string;
  fileSize: number;
}

export interface CreateCategoryDto {
  outletId: number;
  name: string;
  sortOrder: number;
}

export interface UpdateCategoryDto {
  name?: string;
  sortOrder?: number;
  outletId?: number;
  isActive?: boolean;
}

export interface UpdateCategoryStatusDto {
  isActive: boolean;
}

export interface CategoryResponseDto {
  id: number;
  outletId?: number;
  name: string;
  sortOrder: number;
  isActive?: boolean;
  itemCount?: number;
}

export interface UpdateOrderStatusDto {
  status: 'placed' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  note?: string;
}

export interface AdminPagedOrdersDto {
  orders: OrderDetailDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface CategorySalesDto {
  categoryId: number;
  categoryName: string;
  totalQuantity: number;
  totalRevenue: number;
}

export interface TopSellingItemDto {
  itemId: number;
  itemName: string;
  totalQuantity: number;
  totalRevenue: number;
}

export interface SalesAnalyticsDto {
  range: string;
  from: string;
  to: string;
  totalOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalRevenue?: number;
  grossSales?: number;
  averageOrderValue?: number;
  totalItemsSold?: number;
  netSales?: number;
  discountTotal?: number;
  deliveryFeesTotal?: number;
  categoryBreakdown?: CategorySalesDto[];
  topSellingItems?: TopSellingItemDto[];
}

// --- Admin Users & Roles DTOs ---

export interface AdminUserResponseDto {
  id: number;
  phone: string;
  name?: string | null;
  email?: string | null;
  role: 'admin' | 'staff' | 'rider' | 'customer' | string;
  roleDisplayName?: string | null;
  isActive: boolean;
  isDeleted?: boolean;
  deletedAt?: string | null;
  createdAt: string;
}

export interface CreateUserDto {
  phone: string;
  name?: string;
  email?: string;
  role: string;
  isActive?: boolean;
}

export interface UpdateAdminUserDto {
  name?: string;
  email?: string;
  role?: string;
  isActive?: boolean;
}

export interface UpdateUserRoleDto {
  role: 'admin' | 'staff' | 'rider' | 'customer' | string;
}

export interface RoleResponseDto {
  id: number;
  name: string;
  displayName: string;
  description?: string;
  permissions: string[];
  isSystem: boolean;
  isActive: boolean;
  isDeleted?: boolean;
  deletedAt?: string | null;
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoleDto {
  name: string;
  displayName: string;
  description?: string;
  permissions?: string[];
}

export interface UpdateRoleDto {
  displayName?: string;
  description?: string;
  permissions?: string[];
  isActive?: boolean;
}

export interface PermissionDto {
  key: string;
  name: string;
  description: string;
}

export interface PermissionGroupDto {
  module: string;
  permissions: PermissionDto[];
}

// --- Admin Coupons DTOs ---

export interface CreateCouponDto {
  code: string;
  description?: string;
  discountType: 'flat' | 'percent';
  discountValue: number;
  minOrderValue?: number;
  maxDiscount?: number | null;
  validFrom: string;
  validTo: string;
  usageLimitPerUser?: number;
  isActive?: boolean;
}

export interface UpdateCouponDto {
  description?: string;
  discountType?: 'flat' | 'percent';
  discountValue?: number;
  minOrderValue?: number;
  maxDiscount?: number | null;
  validFrom?: string;
  validTo?: string;
  usageLimitPerUser?: number;
  isActive?: boolean;
}

export interface CouponResponseDto {
  id: number;
  code: string;
  description?: string | null;
  discountType: 'flat' | 'percent' | string;
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number | null;
  validFrom: string;
  validTo: string;
  usageLimitPerUser?: number;
  isActive: boolean;
}

// --- Admin Outlets DTOs ---

export interface CreateOutletDto {
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  opensAt: string;
  closesAt: string;
  isDeliveryEnabled: boolean;
  isPickupEnabled: boolean;
  deliveryRadiusKm: number;
  status: 'open' | 'closed' | 'temporarily_paused' | string;
  upiId?: string;
}

export interface UpdateOutletDto {
  name?: string;
  phone?: string;
  address?: string;
  city?: string;
  pincode?: string;
  status?: 'open' | 'closed' | 'temporarily_paused' | string;
  opensAt?: string;
  closesAt?: string;
  isDeliveryEnabled?: boolean;
  isPickupEnabled?: boolean;
  deliveryRadiusKm?: number;
  avgPrepTimeMinutes?: number;
  upiId?: string;
}



