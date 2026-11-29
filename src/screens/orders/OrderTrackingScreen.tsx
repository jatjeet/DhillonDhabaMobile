import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  RefreshControl,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { StepTracker } from '../../components/StepTracker';
import { orderApi } from '../../api/orderApi';
import { OrderDetailDto } from '../../types';
import { useDhaba } from '../../context/DhabaContext';
import { showConfirm, showAlert } from '../../utils/alert';

export const OrderTrackingScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const [order, setOrder] = useState<OrderDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date>(new Date());
  const { outlet } = useDhaba();

  useEffect(() => {
    loadOrderDetail(true);

    // Dynamic real-time status polling every 4 seconds
    const interval = setInterval(() => {
      loadOrderDetail(false);
    }, 4000);
    return () => clearInterval(interval);
  }, [orderId]);

  const loadOrderDetail = async (showLoading: boolean = false) => {
    try {
      if (showLoading) setIsLoading(true);
      const res = await orderApi.getById(orderId);
      setOrder(res);
      setLastCheckedAt(new Date());
    } catch (err) {
      console.warn('Failed to load order detail', err);
    } finally {
      if (showLoading) setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadOrderDetail(false);
  };

  const handleCancel = () => {
    showConfirm(
      'Cancel Order',
      'Are you sure you want to cancel this order from Dhillon Dhaba?',
      async () => {
        try {
          setIsCancelling(true);
          const updated = await orderApi.cancelOrder(orderId, 'Customer requested cancellation');
          setOrder(updated);
          showAlert('Order Cancelled', 'Your order has been cancelled.');
        } catch (err: any) {
          showAlert('Error', err.response?.data?.message || 'Could not cancel order');
        } finally {
          setIsCancelling(false);
        }
      },
      'Yes, Cancel',
      'No, Keep Order'
    );
  };

  const handleCallDhaba = () => {
    const phone = outlet?.phone || '+919319036136';
    Linking.openURL(`tel:${phone}`);
  };

  if (isLoading && !order) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Fetching dynamic order status...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.badgeClosed} />
        <Text style={styles.errorTitle}>Order Not Found</Text>
        <TouchableOpacity style={styles.backHomeBtn} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.backHomeText}>Return to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isLive = ['placed', 'accepted', 'confirmed', 'preparing', 'ready', 'out_for_delivery'].includes(order.status);
  const canCancel = order.status === 'placed';
  const isPaidOnline = order.paymentMethod === 'online' || order.paymentMethod === 'qr' || order.paymentStatus === 'paid';

  // Dynamic context message based on kitchen order status
  const getDynamicStatusContent = () => {
    switch (order.status) {
      case 'placed':
        return {
          icon: 'hourglass-outline',
          iconColor: '#E65100',
          bgColor: '#FFF3E0',
          borderColor: '#FFE0B2',
          title: 'Awaiting Kitchen Acceptance',
          desc: 'Your order has been placed. Dhillon Dhaba kitchen is reviewing it and will accept shortly.',
          highlight: '🔔 Status updates dynamically in real-time',
        };
      case 'accepted':
      case 'confirmed':
        return {
          icon: 'checkmark-circle-outline',
          iconColor: '#1565C0',
          bgColor: '#E3F2FD',
          borderColor: '#BBDEFB',
          title: 'Order Accepted by Kitchen! 🎉',
          desc: 'Dhillon Dhaba has accepted your order. Fresh ingredients are queued and the clay tandoor is warming up!',
          highlight: '👨‍🍳 Chef is prepping your recipe',
        };
      case 'preparing':
        return {
          icon: 'flame',
          iconColor: Colors.primary,
          bgColor: '#FFF8E1',
          borderColor: '#FFE082',
          title: 'In Clay Tandoor & Handi!',
          desc: 'Chef is baking fresh rotis in the tandoor and preparing handi gravies with traditional Dhaba spices.',
          highlight: '🔥 Hot cooking in progress',
        };
      case 'ready':
        return {
          icon: 'cube-outline',
          iconColor: '#2E7D32',
          bgColor: '#E8F5E9',
          borderColor: '#C8E6C9',
          title: 'Order Packed & Ready!',
          desc: order.orderType === 'delivery'
            ? 'Your meal is freshly packed in insulated boxes and waiting for the delivery rider.'
            : 'Your takeaway meal is hot, packed, and ready for pickup at the counter!',
          highlight: '📦 Sealed hot & fresh',
        };
      case 'out_for_delivery':
        return {
          icon: 'bicycle',
          iconColor: '#1565C0',
          bgColor: '#E3F2FD',
          borderColor: '#BBDEFB',
          title: 'Feast is On The Way! 🛵',
          desc: 'The delivery partner is carrying your hot meal directly to your address.',
          highlight: '📍 Rider arriving soon',
        };
      case 'delivered':
        return {
          icon: 'restaurant',
          iconColor: '#2E7D32',
          bgColor: '#E8F5E9',
          borderColor: '#C8E6C9',
          title: 'Delivered! Enjoy Your Meal 🥘',
          desc: 'Your order was successfully delivered. Thank you for dining with Dhillon Dhaba!',
          highlight: '★ Please rate your experience',
        };
      case 'cancelled':
        return {
          icon: 'close-circle',
          iconColor: '#C62828',
          bgColor: '#FFEBEE',
          borderColor: '#FFCDD2',
          title: 'Order Cancelled',
          desc: order.cancellationReason || 'This order was cancelled.',
          highlight: 'Cancelled',
        };
      default:
        return {
          icon: 'receipt-outline',
          iconColor: Colors.text,
          bgColor: '#F5F5F5',
          borderColor: '#E0E0E0',
          title: 'Order Status',
          desc: `Current order status is ${order.status}.`,
          highlight: 'Updated',
        };
    }
  };

  const statusContent = getDynamicStatusContent();

  return (
    <View style={styles.container}>
      {/* Header with live sync */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Order #{order.orderNumber}</Text>
          <View style={styles.liveSyncRow}>
            <View style={styles.livePulseDot} />
            <Text style={styles.headerSubtitle}>
              Live Tracking • Synced{' '}
              {lastCheckedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Dynamic Kitchen Status Banner */}
        <View
          style={[
            styles.dynamicStatusCard,
            { backgroundColor: statusContent.bgColor, borderColor: statusContent.borderColor },
          ]}
        >
          <View style={styles.statusCardHeader}>
            <View style={[styles.statusIconWrap, { backgroundColor: '#FFFFFF' }]}>
              <Ionicons name={statusContent.icon as any} size={24} color={statusContent.iconColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.statusCardTitle, { color: statusContent.iconColor }]}>
                {statusContent.title}
              </Text>
              <Text style={styles.statusHighlightText}>{statusContent.highlight}</Text>
            </View>
          </View>
          <Text style={styles.statusCardDesc}>{statusContent.desc}</Text>
        </View>

        {/* Estimated Arrival Card (if live) */}
        {isLive && (
          <View style={styles.etaCard}>
            <View style={styles.etaHeader}>
              <View>
                <Text style={styles.etaLabel}>Estimated Arrival</Text>
                <Text style={styles.etaTime}>
                  {order.estimatedDeliveryTime
                    ? new Date(order.estimatedDeliveryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : '25-35 mins'}
                </Text>
              </View>
              <View style={styles.tandoorIconWrap}>
                <Ionicons name="flame" size={28} color={Colors.primary} />
              </View>
            </View>
            <Text style={styles.etaMessage}>
              Chef is preparing hot tandoor dishes & handi curries fresh for your meal.
            </Text>
          </View>
        )}

        {/* Dynamic Step Progress Tracker */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Preparation & Delivery Timeline</Text>
          <StepTracker currentStatus={order.status} />
        </View>

        {/* Payment Verification Banner */}
        <View style={styles.paymentBox}>
          {isPaidOnline ? (
            <View style={styles.paymentPaidRow}>
              <Ionicons name="checkmark-circle" size={18} color="#2E7D32" />
              <View style={{ flex: 1 }}>
                <Text style={styles.paymentPaidTitle}>Paid via UPI QR Code</Text>
                <Text style={styles.paymentPaidSub}>
                  Total ₹{order.totalAmount.toFixed(2)} received & verified
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.paymentCodRow}>
              <Ionicons name="cash" size={18} color="#E65100" />
              <View style={{ flex: 1 }}>
                <Text style={styles.paymentCodTitle}>Cash on Delivery</Text>
                <Text style={styles.paymentCodSub}>
                  Please keep exact cash of ₹{order.totalAmount.toFixed(2)} ready at delivery
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Contact Dhaba Kitchen Bar */}
        <View style={styles.contactCard}>
          <View style={styles.contactInfo}>
            <Text style={styles.contactTitle}>{outlet?.name || 'Dhillon Dhaba'}</Text>
            <Text style={styles.contactDesc}>Need to change address or ask kitchen?</Text>
          </View>
          <TouchableOpacity style={styles.callBtn} onPress={handleCallDhaba} activeOpacity={0.8}>
            <Ionicons name="call" size={16} color="#FFFFFF" />
            <Text style={styles.callBtnText}>Call Dhaba</Text>
          </TouchableOpacity>
        </View>

        {/* Delivery Details */}
        {order.orderType === 'delivery' && order.deliveryAddressLine1 && (
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionTitle}>Delivery Location</Text>
            <View style={styles.addressBox}>
              <Ionicons name="location-sharp" size={20} color={Colors.primary} />
              <View style={styles.addressContent}>
                <Text style={styles.addressMain}>{order.deliveryAddressLine1}</Text>
                {order.deliveryAddressLine2 && (
                  <Text style={styles.addressSub}>{order.deliveryAddressLine2}</Text>
                )}
                <Text style={styles.addressSub}>
                  {order.deliveryCity}, {order.deliveryPincode}
                </Text>
                {order.specialInstructions ? (
                  <Text style={styles.specialInstructions}>
                    Note: "{order.specialInstructions}"
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
        )}

        {/* Itemized Receipt */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Dish Details</Text>
          <View style={styles.receiptCard}>
            {order.items.map(item => (
              <View key={item.id} style={styles.receiptItem}>
                <View style={styles.receiptItemInfo}>
                  <Text style={styles.receiptItemName}>
                    {item.quantity} x {item.itemName}
                  </Text>
                  {item.variantName && (
                    <Text style={styles.receiptVariant}>{item.variantName}</Text>
                  )}
                  {item.addons.map(a => (
                    <Text key={a.id} style={styles.receiptAddon}>
                      + {a.name} (₹{a.priceDelta})
                    </Text>
                  ))}
                </View>
                <Text style={styles.receiptSubtotal}>₹{item.subtotal.toFixed(2)}</Text>
              </View>
            ))}

            <View style={styles.receiptDivider} />

            <View style={styles.receiptRow}>
              <Text style={styles.receiptRowLabel}>Item Total</Text>
              <Text style={styles.receiptRowVal}>₹{order.itemTotal.toFixed(2)}</Text>
            </View>

            <View style={styles.receiptRow}>
              <Text style={styles.receiptRowLabel}>Delivery Fee</Text>
              <Text style={styles.receiptRowVal}>₹{order.deliveryFee.toFixed(2)}</Text>
            </View>

            <View style={styles.receiptRow}>
              <Text style={styles.receiptRowLabel}>Packaging Fee</Text>
              <Text style={styles.receiptRowVal}>₹{order.packagingFee.toFixed(2)}</Text>
            </View>

            <View style={styles.receiptRow}>
              <Text style={styles.receiptRowLabel}>Taxes (GST)</Text>
              <Text style={styles.receiptRowVal}>₹{order.taxes.toFixed(2)}</Text>
            </View>

            {order.discountAmount > 0 && (
              <View style={styles.receiptRow}>
                <Text style={styles.discountLabel}>Coupon Discount ({order.appliedCouponCode})</Text>
                <Text style={styles.discountVal}>-₹{order.discountAmount.toFixed(2)}</Text>
              </View>
            )}

            <View style={styles.receiptDivider} />

            <View style={styles.totalRow}>
              <View>
                <Text style={styles.totalLabel}>Total Payable</Text>
                <Text style={styles.paymentMethodTag}>
                  Method: {order.paymentMethod.toUpperCase()} • Status: {order.paymentStatus.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.totalVal}>₹{order.totalAmount.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Cancellation button if allowed (only before kitchen accepts) */}
        {canCancel && (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={handleCancel}
            disabled={isCancelling}
          >
            {isCancelling ? (
              <ActivityIndicator color={Colors.badgeClosed} />
            ) : (
              <Text style={styles.cancelBtnText}>Cancel Order</Text>
            )}
          </TouchableOpacity>
        )}

        <View style={{ height: 40 + Math.max(insets.bottom, 20) }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    paddingTop: Platform.OS === 'ios' ? 52 : Platform.OS === 'android' ? 38 : Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    gap: 12,
  },
  backBtn: {
    padding: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  liveSyncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  livePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4CAF50',
  },
  headerSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  refreshBtn: {
    padding: 6,
    backgroundColor: '#FFF8E1',
    borderRadius: BorderRadius.full,
  },
  scroll: {
    flex: 1,
    padding: Spacing.md,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: Spacing.lg,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: Colors.textMuted,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 12,
  },
  backHomeBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.sm,
  },
  backHomeText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dynamicStatusCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1.5,
  },
  statusCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  statusIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
  },
  statusCardTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  statusHighlightText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  statusCardDesc: {
    fontSize: 12.5,
    color: Colors.text,
    lineHeight: 18,
    marginTop: 4,
  },
  etaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  etaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  etaLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  etaTime: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.primaryDark,
    marginTop: 2,
  },
  tandoorIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF8E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  etaMessage: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 17,
  },
  sectionWrap: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 8,
  },
  paymentBox: {
    marginBottom: Spacing.md,
  },
  paymentPaidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#E8F5E9',
    padding: 12,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  paymentPaidTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#2E7D32',
  },
  paymentPaidSub: {
    fontSize: 11,
    color: '#388E3C',
    marginTop: 2,
  },
  paymentCodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF8E1',
    padding: 12,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#FFE082',
  },
  paymentCodTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#E65100',
  },
  paymentCodSub: {
    fontSize: 11,
    color: '#BF360C',
    marginTop: 2,
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  contactInfo: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  contactDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  callBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  addressBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  addressContent: {
    flex: 1,
  },
  addressMain: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  addressSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  specialInstructions: {
    fontSize: 11,
    color: '#E65100',
    fontStyle: 'italic',
    marginTop: 6,
  },
  receiptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  receiptItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 6,
  },
  receiptItemInfo: {
    flex: 1,
  },
  receiptItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  receiptVariant: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  receiptAddon: {
    fontSize: 11,
    color: Colors.textLight,
  },
  receiptSubtotal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  receiptDivider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 8,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  receiptRowLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  receiptRowVal: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  discountLabel: {
    fontSize: 12,
    color: Colors.badgeOpen,
  },
  discountVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.badgeOpen,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  paymentMethodTag: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  totalVal: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  cancelBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.badgeClosed,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelBtnText: {
    color: Colors.badgeClosed,
    fontWeight: '700',
    fontSize: 13,
  },
});
