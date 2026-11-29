import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { OrderDetailDto } from '../../types';
import { ErrorBoundary } from '../../components/ErrorBoundary';

export const AdminOrdersScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<OrderDetailDto[]>([]);
  const [allOrdersForCounters, setAllOrdersForCounters] = useState<OrderDetailDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  useEffect(() => {
    loadOrders(true);
    // Dynamic real-time auto-refresh every 5 seconds for kitchen queue
    const interval = setInterval(() => {
      loadOrders(false);
    }, 5000);
    return () => clearInterval(interval);
  }, [statusFilter]);

  const loadOrders = async (showLoading: boolean = false) => {
    try {
      if (showLoading) setIsLoading(true);
      const res = await adminApi.getAdminOrders(
        statusFilter === 'all' ? undefined : statusFilter
      );
      setOrders(res.orders || []);
      setLastRefreshedAt(new Date());

      // If viewing a filtered tab, also refresh counts in background
      if (statusFilter !== 'all') {
        adminApi.getAdminOrders(undefined, 1, 100).then(allRes => {
          setAllOrdersForCounters(allRes.orders || []);
        }).catch(() => {});
      } else {
        setAllOrdersForCounters(res.orders || []);
      }
    } catch (err) {
      console.warn('Failed to load admin orders', err);
    } finally {
      if (showLoading) setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadOrders(false);
  };

  const handleUpdateStatus = async (orderId: number, nextStatus: string, label: string) => {
    try {
      setUpdatingId(orderId);
      const updated = await adminApi.updateOrderStatus(orderId, nextStatus);
      setOrders(prev =>
        prev.map(o => (o.id === orderId ? { ...o, status: updated.status } : o))
      );
      // Also update background counters list
      setAllOrdersForCounters(prev =>
        prev.map(o => (o.id === orderId ? { ...o, status: updated.status } : o))
      );
      Alert.alert('Status Updated', `Order #${orderId} marked as "${label}"`);
    } catch (err: any) {
      Alert.alert('Update Failed', err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRejectOrder = (orderId: number) => {
    Alert.prompt
      ? Alert.prompt(
          'Reject Order',
          'Enter reason for cancelling this order (e.g., Outlet too busy, Item out of stock):',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Reject Order',
              style: 'destructive',
              onPress: async reason => {
                await handleUpdateStatus(orderId, 'cancelled', reason || 'Kitchen rejected order');
              },
            },
          ]
        )
      : Alert.alert(
          'Reject Order',
          'Are you sure you want to cancel and reject this order from Dhillon Dhaba?',
          [
            { text: 'No, Keep Order', style: 'cancel' },
            {
              text: 'Yes, Reject',
              style: 'destructive',
              onPress: async () => {
                await handleUpdateStatus(orderId, 'cancelled', 'Kitchen rejected order');
              },
            },
          ]
        );
  };

  // Compute status counts for queue filter tabs
  const sourceForCounts = statusFilter === 'all' ? orders : allOrdersForCounters;
  const pendingCount = sourceForCounts.filter(o => o.status === 'placed').length;
  const inKitchenCount = sourceForCounts.filter(o => o.status === 'accepted' || o.status === 'preparing').length;
  const outCount = sourceForCounts.filter(o => o.status === 'ready' || o.status === 'out_for_delivery').length;
  const deliveredCount = sourceForCounts.filter(o => o.status === 'delivered').length;

  const renderOrder = ({ item }: { item: OrderDetailDto }) => {
    const isPlaced = item.status === 'placed';
    const isAccepted = item.status === 'accepted' || item.status === 'confirmed';
    const isPreparing = item.status === 'preparing';
    const isReady = item.status === 'ready';
    const isOutForDelivery = item.status === 'out_for_delivery';
    const isDelivered = item.status === 'delivered';
    const isCancelled = item.status === 'cancelled';
    const isUpdating = updatingId === item.id;

    const isPaidOnline = item.paymentMethod === 'online' || item.paymentMethod === 'qr' || item.paymentStatus === 'paid';

    return (
      <View style={[styles.orderCard, isPlaced && styles.orderCardPending]}>
        {/* Pending Order Notice Banner */}
        {isPlaced && (
          <View style={styles.pendingAlertBanner}>
            <Ionicons name="notifications" size={16} color="#D84315" />
            <Text style={styles.pendingAlertText}>
              NEW ORDER: Action Required (Accept or Reject)
            </Text>
          </View>
        )}

        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.orderNumberRow}>
              <Text style={styles.orderNumber}>#{item.orderNumber}</Text>
              <View style={styles.orderTypeTag}>
                <Ionicons
                  name={item.orderType === 'delivery' ? 'bicycle' : 'restaurant'}
                  size={12}
                  color={item.orderType === 'delivery' ? '#1565C0' : '#2E7D32'}
                />
                <Text
                  style={[
                    styles.orderTypeText,
                    { color: item.orderType === 'delivery' ? '#1565C0' : '#2E7D32' },
                  ]}
                >
                  {item.orderType === 'delivery' ? 'Delivery' : 'Takeaway'}
                </Text>
              </View>
            </View>
            <Text style={styles.orderTime}>
              Placed: {new Date(item.placedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
              {new Date(item.placedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
            </Text>
          </View>

          {/* Status Badge */}
          <View
            style={[
              styles.statusBadge,
              isPlaced && styles.statusBadgePlaced,
              isAccepted && styles.statusBadgeAccepted,
              isPreparing && styles.statusBadgePreparing,
              isReady && styles.statusBadgeReady,
              isOutForDelivery && styles.statusBadgeOut,
              isDelivered && styles.statusBadgeDelivered,
              isCancelled && styles.statusBadgeCancelled,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                isPlaced && { color: '#BF360C' },
                isAccepted && { color: '#0D47A1' },
                isPreparing && { color: '#E65100' },
                isReady && { color: '#2E7D32' },
                isOutForDelivery && { color: '#1565C0' },
                isDelivered && { color: '#1B5E20' },
                isCancelled && { color: '#B71C1C' },
              ]}
            >
              {isPlaced
                ? 'PENDING'
                : isAccepted
                ? 'ACCEPTED'
                : isPreparing
                ? 'IN TANDOOR'
                : isReady
                ? 'READY'
                : isOutForDelivery
                ? 'DISPATCHED'
                : item.status.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Payment Mode Strip */}
        <View style={styles.paymentStrip}>
          {isPaidOnline ? (
            <View style={styles.paymentBadgePaid}>
              <Ionicons name="qr-code-outline" size={13} color="#2E7D32" />
              <Text style={styles.paymentBadgePaidText}>
                QR CODE PAYMENT (PAID VIA UPI ✅)
              </Text>
            </View>
          ) : (
            <View style={styles.paymentBadgeCod}>
              <Ionicons name="cash-outline" size={13} color="#B26A00" />
              <Text style={styles.paymentBadgeCodText}>
                CASH ON DELIVERY (Collect ₹{item.totalAmount.toFixed(2)})
              </Text>
            </View>
          )}
        </View>

        {/* Customer Location */}
        {item.deliveryAddressLine1 && (
          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={14} color={Colors.textMuted} />
            <Text style={styles.addressText} numberOfLines={1}>
              {item.deliveryAddressLine1}, {item.deliveryCity} {item.deliveryPincode ? `(${item.deliveryPincode})` : ''}
            </Text>
          </View>
        )}

        {/* Customer Cooking Instructions */}
        {item.specialInstructions ? (
          <View style={styles.noteRow}>
            <Ionicons name="restaurant-outline" size={14} color="#D84315" />
            <Text style={styles.noteText}>
              Chef Note: "{item.specialInstructions}"
            </Text>
          </View>
        ) : null}

        {/* Dishes list */}
        <View style={styles.itemsBox}>
          {(item.items || []).map(dish => (
            <View key={dish.id} style={styles.dishLine}>
              <Text style={styles.dishQty}>{dish.quantity}x</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.dishName}>
                  {dish.itemName}{' '}
                  {dish.variantName ? (
                    <Text style={styles.dishVariant}>({dish.variantName})</Text>
                  ) : null}
                </Text>
                {dish.addons && dish.addons.length > 0 && (
                  <Text style={styles.dishAddons}>
                    + {dish.addons.map(a => a.name).join(', ')}
                  </Text>
                )}
              </View>
              <Text style={styles.dishPrice}>₹{dish.subtotal.toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* Footer with total & kitchen transition actions */}
        <View style={styles.cardFooter}>
          <View style={styles.footerSummaryRow}>
            <View>
              <Text style={styles.totalLabel}>Total Payable</Text>
              <Text style={styles.totalAmount}>₹{item.totalAmount.toFixed(2)}</Text>
            </View>
            <View style={styles.footerMetaGroup}>
              <View style={styles.itemCountBadge}>
                <Text style={styles.itemCountText}>
                  {(item.items || []).reduce((acc, it) => acc + (it.quantity || 1), 0)} items
                </Text>
              </View>
              {isPaidOnline ? (
                <View style={[styles.footerPaymentBadge, { backgroundColor: '#E8F5E9' }]}>
                  <Ionicons name="checkmark-circle" size={12} color="#2E7D32" />
                  <Text style={[styles.footerPaymentText, { color: '#2E7D32' }]}>Paid Online</Text>
                </View>
              ) : (
                <View style={[styles.footerPaymentBadge, { backgroundColor: '#FFF8E1' }]}>
                  <Ionicons name="cash-outline" size={12} color="#B26A00" />
                  <Text style={[styles.footerPaymentText, { color: '#B26A00' }]}>Cash on Delivery</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.actionBtns}>
            {isUpdating ? (
              <View style={styles.updatingBox}>
                <ActivityIndicator color={Colors.primary} size="small" />
                <Text style={styles.updatingText}>Updating order...</Text>
              </View>
            ) : (
              <>
                {/* 1. Placed -> Accept Order (or Reject) */}
                {isPlaced && (
                  <View style={styles.actionRowTwoBtns}>
                    <TouchableOpacity
                      style={[styles.statusBtn, styles.btnReject, styles.flexBtn]}
                      onPress={() => handleRejectOrder(item.id)}
                    >
                      <Ionicons name="close" size={15} color="#D32F2F" />
                      <Text style={[styles.statusBtnText, { color: '#D32F2F' }]}>Reject</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.statusBtn, styles.btnAccept, styles.flexBtn]}
                      onPress={() => handleUpdateStatus(item.id, 'accepted', 'Accepted by Kitchen')}
                    >
                      <Ionicons name="checkmark-circle" size={16} color="#FFF" />
                      <Text style={styles.statusBtnText} numberOfLines={1}>Accept Order</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* 2. Accepted -> Start Cooking */}
                {isAccepted && (
                  <TouchableOpacity
                    style={[styles.statusBtn, styles.btnPrepare, styles.fullWidthBtn]}
                    onPress={() => handleUpdateStatus(item.id, 'preparing', 'In Tandoor Prep')}
                  >
                    <Ionicons name="flame" size={16} color="#FFF" />
                    <Text style={styles.statusBtnText}>Start Cooking (In Tandoor)</Text>
                  </TouchableOpacity>
                )}

                {/* 3. Preparing -> Mark Ready or Dispatch */}
                {isPreparing && (
                  <View style={styles.actionRowTwoBtns}>
                    <TouchableOpacity
                      style={[styles.statusBtn, styles.btnReady, styles.flexBtn]}
                      onPress={() => handleUpdateStatus(item.id, 'ready', 'Order Ready & Packed')}
                    >
                      <Ionicons name="cube-outline" size={15} color="#FFF" />
                      <Text style={styles.statusBtnText} numberOfLines={1}>Packed Ready</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.statusBtn, styles.btnDispatch, styles.flexBtn]}
                      onPress={() => handleUpdateStatus(item.id, 'out_for_delivery', 'Out for Delivery')}
                    >
                      <Ionicons name="bicycle" size={16} color="#FFF" />
                      <Text style={styles.statusBtnText} numberOfLines={1}>Send with Rider</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* 4. Ready -> Send with Rider (Delivery) or Deliver (Pickup) */}
                {isReady && (
                  <TouchableOpacity
                    style={[styles.statusBtn, styles.btnDispatch, styles.fullWidthBtn]}
                    onPress={() =>
                      handleUpdateStatus(
                        item.id,
                        item.orderType === 'delivery' ? 'out_for_delivery' : 'delivered',
                        item.orderType === 'delivery' ? 'Out for Delivery' : 'Handed to Customer'
                      )
                    }
                  >
                    <Ionicons
                      name={item.orderType === 'delivery' ? 'bicycle' : 'checkmark-done'}
                      size={16}
                      color="#FFF"
                    />
                    <Text style={styles.statusBtnText}>
                      {item.orderType === 'delivery' ? 'Send with Rider' : 'Hand to Customer'}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* 5. Out For Delivery -> Mark Delivered */}
                {isOutForDelivery && (
                  <TouchableOpacity
                    style={[styles.statusBtn, styles.btnDeliver, styles.fullWidthBtn]}
                    onPress={() => handleUpdateStatus(item.id, 'delivered', 'Order Delivered')}
                  >
                    <Ionicons name="checkmark-done" size={16} color="#FFF" />
                    <Text style={styles.statusBtnText}>Mark Delivered</Text>
                  </TouchableOpacity>
                )}

                {/* Completed */}
                {isDelivered && (
                  <View style={styles.deliveredPill}>
                    <Ionicons name="checkmark-circle" size={16} color="#2E7D32" />
                    <Text style={styles.deliveredPillText}>Order Delivered</Text>
                  </View>
                )}

                {/* Cancelled */}
                {isCancelled && (
                  <View style={styles.cancelledPill}>
                    <Ionicons name="close-circle" size={16} color="#D32F2F" />
                    <Text style={styles.cancelledPillText}>Cancelled</Text>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <ErrorBoundary fallbackMessage="Unable to display Kitchen Orders screen.">
      <View style={styles.container}>
        {/* Header with live sync */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Kitchen Orders Queue</Text>
            <View style={styles.syncRow}>
              <View style={styles.liveDot} />
              <Text style={styles.syncText}>
                Live Sync Active • Last updated{' '}
                {lastRefreshedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshIconBtn}>
            <Ionicons name="refresh" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Filter Tabs with dynamic counter badges */}
        <View style={styles.filterBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {[
              { key: 'all', label: 'All Orders', count: sourceForCounts.length },
              { key: 'placed', label: 'Pending Acceptance', count: pendingCount, highlight: pendingCount > 0 },
              { key: 'preparing', label: 'In Kitchen', count: inKitchenCount },
              { key: 'out_for_delivery', label: 'Out for Delivery', count: outCount },
              { key: 'delivered', label: 'Delivered', count: deliveredCount },
            ].map(tab => {
              const isSelected = statusFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[
                    styles.filterTab,
                    isSelected && styles.filterTabActive,
                    tab.highlight && !isSelected && styles.filterTabHighlight,
                  ]}
                  onPress={() => setStatusFilter(tab.key)}
                >
                  <Text
                    style={[
                      styles.filterTabText,
                      isSelected && styles.filterTabTextActive,
                      tab.highlight && !isSelected && { color: '#D84315', fontWeight: '700' },
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {tab.count !== undefined && (
                    <View
                      style={[
                        styles.countBadge,
                        isSelected && styles.countBadgeActive,
                        tab.highlight && !isSelected && styles.countBadgeHighlight,
                      ]}
                    >
                      <Text
                        style={[
                          styles.countBadgeText,
                          isSelected && styles.countBadgeTextActive,
                          tab.highlight && !isSelected && { color: '#FFFFFF' },
                        ]}
                      >
                        {tab.count}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {isLoading && !refreshing ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Fetching dynamic kitchen queue...</Text>
          </View>
        ) : (
          <FlatList
            data={orders}
            keyExtractor={item => item.id.toString()}
            renderItem={renderOrder}
            contentContainerStyle={[styles.listContent, { paddingBottom: Math.max(insets.bottom, 16) + 24 }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="receipt-outline" size={54} color={Colors.textLight} />
                <Text style={styles.emptyTitle}>No orders in this queue</Text>
                <Text style={styles.emptySubtitle}>
                  All new customer orders will appear dynamically here for kitchen acceptance.
                </Text>
              </View>
            }
          />
        )}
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
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
  },
  syncText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  refreshIconBtn: {
    padding: 6,
    backgroundColor: '#FFF8E1',
    borderRadius: BorderRadius.full,
  },
  filterBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    backgroundColor: '#F5F5F5',
    gap: 6,
  },
  filterTabActive: {
    backgroundColor: Colors.primary,
  },
  filterTabHighlight: {
    backgroundColor: '#FBE9E7',
    borderWidth: 1,
    borderColor: '#FFAB91',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  countBadge: {
    backgroundColor: '#E0E0E0',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  countBadgeHighlight: {
    backgroundColor: '#D84315',
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.text,
  },
  countBadgeTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: Spacing.md,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  orderCardPending: {
    borderColor: '#FF8A65',
    borderWidth: 1.5,
    backgroundColor: '#FFFAF8',
  },
  pendingAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FBE9E7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    marginBottom: 8,
  },
  pendingAlertText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D84315',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  orderNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  orderTypeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F3F5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  orderTypeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  orderTime: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusBadgePlaced: {
    backgroundColor: '#FBE9E7',
    borderColor: '#FF8A65',
  },
  statusBadgeAccepted: {
    backgroundColor: '#E3F2FD',
    borderColor: '#90CAF9',
  },
  statusBadgePreparing: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FFB74D',
  },
  statusBadgeReady: {
    backgroundColor: '#E8F5E9',
    borderColor: '#81C784',
  },
  statusBadgeOut: {
    backgroundColor: '#E3F2FD',
    borderColor: '#64B5F6',
  },
  statusBadgeDelivered: {
    backgroundColor: '#E8F5E9',
    borderColor: '#A5D6A7',
  },
  statusBadgeCancelled: {
    backgroundColor: '#FFEBEE',
    borderColor: '#EF9A9A',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  paymentStrip: {
    marginVertical: 4,
  },
  paymentBadgePaid: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  paymentBadgePaidText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#2E7D32',
  },
  paymentBadgeCod: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  paymentBadgeCodText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#B26A00',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  addressText: {
    fontSize: 11,
    color: Colors.textMuted,
    flex: 1,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF3E0',
    padding: 7,
    borderRadius: 4,
    marginTop: 6,
  },
  noteText: {
    fontSize: 11.5,
    color: '#D84315',
    fontWeight: '600',
    flex: 1,
  },
  itemsBox: {
    backgroundColor: '#FAFAFA',
    borderRadius: BorderRadius.sm,
    padding: 10,
    marginVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  dishLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 3,
  },
  dishQty: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
    width: 26,
    marginTop: 1,
  },
  dishName: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.text,
  },
  dishVariant: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '400',
  },
  dishAddons: {
    fontSize: 10.5,
    color: '#757575',
    marginTop: 1,
  },
  dishPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  cardFooter: {
    paddingTop: 10,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    gap: 10,
  },
  footerSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerMetaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemCountBadge: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  itemCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  footerPaymentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  footerPaymentText: {
    fontSize: 11,
    fontWeight: '700',
  },
  totalLabel: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  actionBtns: {
    width: '100%',
  },
  actionRowTwoBtns: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  flexBtn: {
    flex: 1,
    justifyContent: 'center',
  },
  fullWidthBtn: {
    width: '100%',
    justifyContent: 'center',
  },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: BorderRadius.sm,
    gap: 6,
    minHeight: 40,
  },
  btnAccept: {
    backgroundColor: '#2E7D32',
  },
  btnReject: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D32F2F',
  },
  btnPrepare: {
    backgroundColor: '#E65100',
  },
  btnReady: {
    backgroundColor: '#1976D2',
  },
  btnDispatch: {
    backgroundColor: '#0288D1',
  },
  btnDeliver: {
    backgroundColor: '#2E7D32',
  },
  statusBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12.5,
    textAlign: 'center',
  },
  updatingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  updatingText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  deliveredPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#E8F5E9',
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    width: '100%',
  },
  deliveredPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2E7D32',
  },
  cancelledPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFEBEE',
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    width: '100%',
  },
  cancelledPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D32F2F',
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
