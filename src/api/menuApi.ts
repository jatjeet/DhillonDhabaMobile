import { apiClient, getDemoMode } from './client';
import {
  CategoryWithItemsDto,
  MenuItemDetailDto,
  UpdateMenuItemDto,
  AdminMenuItemResponseDto,
} from '../types';
import { mockMenuCategories } from './mockData';

export const menuApi = {
  async getFullMenu(outletId: number): Promise<CategoryWithItemsDto[]> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      return mockMenuCategories;
    }
    const res = await apiClient.get<CategoryWithItemsDto[]>(`/v1/outlets/${outletId}/menu`);
    return res.data;
  },

  async getItemDetail(outletId: number, itemId: number): Promise<MenuItemDetailDto | null> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 150));
      for (const cat of mockMenuCategories) {
        const item = cat.items.find(i => i.id === itemId);
        if (item) {
          return {
            ...item,
            categoryId: cat.id,
            categoryName: cat.name,
            isAvailable: true,
          };
        }
      }
      return null;
    }

    const res = await apiClient.get<MenuItemDetailDto>(`/v1/outlets/${outletId}/menu/items/${itemId}`);
    return res.data;
  },

  async updateMenuItem(itemId: number, dto: UpdateMenuItemDto): Promise<AdminMenuItemResponseDto> {
    const isDemo = await getDemoMode();
    if (isDemo) {
      await new Promise(r => setTimeout(r, 200));
      // Update in-memory mock data so offline changes persist during session
      for (const cat of mockMenuCategories) {
        const item = cat.items.find(i => i.id === itemId);
        if (item) {
          if (dto.name !== undefined) item.name = dto.name;
          if (dto.description !== undefined) item.description = dto.description;
          if (dto.basePrice !== undefined) {
            item.basePrice = dto.basePrice;
            if (item.variants && item.variants.length > 0) {
              item.variants[0].price = dto.basePrice;
            }
          }
          if (dto.imageUrl !== undefined) item.imageUrl = dto.imageUrl;
          if (dto.isVeg !== undefined) item.isVeg = dto.isVeg;
          if (dto.spiceLevel !== undefined) item.spiceLevel = dto.spiceLevel;
          if (dto.tags !== undefined) item.tags = dto.tags;
        }
      }
      return {
        id: itemId,
        categoryId: 1,
        categoryName: '',
        name: dto.name || '',
        description: dto.description,
        imageUrl: dto.imageUrl,
        isVeg: dto.isVeg ?? true,
        spiceLevel: dto.spiceLevel || 'medium',
        isAvailable: dto.isAvailable ?? true,
        basePrice: dto.basePrice || 0,
        variantCount: 0,
        addonGroupCount: 0,
      };
    }

    const res = await apiClient.patch<AdminMenuItemResponseDto>(`/v1/admin/menu-items/${itemId}`, dto);
    return res.data;
  },

  async uploadDishImageBase64(base64: string, fileName?: string): Promise<{ success: boolean; imageUrl: string }> {
    const res = await apiClient.post('/v1/admin/menu-items/upload-image-base64', {
      base64,
      fileName,
    });
    return res.data;
  },
};

