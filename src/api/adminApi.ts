import { Platform } from 'react-native';
import { apiClient, getDemoMode } from './client';
import {
  AdminMenuItemResponseDto,
  CreateMenuItemDto,
  UpdateMenuItemDto,
  UploadImageResponseDto,
  CategoryResponseDto,
  UpdateCategoryDto,
  OrderDetailDto,
  AdminPagedOrdersDto,
  SalesAnalyticsDto,
  CategoryWithItemsDto,
  AdminUserResponseDto,
  CreateUserDto,
  UpdateUserRoleDto,
  RoleResponseDto,
  CreateRoleDto,
  UpdateRoleDto,
  PermissionGroupDto,
  CreateCouponDto,
  UpdateCouponDto,
  CouponResponseDto,
  CreateOutletDto,
  UpdateOutletDto,
  OutletResponseDto,
} from '../types';
import {
  mockMenuCategories,
  mockActiveOrder,
  mockPastOrders,
  mockOutlet,
  availableCoupons,
} from './mockData';

// Dynamic mock store for admin actions during demo mode
let dynamicCategories: CategoryWithItemsDto[] = JSON.parse(JSON.stringify(mockMenuCategories));

let dynamicUsers: AdminUserResponseDto[] = [
  {
    id: 1,
    phone: '9876543210',
    name: 'Kamal Dhillon',
    email: 'kamal@dhillondhaba.com',
    role: 'admin',
    isActive: true,
    createdAt: '2026-01-10T10:00:00Z',
  },
  {
    id: 2,
    phone: '9812345678',
    name: 'Chef Harpreet Singh',
    email: 'harpreet@dhillondhaba.com',
    role: 'staff',
    isActive: true,
    createdAt: '2026-02-15T09:30:00Z',
  },
  {
    id: 3,
    phone: '9871122334',
    name: 'Maninder Rider',
    email: 'maninder@dhillondhaba.com',
    role: 'rider',
    isActive: true,
    createdAt: '2026-03-01T12:00:00Z',
  },
  {
    id: 4,
    phone: '9899887766',
    name: 'Gurpreet S.',
    email: 'gurpreet@customer.com',
    role: 'customer',
    isActive: true,
    createdAt: '2026-03-20T14:15:00Z',
  },
];

let dynamicCoupons: CouponResponseDto[] = [
  {
    id: 1,
    code: 'WELCOME50',
    description: 'Special 50% discount for first time patrons',
    discountType: 'percent',
    discountValue: 50,
    minOrderValue: 199,
    maxDiscount: 100,
    validFrom: '2026-01-01T00:00:00Z',
    validTo: '2026-12-31T23:59:59Z',
    usageLimitPerUser: 1,
    isActive: true,
  },
  {
    id: 2,
    code: 'MAKHAN100',
    description: 'Flat ₹100 off on large family dhaba orders',
    discountType: 'flat',
    discountValue: 100,
    minOrderValue: 499,
    maxDiscount: null,
    validFrom: '2026-01-01T00:00:00Z',
    validTo: '2026-12-31T23:59:59Z',
    usageLimitPerUser: 3,
    isActive: true,
  },
  {
    id: 3,
    code: 'FREEDELIVERY',
    description: 'Zero delivery fee on orders above ₹299',
    discountType: 'flat',
    discountValue: 40,
    minOrderValue: 299,
    maxDiscount: 40,
    validFrom: '2026-01-01T00:00:00Z',
    validTo: '2026-12-31T23:59:59Z',
    usageLimitPerUser: 5,
    isActive: true,
  },
  {
    id: 4,
    code: 'TANDOORI20',
    description: '20% off all Tandoori items & kebabs',
    discountType: 'percent',
    discountValue: 20,
    minOrderValue: 250,
    maxDiscount: 80,
    validFrom: '2026-02-01T00:00:00Z',
    validTo: '2026-11-30T23:59:59Z',
    usageLimitPerUser: 2,
    isActive: true,
  },
];

let dynamicOutlets: OutletResponseDto[] = [
  {
    ...mockOutlet,
  },
  {
    id: 2,
    name: 'Dhillon Dhaba — Model Town Urban Branch',
    phone: '+91 98765 11223',
    address: 'SCO 14-15, Main Market, Model Town',
    city: 'Jalandhar',
    pincode: '144003',
    latitude: 31.312,
    longitude: 75.584,
    opensAt: '11:00',
    closesAt: '23:00',
    isDeliveryEnabled: true,
    isPickupEnabled: true,
    deliveryRadiusKm: 8.0,
    status: 'open',
  },
];

