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
import { EditOutletModal } from './EditOutletModal';
import { AddOutletModal } from './AddOutletModal';
import { OutletResponseDto } from '../../types';
import { ErrorBoundary } from '../../components/ErrorBoundary';

export const AdminOutletsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [outlets, setOutlets] = useState<OutletResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const [selectedOutlet, setSelectedOutlet] = useState<OutletResponseDto | null>(null);
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);

  useEffect(() => {
    loadOutlets();
  }, []);

  const loadOutlets = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getOutlets();
      setOutlets(res);
    } catch (err) {
      console.warn('Failed to load outlets', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadOutlets();
  };

  const handleToggleStatus = async (item: OutletResponseDto) => {
    const isCurrentlyOpen = item.status === 'open' || item.status === 'active';
    const nextStatus = isCurrentlyOpen ? 'closed' : 'open';

    try {
      await adminApi.updateOutlet(item.id, { status: nextStatus });
      setOutlets(prev =>
        prev.map(o => (o.id === item.id ? { ...o, status: nextStatus } : o))
      );
      Alert.alert(
        'Status Changed',
        `${item.name} is now ${nextStatus === 'open' ? 'OPEN for orders' : 'CLOSED'}`
      );
    } catch {
      Alert.alert('Error', 'Failed to update outlet status');
    }
  };

  const renderOutlet = ({ item }: { item: OutletResponseDto }) => {
    const isOpen = item.status === 'open' || item.status === 'active';

    return (
      <View style={[styles.card, !isOpen && styles.cardClosed]}>
        <View style={styles.cardHeader}>
          <View style={styles.iconWrap}>
            <Ionicons name="storefront" size={20} color={Colors.primary} />
          </View>
          <View style={styles.titleWrap}>
            <Text style={styles.outletName}>{item.name}</Text>
            <Text style={styles.outletPhone}>{item.phone}</Text>
          </View>

          <View
            style={[
              styles.statusPill,
              { backgroundColor: isOpen ? '#E8F5E9' : '#FFEBEE' },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isOpen ? Colors.badgeOpen : Colors.badgeClosed },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: isOpen ? Colors.badgeOpen : Colors.badgeClosed },
              ]}
            >
              {isOpen ? 'OPEN' : 'CLOSED'}
            </Text>
          </View>
        </View>

        <Text style={styles.addressText}>
          {item.address}, {item.city} - {item.pincode}
        </Text>

        <View style={styles.specsRow}>
          <View style={styles.specItem}>
            <Ionicons name="time-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.specText}>
              {item.opensAt || '10:00'} - {item.closesAt || '23:30'}
            </Text>
          </View>

          <View style={styles.specItem}>
            <Ionicons name="bicycle-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.specText}>
              Radius: {item.deliveryRadiusKm || 10} km
            </Text>
          </View>

          <View style={styles.specItem}>
            <Ionicons
              name={item.isDeliveryEnabled ? 'checkmark-circle' : 'close-circle'}
              size={13}
              color={item.isDeliveryEnabled ? Colors.badgeOpen : Colors.badgeClosed}
            />
            <Text style={styles.specText}>Delivery {item.isDeliveryEnabled ? 'ON' : 'OFF'}</Text>
          </View>
        </View>

        <View style={styles.upiRow}>
          <Ionicons name="qr-code-outline" size={14} color={Colors.primary} />
          <Text style={styles.upiText} numberOfLines={1}>
            UPI ID: <Text style={styles.upiValue}>{item.upiId || 'dhillondhaba@upi'}</Text>
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => {
              setSelectedOutlet(item);
              setIsEditOpen(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="settings-outline" size={14} color={Colors.primary} />
            <Text style={styles.editBtnText}>Timings & Settings</Text>
          </TouchableOpacity>

          <View style={styles.switchWrap}>
            <Text style={styles.quickLabel}>Accept Orders:</Text>
            <Switch
              value={isOpen}
              onValueChange={() => handleToggleStatus(item)}
              trackColor={{ false: '#FFCDD2', true: '#C8E6C9' }}
              thumbColor={isOpen ? Colors.badgeOpen : Colors.badgeClosed}
            />
          </View>
        </View>
      </View>
    );
  };

  return (
    <ErrorBoundary fallbackMessage="Unable to display Dhaba Outlets & Branches.">
      <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Dhaba Outlets & Branches</Text>
            <Text style={styles.headerSubtitle}>
              {outlets.length} branch locations registered
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setIsAddOpen(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>+ Add Branch</Text>
        </TouchableOpacity>
      </View>

      {isLoading && !refreshing ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching outlets...</Text>
        </View>
      ) : (
        <FlatList
          data={outlets}
          keyExtractor={item => item.id.toString()}
          renderItem={renderOutlet}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}

      {/* Edit Outlet Modal */}
      <EditOutletModal
        visible={isEditOpen}
        outlet={selectedOutlet}
        onClose={() => setIsEditOpen(false)}
        onOutletUpdated={loadOutlets}
      />

      {/* Add Outlet Modal */}
      <AddOutletModal
        visible={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onOutletCreated={loadOutlets}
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
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  cardClosed: {
    backgroundColor: '#FAFAFA',
    borderColor: '#E0E0E0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF8E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  titleWrap: {
    flex: 1,
  },
  outletName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  outletPhone: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  addressText: {
    fontSize: 12,
    color: Colors.text,
    lineHeight: 16,
    marginBottom: 8,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  specText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  upiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    marginTop: 4,
    marginBottom: 4,
  },
  upiText: {
    fontSize: 11.5,
    color: Colors.textMuted,
    flex: 1,
  },
  upiValue: {
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xs,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    borderWidth: 1,
    borderColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  editBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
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
});
