import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { VegBadge } from '../../components/VegBadge';
import { SpiceBadge } from '../../components/SpiceBadge';
import { adminApi } from '../../api/adminApi';
import { resolveImageUrl } from '../../api/client';
import { ChangePriceModal } from './ChangePriceModal';
import { AddMenuItemModal } from './AddMenuItemModal';
import { AddCategoryModal } from './AddCategoryModal';
import { EditMenuItemModal } from '../../components/EditMenuItemModal';
import { AdminMenuItemResponseDto, CategoryResponseDto } from '../../types';
import { useDhaba } from '../../context/DhabaContext';
import { ErrorBoundary } from '../../components/ErrorBoundary';

export const AdminMenuScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { outlet } = useDhaba();
  const outletId = outlet?.id || 1;

  const [items, setItems] = useState<AdminMenuItemResponseDto[]>([]);
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');

  // Modals state
  const [priceItem, setPriceItem] = useState<AdminMenuItemResponseDto | null>(null);
  const [editingDish, setEditingDish] = useState<AdminMenuItemResponseDto | null>(null);
  const [isAddItemOpen, setIsAddItemOpen] = useState<boolean>(false);
  const [isAddCatOpen, setIsAddCatOpen] = useState<boolean>(false);

  useEffect(() => {
    loadData();
  }, [outletId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [fetchedItems, fetchedCats] = await Promise.all([
        adminApi.getAllMenuItems(outletId),
        adminApi.getCategories(outletId),
      ]);
      setItems(fetchedItems);
      setCategories(fetchedCats);
    } catch (err) {
      console.warn('Failed to load admin menu items', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Toggle availability (e.g. 86 an item)
  const handleToggleAvailability = async (item: AdminMenuItemResponseDto) => {
    const nextState = !item.isAvailable;
    // Optimistic UI update
    setItems(prev =>
      prev.map(i => (i.id === item.id ? { ...i, isAvailable: nextState } : i))
    );

    try {
      await adminApi.toggleItemAvailability(item.id, nextState);
    } catch {
      // Revert on error
      setItems(prev =>
        prev.map(i => (i.id === item.id ? { ...i, isAvailable: item.isAvailable } : i))
      );
      Alert.alert('Error', 'Failed to toggle dish availability');
    }
  };

  // Callback when price is updated from modal
  const handlePriceUpdated = (updated: AdminMenuItemResponseDto) => {
    setItems(prev =>
      prev.map(i => (i.id === updated.id ? { ...i, basePrice: updated.basePrice } : i))
    );
  };

  // Callback when full dish is saved from EditMenuItemModal
  const handleDishSaved = (updated: AdminMenuItemResponseDto) => {
    setItems(prev => prev.map(i => (i.id === updated.id ? { ...i, ...updated } : i)));
    loadData();
  };

  // Quick Photo upload & attach for existing dish
  const handleQuickPhotoUpdate = async (item: AdminMenuItemResponseDto) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please allow media library access to update dish photo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        let newImageUrl: string;
        if (asset.base64) {
          const uploadRes = await adminApi.uploadDishImageBase64(
            `data:image/jpeg;base64,${asset.base64}`,
            asset.fileName || 'dish_photo.jpg'
          );
          newImageUrl = uploadRes.imageUrl;
        } else {
          const uploadRes = await adminApi.uploadDishImage(asset.uri, asset.fileName || 'dish_photo.jpg');
          newImageUrl = uploadRes.imageUrl;
        }

        await adminApi.updateMenuItem(item.id, { imageUrl: newImageUrl });
        setItems(prev => prev.map(i => (i.id === item.id ? { ...i, imageUrl: newImageUrl } : i)));
        Alert.alert('Photo Updated', `Photo updated for "${item.name}"`);
      }
    } catch (err: any) {
      Alert.alert('Update Failed', err.message || 'Could not update dish photo');
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch =
        !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.categoryName && item.categoryName.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        selectedCatId === null || item.categoryId === selectedCatId;

      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'in_stock' && item.isAvailable) ||
        (stockFilter === 'out_of_stock' && !item.isAvailable);

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [items, searchQuery, selectedCatId, stockFilter]);

  const renderDishRow = ({ item }: { item: AdminMenuItemResponseDto }) => {
    const resolvedUri = resolveImageUrl(item.imageUrl);
    return (
      <View style={[styles.dishCard, !item.isAvailable && styles.dishCardUnavailable]}>
        <View style={styles.dishTopRow}>
          <TouchableOpacity
            style={styles.dishThumbWrapper}
            onPress={() => handleQuickPhotoUpdate(item)}
            activeOpacity={0.8}
          >
            {resolvedUri ? (
              <Image source={{ uri: resolvedUri }} style={styles.dishThumb} />
            ) : (
              <View style={[styles.dishThumb, styles.dishThumbPlaceholder]}>
                <Ionicons name="restaurant" size={20} color={Colors.textLight} />
              </View>
            )}
            <View style={styles.cameraPill}>
              <Ionicons name="camera" size={10} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={styles.dishInfo}>
            <View style={styles.badgeRow}>
              <VegBadge isVeg={item.isVeg} size={14} />
              {item.spiceLevel ? <SpiceBadge spiceLevel={item.spiceLevel} /> : null}
              <View style={styles.catBadge}>
                <Text style={styles.catBadgeText}>{item.categoryName}</Text>
              </View>
            </View>

            <Text style={styles.dishName}>{item.name}</Text>

            {item.description ? (
              <Text style={styles.dishDesc} numberOfLines={1}>
                {item.description}
              </Text>
            ) : null}

            {item.variantCount > 0 ? (
              <Text style={styles.variantNote}>
                {item.variantCount} portion sizes configured
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.dishActionFooter}>
          {/* Rate Badge with quick edit */}
          <TouchableOpacity
            style={styles.priceContainer}
            onPress={() => setPriceItem(item)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={styles.priceLabel}>Item Rate</Text>
              <Text style={styles.priceValue}>₹{item.basePrice}</Text>
            </View>
            <View style={styles.editPricePill}>
              <Ionicons name="pencil" size={13} color={Colors.primary} />
              <Text style={styles.editPriceText}>Change Rate</Text>
            </View>
          </TouchableOpacity>

          {/* Full Edit Dish Button */}
          <TouchableOpacity
            style={styles.editDishBtn}
            onPress={() => setEditingDish(item)}
            activeOpacity={0.8}
          >
            <Ionicons name="create-outline" size={15} color="#FFFFFF" />
            <Text style={styles.editDishBtnText}>Edit Dish</Text>
          </TouchableOpacity>

          {/* In Stock toggle */}
          <View style={styles.stockToggleWrap}>
            <Text
              style={[
                styles.stockLabel,
                { color: item.isAvailable ? Colors.badgeOpen : Colors.badgeClosed },
              ]}
            >
              {item.isAvailable ? 'In Stock' : 'Sold Out'}
            </Text>
            <Switch
              value={item.isAvailable}
              onValueChange={() => handleToggleAvailability(item)}
              trackColor={{ false: '#FFCDD2', true: '#C8E6C9' }}
              thumbColor={item.isAvailable ? Colors.badgeOpen : Colors.badgeClosed}
            />
          </View>
        </View>
      </View>
    );
  };

  return (
    <ErrorBoundary fallbackMessage="Unable to display Dhaba Menu & Rates.">
      <View style={styles.container}>
      {/* Admin Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Dhaba Menu & Rates</Text>
            <Text style={styles.headerSubtitle}>
              {items.length} items configured • {outlet?.name || 'Dhillon Dhaba'}
            </Text>
          </View>
        </View>

        <View style={styles.headerActionBtns}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => setIsAddCatOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="folder-outline" size={16} color={Colors.primary} />
            <Text style={styles.headerBtnText}>+ Category</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.headerBtn, styles.headerBtnPrimary]}
            onPress={() => setIsAddItemOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.headerBtnPrimaryText}>+ Add Dish</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search and Filters */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search items to change rates or stock..."
            placeholderTextColor={Colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textLight} />
            </TouchableOpacity>
          )}
        </View>

        {/* Stock Status Pills */}
        <View style={styles.stockFilterRow}>
          <TouchableOpacity
            style={[styles.stockPill, stockFilter === 'all' && styles.stockPillActive]}
            onPress={() => setStockFilter('all')}
          >
            <Text style={[styles.stockPillText, stockFilter === 'all' && styles.stockPillTextActive]}>
              All ({items.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.stockPill, stockFilter === 'in_stock' && styles.stockPillActive]}
            onPress={() => setStockFilter('in_stock')}
          >
            <Text style={[styles.stockPillText, stockFilter === 'in_stock' && styles.stockPillTextActive]}>
              🟢 In Stock ({items.filter(i => i.isAvailable).length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.stockPill, stockFilter === 'out_of_stock' && styles.stockPillActive]}
            onPress={() => setStockFilter('out_of_stock')}
          >
            <Text style={[styles.stockPillText, stockFilter === 'out_of_stock' && styles.stockPillTextActive]}>
              🔴 Sold Out ({items.filter(i => !i.isAvailable).length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Categories Horizontal Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.catScroll}
          contentContainerStyle={{ paddingVertical: 6 }}
        >
          <TouchableOpacity
            style={[styles.catTab, selectedCatId === null && styles.catTabActive]}
            onPress={() => setSelectedCatId(null)}
          >
            <Text style={[styles.catTabText, selectedCatId === null && styles.catTabTextActive]}>
              All Categories
            </Text>
          </TouchableOpacity>

          {categories.map(c => {
            const isSelected = selectedCatId === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.catTab, isSelected && styles.catTabActive]}
                onPress={() => setSelectedCatId(c.id)}
              >
                <Text style={[styles.catTabText, isSelected && styles.catTabTextActive]}>
                  {c.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Menu Items List */}
      {isLoading && !refreshing ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading menu items...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={item => item.id.toString()}
          renderItem={renderDishRow}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="fast-food-outline" size={54} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>No dishes found</Text>
              <Text style={styles.emptySubtitle}>
                Add your first dish using the '+ Add Dish' button above!
              </Text>
            </View>
          }
        />
      )}

      {/* Change Price Modal */}
      <ChangePriceModal
        visible={!!priceItem}
        item={priceItem}
        onClose={() => setPriceItem(null)}
        onPriceUpdated={handlePriceUpdated}
      />

      {/* Edit Dish Modal */}
      <EditMenuItemModal
        visible={!!editingDish}
        item={editingDish}
        onClose={() => setEditingDish(null)}
        onSaved={handleDishSaved}
      />

      {/* Add Dish Modal */}
      <AddMenuItemModal
        visible={isAddItemOpen}
        outletId={outletId}
        onClose={() => setIsAddItemOpen(false)}
        onItemCreated={loadData}
      />

      {/* Add Category Modal */}
      <AddCategoryModal
        visible={isAddCatOpen}
        outletId={outletId}
        onClose={() => setIsAddCatOpen(false)}
        onCategoryCreated={loadData}
      />
      </View>
    </ErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'ios' ? 52 : Platform.OS === 'android' ? 38 : Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.sm,
  },
  backBtn: {
    padding: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  headerSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  headerActionBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  headerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: '#FFF8E1',
    gap: 4,
  },
  headerBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  headerBtnPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  headerBtnPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  searchSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F3F5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  stockFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.sm,
  },
  stockPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  stockPillActive: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
  },
  stockPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  stockPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  catScroll: {
    marginTop: 6,
  },
  catTab: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    marginRight: 6,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  catTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  catTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  catTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.md,
  },
  dishCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  dishCardUnavailable: {
    backgroundColor: '#FAFAFA',
    borderColor: '#E0E0E0',
    opacity: 0.85,
  },
  dishTopRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dishThumbWrapper: {
    position: 'relative',
    width: 64,
    height: 64,
  },
  dishThumb: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.sm,
  },
  dishThumbPlaceholder: {
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraPill: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
  },
  dishInfo: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  catBadge: {
    backgroundColor: '#F1F3F5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  catBadgeText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  dishName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  dishDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  variantNote: {
    fontSize: 10,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 3,
  },
  dishActionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
    flexWrap: 'wrap',
    gap: 8,
  },
  editDishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: BorderRadius.sm,
    gap: 5,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  editDishBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.accent,
    gap: 12,
  },
  priceLabel: {
    fontSize: 9.5,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  editPricePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  editPriceText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  stockToggleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stockLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
    padding: Spacing.lg,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
});
