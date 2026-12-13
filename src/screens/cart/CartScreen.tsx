import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { BillBreakdown } from '../../components/BillBreakdown';
import { useCart } from '../../context/CartContext';
import { useDhaba } from '../../context/DhabaContext';
import { useAuth } from '../../context/AuthContext';
import { cartApi } from '../../api/cartApi';
import { CouponResponseDto } from '../../types';

export const CartScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const {
    items,
    itemCount,
    itemTotal,
    deliveryFee,
    packagingFee,
    taxes,
    discountAmount,
    totalAmount,
    appliedCoupon,
    orderType,
    specialInstructions,
    setOrderType,
    setSpecialInstructions,
    updateQuantity,
    removeItem,
    applyCouponCode,
    removeCouponCode,
  } = useCart();

  const { selectedAddress } = useDhaba();
  const { isAuthenticated } = useAuth();
  const [couponInput, setCouponInput] = useState<string>('');
  const [availableCoupons, setAvailableCoupons] = useState<CouponResponseDto[]>([]);
  const [isLoadingCoupons, setIsLoadingCoupons] = useState<boolean>(false);
  const [applyingCode, setApplyingCode] = useState<string | null>(null);

  const loadCoupons = useCallback(async () => {
    try {
      setIsLoadingCoupons(true);
      const list = await cartApi.getAvailableCoupons();
      setAvailableCoupons(list);
    } catch (err) {
      console.warn('Failed to fetch available coupons:', err);
    } finally {
      setIsLoadingCoupons(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
    const unsubscribe = navigation?.addListener?.('focus', () => {
      loadCoupons();
    });
    return unsubscribe;
  }, [navigation, loadCoupons]);

  const handleApplyCoupon = async (code?: string) => {
    const targetCode = (code || couponInput).trim().toUpperCase();
    if (!targetCode) return;
    setApplyingCode(targetCode);
    try {
      const res = await applyCouponCode(targetCode);
      if (res.success) {
        setCouponInput('');
        Alert.alert('Coupon Applied', res.message);
      } else {
        Alert.alert('Coupon Alert', res.message);
      }
    } finally {
      setApplyingCode(null);
    }
  };

  const handleProceedToCheckout = () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }
    navigation.navigate('Checkout');
  };

  if (items.length === 0) {
    return (
      <View style={[styles.emptyContainer, { paddingTop: Math.max(insets.top, 14) }]}>
        <View style={styles.emptyCircle}>
          <Ionicons name="cart-outline" size={54} color={Colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>Your Dhaba Cart is Empty</Text>
        <Text style={styles.emptySubtitle}>
          Add authentic clay tandoor starters, slow-cooked Dal Makhani or Patiala Lassi!
        </Text>
        <TouchableOpacity
          style={styles.exploreBtn}
          onPress={() => navigation.navigate('Menu')}
          activeOpacity={0.8}
        >
          <Text style={styles.exploreBtnText}>Browse Dhaba Menu</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <Text style={styles.headerTitle}>Dhaba Cart ({itemCount})</Text>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Delivery / Pickup Switcher */}
        <View style={styles.typeSwitcher}>
          <TouchableOpacity
            style={[styles.typeBtn, orderType === 'delivery' && styles.typeBtnActive]}
            onPress={() => setOrderType('delivery')}
          >
            <Ionicons
              name="bicycle"
              size={18}
              color={orderType === 'delivery' ? '#FFFFFF' : Colors.textMuted}
            />
            <Text style={[styles.typeBtnText, orderType === 'delivery' && styles.typeBtnTextActive]}>
              Doorstep Delivery
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.typeBtn, orderType === 'pickup' && styles.typeBtnActive]}
            onPress={() => setOrderType('pickup')}
          >
            <Ionicons
              name="walk"
              size={18}
              color={orderType === 'pickup' ? '#FFFFFF' : Colors.textMuted}
            />
            <Text style={[styles.typeBtnText, orderType === 'pickup' && styles.typeBtnTextActive]}>
              Dhaba Takeaway
            </Text>
          </TouchableOpacity>
        </View>

        {/* Selected Address Card (for Delivery) */}
        {orderType === 'delivery' && (
          <TouchableOpacity
            style={styles.addressCard}
            onPress={() => navigation.navigate('Profile', { screen: 'AddressManager' })}
          >
            <Ionicons name="location" size={20} color={Colors.primary} />
            <View style={styles.addressTextWrap}>
              <Text style={styles.addressLabel}>
                Delivering to: <Text style={styles.addressBold}>{selectedAddress?.label || 'Select'}</Text>
              </Text>
              <Text style={styles.addressLine} numberOfLines={1}>
                {selectedAddress?.line1 || 'Tap to choose or add address'}
              </Text>
            </View>
            <Text style={styles.changeText}>CHANGE</Text>
          </TouchableOpacity>
        )}

        {/* Cart Items List */}
        <View style={styles.itemsCard}>
          <Text style={styles.sectionTitle}>Selected Dishes</Text>

          {items.map(item => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.itemName}</Text>
                {item.variantName && (
                  <Text style={styles.variantTag}>Portion: {item.variantName}</Text>
                )}
                {item.addons.length > 0 && (
                  <Text style={styles.addonsTag}>
                    + {item.addons.map(a => a.name).join(', ')}
                  </Text>
                )}
                {item.itemNote ? (
                  <Text style={styles.noteTag}>Note: {item.itemNote}</Text>
                ) : null}
                <Text style={styles.itemPrice}>₹{item.lineTotal.toFixed(2)}</Text>
              </View>

              <View style={styles.qtyControl}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => updateQuantity(item.id, -1)}
                >
                  <Ionicons name="remove" size={16} color={Colors.primary} />
                </TouchableOpacity>
                <Text style={styles.qtyNum}>{item.quantity}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => updateQuantity(item.id, 1)}
                >
                  <Ionicons name="add" size={16} color={Colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {/* Cooking & Delivery Notes */}
        <View style={styles.notesCard}>
          <View style={styles.notesHeader}>
            <Ionicons name="document-text-outline" size={18} color={Colors.text} />
            <Text style={styles.notesTitle}>Special Instructions for Dhaba Kitchen</Text>
          </View>
          <TextInput
            style={styles.notesInput}
            placeholder="E.g., Please send extra vinegar onions and green chutney..."
            placeholderTextColor={Colors.textLight}
            value={specialInstructions}
            onChangeText={setSpecialInstructions}
            multiline
            numberOfLines={2}
          />
        </View>

        {/* Coupons & Promo Codes */}
        <View style={styles.couponCard}>
          <Text style={styles.sectionTitle}>Offers & Discounts</Text>

          {appliedCoupon ? (
            <View style={styles.appliedRow}>
              <View style={styles.appliedInfo}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.badgeOpen} />
                <View>
                  <Text style={styles.appliedCode}>'{appliedCoupon}' Applied</Text>
                  <Text style={styles.appliedSaving}>You saved ₹{discountAmount.toFixed(2)}!</Text>
                </View>
              </View>
              <TouchableOpacity onPress={removeCouponCode}>
                <Text style={styles.removeText}>REMOVE</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.couponInputRow}>
                <TextInput
                  style={styles.couponInput}
                  placeholder="Enter Promo Code"
                  placeholderTextColor={Colors.textLight}
                  autoCapitalize="characters"
                  value={couponInput}
                  onChangeText={setCouponInput}
                />
                <TouchableOpacity
                  style={[styles.applyBtn, !couponInput && styles.applyBtnDisabled]}
                  onPress={() => handleApplyCoupon()}
                  disabled={!couponInput}
                >
                  <Text style={styles.applyBtnText}>APPLY</Text>
                </TouchableOpacity>
              </View>

              {/* Available Coupons List */}
              <View style={styles.couponListSection}>
                <View style={styles.couponListHeader}>
                  <Text style={styles.couponListHeading}>
                    Available Coupons ({availableCoupons.length})
                  </Text>
                  <TouchableOpacity onPress={loadCoupons} disabled={isLoadingCoupons}>
                    <Text style={styles.refreshCouponsText}>
                      {isLoadingCoupons ? 'Loading...' : 'Refresh'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {isLoadingCoupons && availableCoupons.length === 0 ? (
                  <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 10 }} />
                ) : availableCoupons.length === 0 ? (
                  <Text style={styles.noCouponsText}>
                    No active promo coupons right now. Enter a code above if you have one.
                  </Text>
                ) : (
                  availableCoupons.map(coupon => {
                    const isPercent = coupon.discountType === 'percent';
                    const discountSummary = isPercent
                      ? `${coupon.discountValue}% OFF${coupon.maxDiscount ? ` (up to ₹${coupon.maxDiscount})` : ''}`
                      : `Flat ₹${coupon.discountValue} OFF`;
                    const isEligible = itemTotal >= (coupon.minOrderValue || 0);
                    const amountNeeded = Math.max(0, (coupon.minOrderValue || 0) - itemTotal);
                    const isApplyingThis = applyingCode === coupon.code;

                    return (
                      <TouchableOpacity
                        key={coupon.id}
                        style={[styles.couponListItem, !isEligible && styles.couponListItemLocked]}
                        onPress={() => handleApplyCoupon(coupon.code)}
                        disabled={isApplyingThis || applyingCode !== null}
                        activeOpacity={0.75}
                      >
                        <View style={styles.couponItemLeft}>
                          <View style={styles.couponItemTopRow}>
                            <View style={styles.couponCodeTag}>
                              <Ionicons name="pricetag" size={12} color={Colors.primaryDark} />
                              <Text style={styles.couponCodeTagText}>{coupon.code}</Text>
                            </View>
                            <Text style={styles.couponDiscountBadge}>{discountSummary}</Text>
                          </View>

                          {coupon.description ? (
                            <Text style={styles.couponItemDesc} numberOfLines={2}>
                              {coupon.description}
                            </Text>
                          ) : null}

                          <Text style={styles.couponMetaText}>
                            {coupon.minOrderValue > 0
                              ? `Min order: ₹${coupon.minOrderValue}`
                              : 'No minimum order'}
                            {!isEligible ? ` • Add ₹${amountNeeded.toFixed(0)} more` : ''}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.couponSelectBtn,
                            !isEligible && styles.couponSelectBtnLocked,
                          ]}
                        >
                          {isApplyingThis ? (
                            <ActivityIndicator size="small" color={Colors.primary} />
                          ) : (
                            <Text
                              style={[
                                styles.couponSelectBtnText,
                                !isEligible && styles.couponSelectBtnTextLocked,
                              ]}
                            >
                              {isEligible ? 'APPLY' : 'LOCKED'}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            </>
          )}
        </View>

        {/* Bill Breakdown */}
        <BillBreakdown
          itemTotal={itemTotal}
          deliveryFee={deliveryFee}
          packagingFee={packagingFee}
          taxes={taxes}
          discountAmount={discountAmount}
          totalAmount={totalAmount}
          appliedCoupon={appliedCoupon}
        />

        <View style={{ height: 110 + Math.max(insets.bottom, 12) }} />
      </ScrollView>

      {/* Sticky Bottom Checkout Bar */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 8) + 8 }]}>
        <View>
          <Text style={styles.bottomTotalLabel}>Total to Pay</Text>
          <Text style={styles.bottomTotalAmount}>₹{totalAmount.toFixed(2)}</Text>
        </View>

        <TouchableOpacity
          style={styles.checkoutBtn}
          onPress={handleProceedToCheckout}
          activeOpacity={0.8}
        >
          <Text style={styles.checkoutBtnText}>
            {isAuthenticated ? 'Proceed to Checkout' : 'Login to Checkout'}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  scroll: {
    flex: 1,
    padding: Spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: '#FFFFFF',
  },
  emptyCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFF8E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
    marginBottom: Spacing.lg,
  },
  exploreBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  typeSwitcher: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: 4,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: BorderRadius.sm,
    gap: 6,
  },
  typeBtnActive: {
    backgroundColor: Colors.primary,
  },
  typeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  typeBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    gap: 10,
  },
  addressTextWrap: {
    flex: 1,
  },
  addressLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  addressBold: {
    fontWeight: '700',
    color: Colors.text,
  },
  addressLine: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  changeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  itemsCard: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  itemInfo: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  variantTag: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  addonsTag: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  noteTag: {
    fontSize: 11,
    color: '#F57C00',
    fontStyle: 'italic',
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 4,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
    gap: 8,
  },
  qtyBtn: {
    padding: 2,
  },
  qtyNum: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
    minWidth: 16,
    textAlign: 'center',
  },
  notesCard: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  notesTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    fontSize: 12,
    color: Colors.text,
    backgroundColor: '#FAFAFA',
  },
  couponCard: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  couponInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  couponInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    backgroundColor: '#FAFAFA',
  },
  applyBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: BorderRadius.sm,
  },
  applyBtnDisabled: {
    opacity: 0.5,
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  couponListSection: {
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F3F3F3',
    paddingTop: 10,
  },
  couponListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  couponListHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  refreshCouponsText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.primary,
  },
  noCouponsText: {
    fontSize: 12,
    color: Colors.textMuted,
    paddingVertical: 6,
  },
  couponListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBF2',
    borderWidth: 1,
    borderColor: '#FFE082',
    borderRadius: BorderRadius.sm,
    padding: 10,
    marginBottom: 8,
    gap: 10,
  },
  couponListItemLocked: {
    backgroundColor: '#FAFAFA',
    borderColor: '#E5E5E5',
  },
  couponItemLeft: {
    flex: 1,
  },
  couponItemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 3,
  },
  couponCodeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF3E0',
    borderWidth: 1,
    borderColor: '#FFCC80',
    borderStyle: 'dashed',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  couponCodeTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  couponDiscountBadge: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#2E7D32',
  },
  couponItemDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  couponMetaText: {
    fontSize: 10.5,
    color: Colors.textLight,
    marginTop: 3,
    fontWeight: '600',
  },
  couponSelectBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: BorderRadius.sm,
    minWidth: 66,
    alignItems: 'center',
  },
  couponSelectBtnLocked: {
    backgroundColor: '#EEEEEE',
  },
  couponSelectBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  couponSelectBtnTextLocked: {
    color: Colors.textMuted,
  },
  appliedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    padding: 10,
    borderRadius: BorderRadius.sm,
  },
  appliedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appliedCode: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.badgeOpen,
  },
  appliedSaving: {
    fontSize: 11,
    color: Colors.badgeOpen,
  },
  removeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.badgeClosed,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 8,
  },
  bottomTotalLabel: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  bottomTotalAmount: {
    fontSize: 19,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  checkoutBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    gap: 8,
  },
  checkoutBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