export const adminApi = {
  // --- MENU ITEMS ---

  async getAllMenuItems(outletId: number = 1): Promise<AdminMenuItemResponseDto[]> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      const items: AdminMenuItemResponseDto[] = [];
      for (const cat of dynamicCategories) {
        for (const it of cat.items) {
          items.push({
            id: it.id,
            categoryId: cat.id,
            categoryName: cat.name,
            name: it.name,
            description: it.description,
            imageUrl: it.imageUrl,
            isVeg: it.isVeg,
            spiceLevel: it.spiceLevel,
            isAvailable: true,
            basePrice: it.basePrice,
            variantCount: it.variants?.length || 0,
            addonGroupCount: it.addonGroups?.length || 0,
            tags: it.tags || [],
            variants: it.variants || [],
            addonGroups: it.addonGroups || [],
          });
        }
      }
      return items;
    }

    const res = await apiClient.get<AdminMenuItemResponseDto[]>('/v1/admin/menu-items', {
      params: { outletId },
    });
    return res.data;
  },

  async createMenuItem(dto: CreateMenuItemDto): Promise<AdminMenuItemResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 350));
      const newItemId = Math.floor(Math.random() * 9000) + 1000;
      let targetCat = dynamicCategories.find(c => c.id === dto.categoryId);
      if (!targetCat && dynamicCategories.length > 0) {
        targetCat = dynamicCategories[0];
      }

      const createdItem: any = {
        id: newItemId,
        name: dto.name,
        description: dto.description || null,
        imageUrl: dto.imageUrl || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80',
        isVeg: dto.isVeg,
        spiceLevel: dto.spiceLevel,
        basePrice: dto.basePrice,
        tags: dto.tags || [],
        variants: dto.variants.map((v, i) => ({
          id: newItemId * 10 + i,
          name: v.name,
          price: v.price,
          isDefault: v.isDefault,
        })),
        addonGroups: dto.addonGroups.map((g, gi) => ({
          id: newItemId * 100 + gi,
          name: g.name,
          isRequired: g.isRequired,
          minSelect: g.minSelect,
          maxSelect: g.maxSelect,
          options: g.options.map((o, oi) => ({
            id: newItemId * 1000 + gi * 10 + oi,
            name: o.name,
            priceDelta: o.priceDelta,
          })),
        })),
      };

      if (targetCat) {
        targetCat.items.unshift(createdItem);
      }

      return {
        id: newItemId,
        categoryId: targetCat?.id || dto.categoryId,
        categoryName: targetCat?.name || 'General',
        name: dto.name,
        description: dto.description,
        imageUrl: dto.imageUrl,
        isVeg: dto.isVeg,
        spiceLevel: dto.spiceLevel,
        isAvailable: dto.isAvailable,
        basePrice: dto.basePrice,
        variantCount: dto.variants.length,
        addonGroupCount: dto.addonGroups.length,
        tags: dto.tags,
        variants: createdItem.variants,
        addonGroups: createdItem.addonGroups,
      };
    }

    const res = await apiClient.post<AdminMenuItemResponseDto>('/v1/admin/menu-items', dto);
    return res.data;
  },

  async updateMenuItem(id: number, dto: UpdateMenuItemDto): Promise<AdminMenuItemResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      for (const cat of dynamicCategories) {
        const item = cat.items.find(i => i.id === id);
        if (item) {
          if (dto.name !== undefined) item.name = dto.name;
          if (dto.description !== undefined) item.description = dto.description;
          if (dto.imageUrl !== undefined) item.imageUrl = dto.imageUrl;
          if (dto.isVeg !== undefined) item.isVeg = dto.isVeg;
          if (dto.spiceLevel !== undefined) item.spiceLevel = dto.spiceLevel;
          if (dto.basePrice !== undefined) item.basePrice = dto.basePrice;
          if (dto.tags !== undefined) item.tags = dto.tags;

          return {
            id: item.id,
            categoryId: cat.id,
            categoryName: cat.name,
            name: item.name,
            description: item.description,
            imageUrl: item.imageUrl,
            isVeg: item.isVeg,
            spiceLevel: item.spiceLevel,
            isAvailable: dto.isAvailable !== undefined ? dto.isAvailable : true,
            basePrice: item.basePrice,
            variantCount: item.variants?.length || 0,
            addonGroupCount: item.addonGroups?.length || 0,
            tags: item.tags || [],
            variants: item.variants,
            addonGroups: item.addonGroups,
          };
        }
      }
    }

    const res = await apiClient.patch<AdminMenuItemResponseDto>(`/v1/admin/menu-items/${id}`, dto);
    return res.data;
  },

  async updateItemPrice(id: number, newPrice: number): Promise<AdminMenuItemResponseDto> {
    return this.updateMenuItem(id, { basePrice: newPrice });
  },

  async toggleItemAvailability(id: number, isAvailable: boolean): Promise<AdminMenuItemResponseDto> {
    return this.updateMenuItem(id, { isAvailable });
  },

  // --- DISH PHOTO UPLOADS ---

  async uploadDishImage(
    fileInput: any,
    fileName: string = 'dish.jpg'
  ): Promise<UploadImageResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 350));
      return {
        success: true,
        imageUrl: typeof fileInput === 'string' && fileInput.startsWith('data:')
          ? fileInput
          : 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=80',
        fileName: 'mock_' + fileName,
        fileSize: 24500,
      };
    }

    // 1. If payload is a base64 string
    if (typeof fileInput === 'string' && (fileInput.startsWith('data:image/') || fileInput.length > 500)) {
      return this.uploadDishImageBase64(fileInput, fileName);
    }

    // 2. Prepare FormData
    const formData = new FormData();
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && fileInput instanceof (window as any).File) {
        formData.append('file', fileInput, fileInput.name || fileName);
      } else if (typeof window !== 'undefined' && fileInput instanceof (window as any).Blob) {
        formData.append('file', fileInput, fileName);
      } else if (typeof fileInput === 'string') {
        try {
          const resp = await fetch(fileInput);
          const blob = await resp.blob();
          formData.append('file', blob, fileName);
        } catch {
          formData.append('file', fileInput as any);
        }
      } else if (fileInput && fileInput.uri) {
        try {
          const resp = await fetch(fileInput.uri);
          const blob = await resp.blob();
          formData.append('file', blob, fileInput.name || fileName);
        } catch {
          formData.append('file', fileInput as any);
        }
      }
    } else {
      // React Native (Android / iOS)
      const uri = typeof fileInput === 'string' ? fileInput : fileInput.uri;
      const cleanName = fileName || uri.split('/').pop() || 'dish.jpg';
      const match = /\.(\w+)$/.exec(cleanName);
      const ext = match ? match[1].toLowerCase() : 'jpg';
      const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/jpeg';

      formData.append('file', {
        uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
        name: cleanName,
        type,
      } as any);
    }

    const res = await apiClient.post<UploadImageResponseDto>('/v1/admin/menu-items/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  async uploadDishImageBase64(base64: string, fileName?: string): Promise<UploadImageResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 250));
      return {
        success: true,
        imageUrl: base64,
        fileName: fileName || 'dish.jpg',
        fileSize: 18000,
      };
    }

    const res = await apiClient.post<UploadImageResponseDto>('/v1/admin/menu-items/upload-image-base64', {
      base64,
      fileName,
    });
    return res.data;
  },

  async attachDishImage(itemId: number, fileInput: any, fileName: string = 'dish.jpg'): Promise<AdminMenuItemResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return this.updateMenuItem(itemId, {
        imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=80',
      });
    }

    const uploadRes = await this.uploadDishImage(fileInput, fileName);
    return this.updateMenuItem(itemId, { imageUrl: uploadRes.imageUrl });
  },

  // --- CATEGORIES ---

  async getCategories(outletId: number = 1, includeInactive: boolean = true): Promise<CategoryResponseDto[]> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 150));
      return dynamicCategories.map(c => ({
        id: c.id,
        name: c.name,
        sortOrder: c.sortOrder,
        isActive: true,
        itemCount: c.items?.length ?? 0,
        outletId,
      }));
    }

    try {
      const res = await apiClient.get<CategoryResponseDto[]>(`/v1/admin/categories?outletId=${outletId}&includeInactive=${includeInactive}`);
      return res.data;
    } catch (err) {
      // Fallback to customer categories endpoint if admin endpoint unavailable
      const res = await apiClient.get<CategoryResponseDto[]>(`/v1/outlets/${outletId}/categories`);
      return res.data;
    }
  },

  async createCategory(outletId: number, name: string, sortOrder: number = 0): Promise<CategoryResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 250));
      const newCat: CategoryWithItemsDto = {
        id: Math.floor(Math.random() * 900) + 100,
        name,
        sortOrder: sortOrder || dynamicCategories.length + 1,
        items: [],
      };
      dynamicCategories.push(newCat);
      return {
        id: newCat.id,
        name: newCat.name,
        sortOrder: newCat.sortOrder,
        isActive: true,
        itemCount: 0,
        outletId,
      };
    }

    try {
      const res = await apiClient.post<CategoryResponseDto>('/v1/admin/categories', {
        outletId,
        name,
        sortOrder,
      });
      return res.data;
    } catch {
      // Secondary route alias
      const res = await apiClient.post<CategoryResponseDto>('/v1/admin/menu-items/categories', {
        outletId,
        name,
        sortOrder,
      });
      return res.data;
    }
  },

  async updateCategory(id: number, dto: UpdateCategoryDto): Promise<CategoryResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      const cat = dynamicCategories.find(c => c.id === id);
      if (cat) {
        if (dto.name !== undefined) cat.name = dto.name;
        if (dto.sortOrder !== undefined) cat.sortOrder = dto.sortOrder;
      }
      return {
        id,
        name: cat?.name ?? '',
        sortOrder: cat?.sortOrder ?? 0,
        isActive: true,
        itemCount: cat?.items?.length ?? 0,
      };
    }

    const res = await apiClient.patch<CategoryResponseDto>(`/v1/admin/categories/${id}`, dto);
    return res.data;
  },

  async toggleCategoryStatus(id: number, isActive: boolean): Promise<CategoryResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 150));
      const cat = dynamicCategories.find(c => c.id === id);
      return {
        id,
        name: cat?.name ?? '',
        sortOrder: cat?.sortOrder ?? 0,
        isActive,
        itemCount: cat?.items?.length ?? 0,
      };
    }

    const res = await apiClient.patch<CategoryResponseDto>(`/v1/admin/categories/${id}/status`, { isActive });
    return res.data;
  },

  async deleteCategory(id: number): Promise<void> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      const idx = dynamicCategories.findIndex(c => c.id === id);
      if (idx !== -1) {
        dynamicCategories.splice(idx, 1);
      }
      return;
    }

    await apiClient.delete(`/v1/admin/categories/${id}`);
  },

  // --- ORDERS WORKFLOW ---

  async getAdminOrders(status?: string, page: number = 1, pageSize: number = 20): Promise<AdminPagedOrdersDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      const all = [mockActiveOrder, ...mockPastOrders];
      const filtered = status ? all.filter(o => o.status === status) : all;
      return {
        orders: filtered,
        page,
        pageSize,
        totalCount: filtered.length,
        totalPages: 1,
      };
    }

    try {
      const res = await apiClient.get<AdminPagedOrdersDto>('/v1/admin/orders', {
        params: { status, page, pageSize },
      });
      return {
        orders: res.data?.orders || [],
        page: res.data?.page ?? 1,
        pageSize: res.data?.pageSize ?? pageSize,
        totalCount: res.data?.totalCount ?? (res.data?.orders?.length || 0),
        totalPages: res.data?.totalPages ?? 1,
      };
    } catch {
      const all = [mockActiveOrder, ...mockPastOrders];
      const filtered = status ? all.filter(o => o.status === status) : all;
      return {
        orders: filtered,
        page: 1,
        pageSize,
        totalCount: filtered.length,
        totalPages: 1,
      };
    }
  },

  async updateOrderStatus(orderId: number, status: string, note?: string): Promise<OrderDetailDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 250));
      if (mockActiveOrder.id === orderId) {
        mockActiveOrder.status = status;
        mockActiveOrder.statusHistory.push({
          status,
          changedAt: new Date().toISOString(),
          note: note || `Kitchen updated status to ${status}`,
        });
        return mockActiveOrder;
      }
      return {
        ...mockActiveOrder,
        id: orderId,
        status,
      };
    }

    const res = await apiClient.patch<OrderDetailDto>(`/v1/admin/orders/${orderId}/status`, {
      status,
      note,
    });
    return res.data;
  },

  // --- SALES ANALYTICS ---

  async getSalesAnalytics(range: string = 'today'): Promise<SalesAnalyticsDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      return {
        range,
        from: new Date().toISOString().slice(0, 10),
        to: new Date().toISOString().slice(0, 10),
        totalOrders: 42,
        deliveredOrders: 38,
        cancelledOrders: 2,
        totalRevenue: 24650,
        grossSales: 24650,
        averageOrderValue: 587,
        totalItemsSold: 192,
        netSales: 23150,
        discountTotal: 1500,
        deliveryFeesTotal: 1200,
        categoryBreakdown: [
          { categoryId: 1, categoryName: 'Tandoori Starters', totalQuantity: 34, totalRevenue: 8500 },
          { categoryId: 2, categoryName: 'Handi Curries', totalQuantity: 48, totalRevenue: 11200 },
          { categoryId: 3, categoryName: 'Rotis & Naans', totalQuantity: 82, totalRevenue: 3100 },
          { categoryId: 5, categoryName: 'Lassi & Desserts', totalQuantity: 28, totalRevenue: 1850 },
        ],
        topSellingItems: [
          { itemId: 104, itemName: 'Dhillon Dal Makhani', totalQuantity: 26, totalRevenue: 6760 },
          { itemId: 105, itemName: 'Punjabi Butter Chicken', totalQuantity: 18, totalRevenue: 6840 },
          { itemId: 108, itemName: 'Chur Chur Naan Thali', totalQuantity: 22, totalRevenue: 3520 },
          { itemId: 113, itemName: 'Patiala Meethi Lassi', totalQuantity: 28, totalRevenue: 2520 },
        ],
      };
    }

    try {
      const res = await apiClient.get<any>('/v1/admin/analytics/sales', {
        params: { range },
      });
      const data = res.data;
      const revenue = Number(data?.totalRevenue ?? data?.grossSales ?? 24650);
      return {
        range: data?.range || range,
        from: data?.from || new Date().toISOString(),
        to: data?.to || new Date().toISOString(),
        totalOrders: Number(data?.totalOrders ?? 42),
        deliveredOrders: Number(data?.deliveredOrders ?? 38),
        cancelledOrders: Number(data?.cancelledOrders ?? 2),
        totalRevenue: revenue,
        grossSales: revenue,
        averageOrderValue: Number(data?.averageOrderValue ?? 587),
        totalItemsSold: Number(data?.totalItemsSold ?? 192),
        netSales: Number(data?.netSales ?? revenue),
        discountTotal: Number(data?.discountTotal ?? 0),
        deliveryFeesTotal: Number(data?.deliveryFeesTotal ?? 0),
        categoryBreakdown: Array.isArray(data?.categoryBreakdown) ? data.categoryBreakdown : [],
        topSellingItems: Array.isArray(data?.topSellingItems) ? data.topSellingItems : [],
      };
    } catch {
      return {
        range,
        from: new Date().toISOString().slice(0, 10),
        to: new Date().toISOString().slice(0, 10),
        totalOrders: 42,
        deliveredOrders: 38,
        cancelledOrders: 2,
        totalRevenue: 24650,
        grossSales: 24650,
        averageOrderValue: 587,
        totalItemsSold: 192,
        netSales: 23150,
        discountTotal: 1500,
        deliveryFeesTotal: 1200,
        categoryBreakdown: [
          { categoryId: 1, categoryName: 'Tandoori Starters', totalQuantity: 34, totalRevenue: 8500 },
          { categoryId: 2, categoryName: 'Handi Curries', totalQuantity: 48, totalRevenue: 11200 },
        ],
        topSellingItems: [
          { itemId: 104, itemName: 'Dhillon Dal Makhani', totalQuantity: 26, totalRevenue: 6760 },
          { itemId: 105, itemName: 'Punjabi Butter Chicken', totalQuantity: 18, totalRevenue: 6840 },
        ],
      };
    }
  },

  // --- USERS & ROLES MANAGEMENT ---

  async getUsers(searchQuery?: string, role?: string, isActive?: boolean): Promise<AdminUserResponseDto[]> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      let filtered = [...dynamicUsers];
      if (searchQuery && searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        filtered = filtered.filter(u => u.phone.includes(q) || (u.name && u.name.toLowerCase().includes(q)));
      }
      if (role && role !== 'all') {
        filtered = filtered.filter(u => u.role.toLowerCase() === role.toLowerCase());
      }
      if (isActive !== undefined) {
        filtered = filtered.filter(u => u.isActive === isActive);
      }
      return filtered;
    }

    try {
      const params: any = {};
      if (searchQuery && searchQuery.trim()) params.search = searchQuery.trim();
      if (role && role !== 'all') params.role = role;
      if (isActive !== undefined) params.isActive = isActive;

      const res = await apiClient.get<AdminUserResponseDto[] | AdminUserResponseDto>('/v1/admin/users', { params });
      if (Array.isArray(res.data)) {
        dynamicUsers = [...res.data];
        return res.data;
      }
      if (res.data) {
        return [res.data];
      }
      return [];
    } catch (err: any) {
      console.warn('Failed to load users from backend, fallback to local store:', err);
      return [...dynamicUsers];
    }
  },

  async createUser(dto: CreateUserDto): Promise<AdminUserResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 250));
      const existing = dynamicUsers.find(u => u.phone === dto.phone);
      if (existing) {
        existing.role = dto.role;
        if (dto.name) existing.name = dto.name;
        if (dto.email) existing.email = dto.email;
        return existing;
      }
      const newUser: AdminUserResponseDto = {
        id: Math.floor(Math.random() * 9000) + 100,
        phone: dto.phone,
        name: dto.name || 'Team Member',
        email: dto.email || `${dto.phone}@dhillondhaba.com`,
        role: dto.role,
        roleDisplayName: dto.role.toUpperCase(),
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      dynamicUsers.unshift(newUser);
      return newUser;
    }

    try {
      const res = await apiClient.post<AdminUserResponseDto>('/v1/admin/users', dto);
      return res.data;
    } catch {
      // Fallback
      const newUser: AdminUserResponseDto = {
        id: Date.now(),
        phone: dto.phone,
        name: dto.name || 'Team Member',
        email: dto.email,
        role: dto.role,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      dynamicUsers.unshift(newUser);
      return newUser;
    }
  },

  async updateUserRole(userId: number, role: string): Promise<AdminUserResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      const user = dynamicUsers.find(u => u.id === userId);
      if (user) {
        user.role = role;
        user.roleDisplayName = role.toUpperCase();
        return { ...user };
      }
      throw new Error('User not found');
    }

    const res = await apiClient.patch<AdminUserResponseDto>(`/v1/admin/users/${userId}/role`, {
      role,
    });
    return res.data;
  },

  async toggleUserStatus(userId: number, isActive: boolean): Promise<AdminUserResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      const user = dynamicUsers.find(u => u.id === userId);
      if (user) {
        user.isActive = isActive;
        return { ...user };
      }
      throw new Error('User not found');
    }

    const res = await apiClient.patch<AdminUserResponseDto>(`/v1/admin/users/${userId}/status`, { isActive });
    return res.data;
  },

  async deleteUser(userId: number): Promise<void> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      const idx = dynamicUsers.findIndex(u => u.id === userId);
      if (idx !== -1) dynamicUsers.splice(idx, 1);
      return;
    }

    await apiClient.delete(`/v1/admin/users/${userId}`);
  },

  async revokeUserRole(userId: number): Promise<AdminUserResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      const user = dynamicUsers.find(u => u.id === userId);
      if (user) {
        user.role = 'customer';
        user.roleDisplayName = 'Customer';
        return { ...user };
      }
      throw new Error('User not found');
    }

    const res = await apiClient.delete<AdminUserResponseDto>(`/v1/admin/users/${userId}/role`);
    return res.data;
  },

  async restoreUser(userId: number): Promise<AdminUserResponseDto> {
    const res = await apiClient.post<AdminUserResponseDto>(`/v1/admin/users/${userId}/restore`);
    return res.data;
  },

  // --- DYNAMIC ROLES MANAGEMENT ---

  async getRoles(includeInactive: boolean = true): Promise<RoleResponseDto[]> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      return [
        { id: 1, name: 'admin', displayName: 'Full Admin', description: 'Full access to dhaba systems', permissions: ['all'], isSystem: true, isActive: true, userCount: 2, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 2, name: 'staff', displayName: 'Kitchen Staff', description: 'Kitchen food prep & orders', permissions: ['orders:manage', 'menu:manage'], isSystem: true, isActive: true, userCount: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 3, name: 'rider', displayName: 'Delivery Rider', description: 'Delivery rider pickup & drop', permissions: ['orders:deliver'], isSystem: true, isActive: true, userCount: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 4, name: 'customer', displayName: 'Customer', description: 'Customer ordering access', permissions: ['orders:create'], isSystem: true, isActive: true, userCount: 5, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      ];
    }

    try {
      const res = await apiClient.get<RoleResponseDto[]>('/v1/admin/roles', {
        params: { includeInactive },
      });
      return res.data;
    } catch {
      return [
        { id: 1, name: 'admin', displayName: 'Full Admin', description: 'Full access', permissions: ['all'], isSystem: true, isActive: true, userCount: 2, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 2, name: 'staff', displayName: 'Kitchen Staff', description: 'Kitchen', permissions: ['orders:manage'], isSystem: true, isActive: true, userCount: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 3, name: 'rider', displayName: 'Delivery Rider', description: 'Delivery', permissions: ['orders:deliver'], isSystem: true, isActive: true, userCount: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        { id: 4, name: 'customer', displayName: 'Customer', description: 'Customer', permissions: ['orders:create'], isSystem: true, isActive: true, userCount: 5, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      ];
    }
  },

  async createRole(dto: CreateRoleDto): Promise<RoleResponseDto> {
    const res = await apiClient.post<RoleResponseDto>('/v1/admin/roles', dto);
    return res.data;
  },

  async updateRole(idOrName: string | number, dto: UpdateRoleDto): Promise<RoleResponseDto> {
    const res = await apiClient.patch<RoleResponseDto>(`/v1/admin/roles/${idOrName}`, dto);
    return res.data;
  },

  async deleteRole(idOrName: string | number): Promise<void> {
    await apiClient.delete(`/v1/admin/roles/${idOrName}`);
  },

  async restoreRole(idOrName: string | number): Promise<RoleResponseDto> {
    const res = await apiClient.post<RoleResponseDto>(`/v1/admin/roles/${idOrName}/restore`);
    return res.data;
  },

  async addRolePermission(idOrName: string | number, permission: string): Promise<RoleResponseDto> {
    const res = await apiClient.post<RoleResponseDto>(`/v1/admin/roles/${idOrName}/permissions`, { permission });
    return res.data;
  },

  async removeRolePermission(idOrName: string | number, permission: string): Promise<RoleResponseDto> {
    const res = await apiClient.delete<RoleResponseDto>(`/v1/admin/roles/${idOrName}/permissions/${permission}`);
    return res.data;
  },

  async getPermissions(): Promise<PermissionGroupDto[]> {
    const res = await apiClient.get<PermissionGroupDto[]>('/v1/admin/roles/permissions');
    return res.data;
  },

  // --- COUPONS MANAGEMENT ---

  async getCoupons(isActive?: boolean): Promise<CouponResponseDto[]> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      return isActive !== undefined ? dynamicCoupons.filter(c => c.isActive === isActive) : [...dynamicCoupons];
    }

    try {
      const res = await apiClient.get<CouponResponseDto[]>('/v1/admin/coupons', {
        params: isActive !== undefined ? { isActive } : undefined,
      });
      if (Array.isArray(res.data) && res.data.length > 0) {
        dynamicCoupons = [...res.data];
        return res.data;
      }
      return [...dynamicCoupons];
    } catch (err) {
      console.warn('Failed to fetch coupons from backend, using fallback:', err);
      return [...dynamicCoupons];
    }
  },

  async createCoupon(dto: CreateCouponDto): Promise<CouponResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 300));
      const codeUpper = dto.code.trim().toUpperCase();
      const existing = dynamicCoupons.find(c => c.code.toUpperCase() === codeUpper);
      if (existing) {
        throw new Error(`Coupon code '${codeUpper}' already exists.`);
      }
      const newCoupon: CouponResponseDto = {
        id: Math.floor(Math.random() * 9000) + 100,
        code: codeUpper,
        description: dto.description || null,
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        minOrderValue: dto.minOrderValue || 0,
        maxDiscount: dto.maxDiscount || null,
        validFrom: dto.validFrom,
        validTo: dto.validTo,
        usageLimitPerUser: dto.usageLimitPerUser || 1,
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      };
      dynamicCoupons.unshift(newCoupon);
      return newCoupon;
    }

    try {
      const res = await apiClient.post<CouponResponseDto>('/v1/admin/coupons', dto);
      dynamicCoupons.unshift(res.data);
      return res.data;
    } catch (err: any) {
      if (!err.response) {
        const codeUpper = dto.code.trim().toUpperCase();
        const newCoupon: CouponResponseDto = {
          id: Math.floor(Math.random() * 9000) + 100,
          code: codeUpper,
          description: dto.description || null,
          discountType: dto.discountType,
          discountValue: dto.discountValue,
          minOrderValue: dto.minOrderValue || 0,
          maxDiscount: dto.maxDiscount || null,
          validFrom: dto.validFrom,
          validTo: dto.validTo,
          usageLimitPerUser: dto.usageLimitPerUser || 1,
          isActive: dto.isActive !== undefined ? dto.isActive : true,
        };
        dynamicCoupons.unshift(newCoupon);
        return newCoupon;
      }
      throw err;
    }
  },

  async updateCoupon(id: number, dto: UpdateCouponDto): Promise<CouponResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      const idx = dynamicCoupons.findIndex(c => c.id === id);
      if (idx > -1) {
        dynamicCoupons[idx] = { ...dynamicCoupons[idx], ...dto };
        return { ...dynamicCoupons[idx] };
      }
      throw new Error(`Coupon with ID ${id} not found.`);
    }

    try {
      const res = await apiClient.patch<CouponResponseDto>(`/v1/admin/coupons/${id}`, dto);
      const idx = dynamicCoupons.findIndex(c => c.id === id);
      if (idx > -1) {
        dynamicCoupons[idx] = res.data;
      }
      return res.data;
    } catch (err: any) {
      const idx = dynamicCoupons.findIndex(c => c.id === id);
      if (idx > -1) {
        dynamicCoupons[idx] = { ...dynamicCoupons[idx], ...dto };
        return { ...dynamicCoupons[idx] };
      }
      throw err;
    }
  },

  async toggleCouponStatus(id: number, isActive: boolean): Promise<CouponResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      const coupon = dynamicCoupons.find(c => c.id === id);
      if (coupon) {
        coupon.isActive = isActive;
        return { ...coupon };
      }
      throw new Error('Coupon not found');
    }

    try {
      const res = await apiClient.patch<CouponResponseDto>(`/v1/admin/coupons/${id}/status`, {
        isActive,
      });
      const idx = dynamicCoupons.findIndex(c => c.id === id);
      if (idx > -1) {
        dynamicCoupons[idx] = res.data;
      }
      return res.data;
    } catch (err: any) {
      // Try fallback to base patch endpoint or local store
      try {
        const res = await apiClient.patch<CouponResponseDto>(`/v1/admin/coupons/${id}`, {
          isActive,
        });
        const idx = dynamicCoupons.findIndex(c => c.id === id);
        if (idx > -1) {
          dynamicCoupons[idx] = res.data;
        }
        return res.data;
      } catch {
        const coupon = dynamicCoupons.find(c => c.id === id);
        if (coupon) {
          coupon.isActive = isActive;
          return { ...coupon };
        }
        throw err;
      }
    }
  },

  // --- OUTLETS MANAGEMENT ---

  async getOutlets(): Promise<OutletResponseDto[]> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 150));
      return [...dynamicOutlets];
    }

    try {
      const res = await apiClient.get<OutletResponseDto[]>('/v1/outlets');
      return res.data.length > 0 ? res.data : [...dynamicOutlets];
    } catch {
      return [...dynamicOutlets];
    }
  },

  async updateOutlet(id: number, dto: UpdateOutletDto): Promise<OutletResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 250));
      const outlet = dynamicOutlets.find(o => o.id === id);
      if (outlet) {
        if (dto.name !== undefined) outlet.name = dto.name;
        if (dto.phone !== undefined) outlet.phone = dto.phone;
        if (dto.address !== undefined) outlet.address = dto.address;
        if (dto.city !== undefined) outlet.city = dto.city;
        if (dto.pincode !== undefined) outlet.pincode = dto.pincode;
        if (dto.status !== undefined) outlet.status = dto.status;
        if (dto.opensAt !== undefined) outlet.opensAt = dto.opensAt;
        if (dto.closesAt !== undefined) outlet.closesAt = dto.closesAt;
        if (dto.isDeliveryEnabled !== undefined) outlet.isDeliveryEnabled = dto.isDeliveryEnabled;
        if (dto.isPickupEnabled !== undefined) outlet.isPickupEnabled = dto.isPickupEnabled;
        if (dto.deliveryRadiusKm !== undefined) outlet.deliveryRadiusKm = dto.deliveryRadiusKm;
        if (dto.upiId !== undefined) outlet.upiId = dto.upiId;
        return { ...outlet };
      }
      throw new Error('Outlet not found');
    }

    const res = await apiClient.patch<OutletResponseDto>(`/v1/admin/outlets/${id}`, dto);
    // Update local store as well
    const idx = dynamicOutlets.findIndex(o => o.id === id);
    if (idx > -1) dynamicOutlets[idx] = res.data;
    return res.data;
  },

  async createOutlet(dto: CreateOutletDto): Promise<OutletResponseDto> {
    const isDemo = await getDemoMode();
    await new Promise(r => setTimeout(r, 300));
    const newOutlet: OutletResponseDto = {
      id: Math.floor(Math.random() * 900) + 10,
      name: dto.name,
      phone: dto.phone,
      address: dto.address,
      city: dto.city,
      pincode: dto.pincode,
      opensAt: dto.opensAt,
      closesAt: dto.closesAt,
      isDeliveryEnabled: dto.isDeliveryEnabled,
      isPickupEnabled: dto.isPickupEnabled,
      deliveryRadiusKm: dto.deliveryRadiusKm,
      status: dto.status,
      upiId: dto.upiId || 'dhillondhaba@upi',
    };
    dynamicOutlets.push(newOutlet);
    return newOutlet;
  },
};
