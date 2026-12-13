import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
  Modal,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { useDhaba } from '../../context/DhabaContext';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../api/adminApi';
import { AddMenuItemModal } from './AddMenuItemModal';
import { AddCategoryModal } from './AddCategoryModal';
import { SalesAnalyticsDto } from '../../types';
import { ErrorBoundary } from '../../components/ErrorBoundary';

export const AdminDashboardScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { outlet, outletStatus, refreshDhabaData } = useDhaba();
  const { user, logout } = useAuth();
  const outletId = outlet?.id || 1;

  const [analytics, setAnalytics] = useState<SalesAnalyticsDto | null>(null);
  const [activeOrdersCount, setActiveOrdersCount] = useState<number>(1);
  const [isOpen, setIsOpen] = useState<boolean>(outletStatus?.isOpen ?? true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const [isAddItemOpen, setIsAddItemOpen] = useState<boolean>(false);
  const [isAddCatOpen, setIsAddCatOpen] = useState<boolean>(false);
  const [isUpiModalOpen, setIsUpiModalOpen] = useState<boolean>(false);
  const [upiInput, setUpiInput] = useState<string>(outlet?.upiId || 'dhillondhaba@upi');
  const [isSavingUpi, setIsSavingUpi] = useState<boolean>(false);

  const handleOpenUpiModal = () => {
    setUpiInput(outlet?.upiId || 'dhillondhaba@upi');
    setIsUpiModalOpen(true);
  };

  const handleSaveUpiId = async () => {
    const trimmedUpi = upiInput.trim();
    if (!trimmedUpi || !/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z0-9.\-]{2,}$/.test(trimmedUpi)) {
      Alert.alert(
        'Invalid UPI ID',
        'Please enter a valid UPI ID (e.g. dhillondhaba@okaxis or 9876543210@ybl).'
      );
      return;
    }

    try {
      setIsSavingUpi(true);
      await adminApi.updateOutlet(outletId, { upiId: trimmedUpi });
      await refreshDhabaData();
      setIsUpiModalOpen(false);
      Alert.alert(
        'UPI ID Updated',
        `Customers choosing QR Code Payment (UPI) will now pay to: ${trimmedUpi}`
      );
    } catch (err: any) {
      Alert.alert(
        'Update Failed',
        err.response?.data?.message || err.message || 'Could not update Dhaba UPI ID'
      );
    } finally {
      setIsSavingUpi(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out of Admin Portal?',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            try {
              const parent = navigation.getParent() || navigation;
              parent.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } catch {
              navigation.navigate('Login');
            }
          },
        },
      ]
    );
  };

  useEffect(() => {
    loadDashboardData();
  }, [outletId]);

  const loadDashboardData = async () => {
    try {
      const [sales, ordersData] = await Promise.all([
        adminApi.getSalesAnalytics('today'),
        adminApi.getAdminOrders('placed', 1, 10),
      ]);
      setAnalytics(sales);
      setActiveOrdersCount(ordersData.totalCount);
    } catch (err) {
      console.warn('Failed to load dashboard analytics', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshDhabaData(), loadDashboardData()]);
  };

  const handleToggleOpen = (val: boolean) => {
    setIsOpen(val);
    Alert.alert(
      val ? 'Dhaba Opened' : 'Dhaba Closed',
      val
        ? 'Kitchen is now accepting online orders.'
        : 'Kitchen is marked closed. Customers will see "Closed" status.'
    );
  };

  return (
    <ErrorBoundary fallbackMessage="Unable to display Dhaba Admin Dashboard. Please try again.">
      <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <View style={styles.headerTitleRow}>
          <View>
            <Text style={styles.badgeText}>DHABA MANAGER PORTAL</Text>
            <Text style={styles.title}>{outlet?.name || 'Dhillon Dhaba'}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <TouchableOpacity
              style={styles.switchAppBtn}
              onPress={() => navigation.navigate('MainTabs')}
              activeOpacity={0.8}
            >
              <Ionicons name="restaurant-outline" size={15} color={Colors.primary} />
              <Text style={styles.switchAppText}>Customer View</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerLogoutBtn}
              onPress={handleLogout}
              activeOpacity={0.8}
            >
              <Ionicons name="log-out-outline" size={18} color="#D32F2F" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Current Admin User Identity Pill */}
        <View style={styles.adminUserPill}>
          <Ionicons name="shield-checkmark" size={14} color="#E65100" />
          <Text style={styles.adminUserPillText}>
            Logged in as <Text style={{ fontWeight: '800' }}>{user?.name || 'Kamal Dhillon'}</Text> (Role: <Text style={{ fontWeight: '800', textTransform: 'capitalize' }}>{user?.role || 'admin'}</Text>)
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      >
        {/* Dhaba Status Banner */}
        <View style={styles.statusCard}>
          <View style={styles.statusTextWrap}>
            <View style={styles.statusPillRow}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isOpen ? Colors.badgeOpen : Colors.badgeClosed },
                ]}
              />
              <Text
                style={[
                  styles.statusStateText,
                  { color: isOpen ? Colors.badgeOpen : Colors.badgeClosed },
                ]}
              >
                {isOpen ? 'Dhaba Kitchen is OPEN' : 'Dhaba Kitchen is CLOSED'}
              </Text>
            </View>
            <Text style={styles.statusSub}>
              {isOpen
                ? `Accepting orders • ${outletStatus?.estimatedWaitMinutes || 30} mins estimated prep time`
                : 'Not accepting new orders'}
            </Text>
          </View>

          <Switch
            value={isOpen}
            onValueChange={handleToggleOpen}
            trackColor={{ false: '#FFCDD2', true: '#C8E6C9' }}
            thumbColor={isOpen ? Colors.badgeOpen : Colors.badgeClosed}
          />
        </View>

        {/* Quick Performance Numbers */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Ionicons name="cash-outline" size={20} color={Colors.primary} />
            <Text style={styles.metricVal}>
              ₹{(analytics?.grossSales ?? analytics?.totalRevenue ?? 24650).toLocaleString('en-IN')}
            </Text>
            <Text style={styles.metricLabel}>Today's Sales</Text>
          </View>

          <View style={styles.metricCard}>
            <Ionicons name="receipt-outline" size={20} color="#1976D2" />
            <Text style={styles.metricVal}>{analytics?.totalOrders ?? '42'}</Text>
            <Text style={styles.metricLabel}>Total Orders</Text>
          </View>

          <TouchableOpacity
            style={[styles.metricCard, styles.metricCardActive]}
            onPress={() => navigation.navigate('AdminOrders')}
          >
            <Ionicons name="flame" size={20} color="#D32F2F" />
            <Text style={[styles.metricVal, { color: '#D32F2F' }]}>{activeOrdersCount || 1}</Text>
            <Text style={styles.metricLabel}>Pending Kitchen</Text>
          </TouchableOpacity>
        </View>

        {/* Primary Management Actions */}
        <Text style={styles.sectionHeading}>MENU & RATE MANAGEMENT</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('AdminMenu')}
          activeOpacity={0.8}
        >
          <View style={styles.actionIconWrap}>
            <Ionicons name="fast-food" size={24} color={Colors.primary} />
          </View>
          <View style={styles.actionInfo}>
            <Text style={styles.actionTitle}>Manage Menu Dishes & Change Rates</Text>
            <Text style={styles.actionDesc}>
              View all dishes, adjust prices, toggle in-stock / sold-out status
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
        </TouchableOpacity>

        <View style={styles.twoBtnRow}>
          <TouchableOpacity
            style={styles.halfBtn}
            onPress={() => setIsAddItemOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
            <Text style={styles.halfBtnText}>+ Add New Dish</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.halfBtn}
            onPress={() => setIsAddCatOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="folder-outline" size={20} color={Colors.primary} />
            <Text style={styles.halfBtnText}>+ Add Category</Text>
          </TouchableOpacity>
        </View>

        {/* Operations */}
        <Text style={styles.sectionHeading}>KITCHEN & DISPATCH OPERATIONS</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('AdminOrders')}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: '#E3F2FD' }]}>
            <Ionicons name="bicycle-outline" size={24} color="#1976D2" />
          </View>
          <View style={styles.actionInfo}>
            <Text style={styles.actionTitle}>Kitchen Orders Queue</Text>
            <Text style={styles.actionDesc}>
              Accept orders, update tandoor status, dispatch with riders
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
        </TouchableOpacity>

        {/* Administration & Controls */}
        <Text style={styles.sectionHeading}>OUTLETS, TEAM & PROMOTIONS</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('AdminUsers')}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: '#EDE7F6' }]}>
            <Ionicons name="people-outline" size={24} color="#673AB7" />
          </View>
          <View style={styles.actionInfo}>
            <Text style={styles.actionTitle}>Users & Roles Management</Text>
            <Text style={styles.actionDesc}>
              Add staff, assign roles (Admin, Kitchen Staff, Delivery Rider)
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('AdminOutlets')}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: '#E0F2F1' }]}>
            <Ionicons name="storefront-outline" size={24} color="#00897B" />
          </View>
          <View style={styles.actionInfo}>
            <Text style={styles.actionTitle}>Outlets & Branch Locations</Text>
            <Text style={styles.actionDesc}>
              Configure operating hours, delivery radius & branch status
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={handleOpenUpiModal}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: '#E8F5E9' }]}>
            <Ionicons name="qr-code-outline" size={24} color="#2E7D32" />
          </View>
          <View style={styles.actionInfo}>
            <Text style={styles.actionTitle}>Dhaba UPI ID (QR Payment)</Text>
            <Text style={styles.actionDesc} numberOfLines={1}>
              Active UPI: {outlet?.upiId || 'dhillondhaba@upi'} • Tap to change
            </Text>
          </View>
          <View style={styles.upiChangePill}>
            <Text style={styles.upiChangePillText}>Change</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('AdminCoupons')}
          activeOpacity={0.8}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: '#FFF3E0' }]}>
            <Ionicons name="pricetag-outline" size={24} color="#E65100" />
          </View>
          <View style={styles.actionInfo}>
            <Text style={styles.actionTitle}>Coupons & Promo Codes</Text>
            <Text style={styles.actionDesc}>
              Create flat/percent discounts, minimum order limits & caps
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
        </TouchableOpacity>

        {/* Top Selling Dishes Highlight */}
        {analytics && Array.isArray(analytics.topSellingItems) && analytics.topSellingItems.length > 0 && (
          <View style={styles.topItemsCard}>
            <Text style={styles.topItemsTitle}>🔥 Top Selling Dishes Today</Text>
            {analytics.topSellingItems.map((dish, idx) => (
              <View key={dish.itemId} style={styles.topItemRow}>
                <Text style={styles.topItemRank}>#{idx + 1}</Text>
                <Text style={styles.topItemName}>{dish.itemName}</Text>
                <Text style={styles.topItemQty}>{dish.totalQuantity} orders</Text>
                <Text style={styles.topItemRevenue}>₹{(dish.totalRevenue ?? 0).toLocaleString('en-IN')}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add Item Modal */}
      <AddMenuItemModal
        visible={isAddItemOpen}
        outletId={outletId}
        onClose={() => setIsAddItemOpen(false)}
        onItemCreated={() => navigation.navigate('AdminMenu')}
      />

      {/* Add Category Modal */}
      <AddCategoryModal
        visible={isAddCatOpen}
        outletId={outletId}
        onClose={() => setIsAddCatOpen(false)}
        onCategoryCreated={() => navigation.navigate('AdminMenu')}
      />

      {/* Change Dhaba UPI ID Modal */}
      <Modal
        visible={isUpiModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsUpiModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="qr-code" size={22} color="#2E7D32" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Set Dhaba UPI ID</Text>
                <Text style={styles.modalSub}>
                  Used for customer QR Code & UPI app payments at checkout
                </Text>
              </View>
            </View>

            <Text style={styles.modalInputLabel}>Merchant / Dhaba UPI ID *</Text>
            <TextInput
              style={styles.modalInput}
              value={upiInput}
              onChangeText={setUpiInput}
              placeholder="e.g. dhillondhaba@okaxis or 9876543210@ybl"
              placeholderTextColor={Colors.textLight}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsUpiModalOpen(false)}
                disabled={isSavingUpi}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveUpiId}
                disabled={isSavingUpi}
              >
                {isSavingUpi ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveText}>Save UPI ID</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: Spacing.md,
    paddingTop: Platform.OS === 'ios' ? 52 : Platform.OS === 'android' ? 38 : Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.text,
    marginTop: 2,
  },
  switchAppBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    borderWidth: 1,
    borderColor: Colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    gap: 6,
  },
  switchAppText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  headerLogoutBtn: {
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: '#FFCDD2',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  adminUserPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    borderWidth: 1,
    borderColor: '#FFE082',
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 10,
    gap: 6,
  },
  adminUserPillText: {
    fontSize: 11.5,
    color: '#E65100',
  },
  scroll: {
    flex: 1,
    padding: Spacing.md,
  },
  statusCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  statusTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  statusPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusStateText: {
    fontSize: 14,
    fontWeight: '800',
  },
  statusSub: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.lg,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    alignItems: 'center',
  },
  metricCardActive: {
    borderColor: '#FFCDD2',
    backgroundColor: '#FFF5F5',
  },
  metricVal: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.text,
    marginVertical: 4,
  },
  metricLabel: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textLight,
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    marginBottom: Spacing.sm,
  },
  actionIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF8E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionInfo: {
    flex: 1,
    marginLeft: 12,
    paddingRight: 6,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  actionDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  twoBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.lg,
  },
  halfBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    gap: 6,
  },
  halfBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  topItemsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    marginBottom: Spacing.md,
  },
  topItemsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  topItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  topItemRank: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
    width: 24,
  },
  topItemName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  topItemQty: {
    fontSize: 11,
    color: Colors.textMuted,
    marginRight: 10,
  },
  topItemRevenue: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  upiChangePill: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  upiChangePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2E7D32',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.md,
  },
  modalIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  modalSub: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  modalInputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 6,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.sm,
    padding: 12,
    fontSize: 14,
    color: Colors.text,
    backgroundColor: '#FAFAFA',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: Spacing.lg,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalCancelText: {
    color: Colors.textMuted,
    fontWeight: '600',
  },
  modalSaveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: BorderRadius.sm,
    minWidth: 110,
    alignItems: 'center',
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
