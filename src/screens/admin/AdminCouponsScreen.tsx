import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { AddCouponModal } from './AddCouponModal';
import { CouponResponseDto } from '../../types';
import { ErrorBoundary } from '../../components/ErrorBoundary';

export const AdminCouponsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [coupons, setCoupons] = useState<CouponResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);

  useEffect(() => {
    loadCoupons();
  }, []);

  const loadCoupons = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getCoupons();
      setCoupons(res);
    } catch (err) {
      console.warn('Failed to load coupons', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCoupons();
  };

  const handleToggleStatus = async (item: CouponResponseDto) => {
    const nextState = !item.isActive;
    // Optimistic UI update
    setCoupons(prev =>
      prev.map(c => (c.id === item.id ? { ...c, isActive: nextState } : c))
    );

    try {
      const updated = await adminApi.toggleCouponStatus(item.id, nextState);
      setCoupons(prev =>
        prev.map(c => (c.id === item.id ? { ...c, isActive: updated.isActive } : c))
      );
      Alert.alert(
        nextState ? 'Coupon Activated' : 'Coupon Deactivated',
        `Promo code "${item.code}" is now ${nextState ? 'Active' : 'Inactive'}.`
      );
    } catch {
      // Revert optimistic update on failure
      setCoupons(prev =>
        prev.map(c => (c.id === item.id ? { ...c, isActive: item.isActive } : c))
      );
      Alert.alert('Error', 'Failed to update coupon status on backend.');
    }
  };

  const renderCouponItem = ({ item }: { item: CouponResponseDto }) => {
    const isPercent = item.discountType === 'percent';
    const discountLabel = isPercent ? `${item.discountValue}% OFF` : `₹${item.discountValue} OFF`;

    return (
      <View style={[styles.couponCard, !item.isActive && styles.couponCardInactive]}>
        <View style={styles.cardHeader}>
          <View style={styles.codeWrap}>
            <Ionicons name="pricetag" size={16} color={Colors.primary} />
            <Text style={styles.codeText}>{item.code}</Text>
          </View>

          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{discountLabel}</Text>
          </View>
        </View>

        {item.description ? (
          <Text style={styles.descriptionText}>{item.description}</Text>
        ) : null}

        <View style={styles.detailsRow}>
          <Text style={styles.detailText}>
            Min Order: <Text style={styles.detailBold}>₹{item.minOrderValue}</Text>
          </Text>
          {isPercent && item.maxDiscount ? (
            <Text style={styles.detailText}>
              Max Cap: <Text style={styles.detailBold}>₹{item.maxDiscount}</Text>
            </Text>
          ) : null}
          <Text style={styles.detailText}>
            Per User Limit: <Text style={styles.detailBold}>{item.usageLimitPerUser || 1}</Text>
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.validityWrap}>
            <Ionicons name="calendar-outline" size={12} color={Colors.textMuted} />
            <Text style={styles.validityText}>
              Valid till: {new Date(item.validTo).toLocaleDateString()}
            </Text>
          </View>

          <View style={styles.switchWrap}>
            <Text
              style={[
                styles.statusLabel,
                { color: item.isActive ? Colors.badgeOpen : Colors.badgeClosed },
              ]}
            >
              {item.isActive ? 'Active' : 'Paused'}
            </Text>
            <Switch
              value={item.isActive}
              onValueChange={() => handleToggleStatus(item)}
              trackColor={{ false: '#FFCDD2', true: '#C8E6C9' }}
              thumbColor={item.isActive ? Colors.badgeOpen : Colors.badgeClosed}
            />
          </View>
        </View>
      </View>
    );
  };

  return (
    <ErrorBoundary fallbackMessage="Unable to display Coupons & Promo Codes.">
      <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Coupons & Promo Codes</Text>
            <Text style={styles.headerSubtitle}>
              {coupons.length} promotional discounts available
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setIsAddOpen(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>+ Add Coupon</Text>
        </TouchableOpacity>
      </View>

      {isLoading && !refreshing ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching coupons...</Text>
        </View>
      ) : (
        <FlatList
          data={coupons}
          keyExtractor={item => item.id.toString()}
          renderItem={renderCouponItem}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="pricetags-outline" size={54} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>No coupons configured</Text>
              <Text style={styles.emptySubtitle}>
                Create your first promotional discount coupon for customers!
              </Text>
            </View>
          }
        />
      )}

      {/* Add Coupon Modal */}
      <AddCouponModal
        visible={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCouponCreated={loadCoupons}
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
    gap: 4,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.md,
  },
  couponCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  couponCardInactive: {
    opacity: 0.65,
    backgroundColor: '#FAFAFA',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  codeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    borderColor: Colors.accent,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    gap: 6,
  },
  codeText: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.primaryDark,
    letterSpacing: 1,
  },
  discountBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discountText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.badgeOpen,
  },
  descriptionText: {
    fontSize: 12,
    color: Colors.text,
    marginBottom: 8,
    marginTop: 2,
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  detailText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  detailBold: {
    fontWeight: '700',
    color: Colors.text,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
    paddingTop: Spacing.xs,
  },
  validityWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  validityText: {
    fontSize: 10.5,
    color: Colors.textMuted,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusLabel: {
    fontSize: 11,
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
