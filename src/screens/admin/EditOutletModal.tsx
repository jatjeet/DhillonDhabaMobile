import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { OutletResponseDto, UpdateOutletDto } from '../../types';

interface EditOutletModalProps {
  visible: boolean;
  outlet: OutletResponseDto | null;
  onClose: () => void;
  onOutletUpdated: () => void;
}

export const EditOutletModal: React.FC<EditOutletModalProps> = ({
  visible,
  outlet,
  onClose,
  onOutletUpdated,
}) => {
  const [opensAt, setOpensAt] = useState<string>('10:00');
  const [closesAt, setClosesAt] = useState<string>('23:30');
  const [radiusKm, setRadiusKm] = useState<string>('12');
  const [prepMins, setPrepMins] = useState<string>('30');
  const [isDelivery, setIsDelivery] = useState<boolean>(true);
  const [isPickup, setIsPickup] = useState<boolean>(true);
  const [status, setStatus] = useState<string>('open');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (outlet) {
      setOpensAt(outlet.opensAt || '10:00');
      setClosesAt(outlet.closesAt || '23:30');
      setRadiusKm(outlet.deliveryRadiusKm?.toString() || '12');
      setIsDelivery(outlet.isDeliveryEnabled ?? true);
      setIsPickup(outlet.isPickupEnabled ?? true);
      setStatus(outlet.status || 'open');
    }
  }, [outlet]);

  if (!outlet) return null;

  const handleSave = async () => {
    try {
      setIsSubmitting(true);
      const dto: UpdateOutletDto = {
        opensAt: opensAt.trim(),
        closesAt: closesAt.trim(),
        deliveryRadiusKm: parseFloat(radiusKm) || 10,
        avgPrepTimeMinutes: parseInt(prepMins) || 30,
        isDeliveryEnabled: isDelivery,
        isPickupEnabled: isPickup,
        status: status as any,
      };

      await adminApi.updateOutlet(outlet.id, dto);
      Alert.alert('Outlet Updated', 'Dhaba outlet settings successfully updated.');
      onOutletUpdated();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to update outlet');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Outlet Timings & Controls</Text>
              <Text style={styles.headerSubtitle}>{outlet.name}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Status Picker */}
            <Text style={styles.label}>Operating Status *</Text>
            <View style={styles.statusRow}>
              {[
                { key: 'open', label: '🟢 Open Now' },
                { key: 'closed', label: '🔴 Closed' },
                { key: 'temporarily_paused', label: '⏳ Paused' },
              ].map(s => {
                const isSelected = status === s.key;
                return (
                  <TouchableOpacity
                    key={s.key}
                    style={[styles.statusTab, isSelected && styles.statusTabActive]}
                    onPress={() => setStatus(s.key)}
                  >
                    <Text style={[styles.statusTabText, isSelected && styles.statusTabTextActive]}>
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Timings */}
            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>Opening Time (HH:mm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="10:00"
                  value={opensAt}
                  onChangeText={setOpensAt}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Closing Time (HH:mm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="23:30"
                  value={closesAt}
                  onChangeText={setClosesAt}
                />
              </View>
            </View>

            {/* Delivery Radius & Prep Time */}
            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>Delivery Radius (km)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="12"
                  keyboardType="numeric"
                  value={radiusKm}
                  onChangeText={setRadiusKm}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Avg Prep Time (Mins)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="30"
                  keyboardType="numeric"
                  value={prepMins}
                  onChangeText={setPrepMins}
                />
              </View>
            </View>

            {/* Switches */}
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchTitle}>Doorstep Delivery</Text>
                <Text style={styles.switchSubtitle}>Allow customer delivery orders</Text>
              </View>
              <Switch
                value={isDelivery}
                onValueChange={setIsDelivery}
                trackColor={{ false: '#EEEEEE', true: Colors.badgeOpen }}
                thumbColor={isDelivery ? Colors.badgeOpen : '#FFFFFF'}
              />
            </View>

            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchTitle}>Dhaba Takeaway / Pickup</Text>
                <Text style={styles.switchSubtitle}>Allow self-pickup takeaway orders</Text>
              </View>
              <Switch
                value={isPickup}
                onValueChange={setIsPickup}
                trackColor={{ false: '#EEEEEE', true: Colors.badgeOpen }}
                thumbColor={isPickup ? Colors.badgeOpen : '#FFFFFF'}
              />
            </View>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>Save Outlet Changes</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: '85%',
    paddingBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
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
  closeBtn: {
    padding: 4,
  },
  content: {
    padding: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 4,
    marginTop: 8,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  statusTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  statusTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  statusTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  statusTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.sm,
    padding: 10,
    fontSize: 13,
    color: Colors.text,
    backgroundColor: '#FAFAFA',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    padding: 12,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.md,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  switchSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.lg,
    gap: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
});
