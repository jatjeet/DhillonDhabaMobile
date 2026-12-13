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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { useDhaba } from '../../context/DhabaContext';
import { OutletResponseDto, UpdateOutletDto } from '../../types';
import { showAlert } from '../../utils/alert';

function to24HourTime(value?: string | null, fallback: string = '10:00'): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const mins = match12[2];
    const period = match12[3].toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return `${hours.toString().padStart(2, '0')}:${mins}`;
  }
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})/);
  if (match24) {
    return `${match24[1].padStart(2, '0')}:${match24[2]}`;
  }
  return trimmed;
}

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
  const { refreshDhabaData } = useDhaba();
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [pincode, setPincode] = useState<string>('');
  const [opensAt, setOpensAt] = useState<string>('10:00');
  const [closesAt, setClosesAt] = useState<string>('23:30');
  const [radiusKm, setRadiusKm] = useState<string>('12');
  const [prepMins, setPrepMins] = useState<string>('30');
  const [upiId, setUpiId] = useState<string>('dhillondhaba@upi');
  const [isDelivery, setIsDelivery] = useState<boolean>(true);
  const [isPickup, setIsPickup] = useState<boolean>(true);
  const [status, setStatus] = useState<string>('open');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (outlet) {
      setName(outlet.name || '');
      setPhone(outlet.phone || '');
      setAddress(outlet.address || '');
      setCity(outlet.city || '');
      setPincode(outlet.pincode || '');
      setOpensAt(to24HourTime(outlet.opensAt, '10:00'));
      setClosesAt(to24HourTime(outlet.closesAt, '23:30'));
      setRadiusKm(outlet.deliveryRadiusKm?.toString() || '12');
      setPrepMins(outlet.avgPrepTimeMinutes?.toString() || '30');
      setUpiId(outlet.upiId || 'dhillondhaba@upi');
      setIsDelivery(outlet.isDeliveryEnabled ?? true);
      setIsPickup(outlet.isPickupEnabled ?? true);
      setStatus(outlet.status || 'open');
    }
  }, [outlet]);

  if (!outlet) return null;

  const handleSave = async () => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim().replace(/\s+/g, '');
    const trimmedAddress = address.trim();
    const trimmedCity = city.trim();
    const trimmedPincode = pincode.trim();
    const trimmedUpi = upiId.trim();

    if (!trimmedName) {
      showAlert('Outlet Name Required', 'Please enter the outlet name.');
      return;
    }
    if (!trimmedPhone || trimmedPhone.length < 10 || trimmedPhone.length > 15) {
      showAlert('Invalid Mobile Number', 'Please enter a valid mobile number (10 to 15 characters, e.g. +919319036136).');
      return;
    }
    if (!trimmedAddress || !trimmedCity || !trimmedPincode) {
      showAlert('Address Required', 'Please enter outlet address, city, and pincode.');
      return;
    }
    if (!trimmedUpi || !/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z0-9.\-]{2,}$/.test(trimmedUpi)) {
      showAlert(
        'Invalid UPI ID',
        'Please enter a valid Dhaba UPI ID (e.g., dhillondhaba@okaxis or 9876543210@ybl).'
      );
      return;
    }

    try {
      setIsSubmitting(true);
      const dto: UpdateOutletDto = {
        name: trimmedName,
        phone: trimmedPhone,
        address: trimmedAddress,
        city: trimmedCity,
        pincode: trimmedPincode,
        opensAt: to24HourTime(opensAt, '10:00'),
        closesAt: to24HourTime(closesAt, '23:30'),
        deliveryRadiusKm: parseFloat(radiusKm) || 10,
        avgPrepTimeMinutes: parseInt(prepMins, 10) || 30,
        isDeliveryEnabled: isDelivery,
        isPickupEnabled: isPickup,
        status: status as any,
        upiId: trimmedUpi,
      };

      await adminApi.updateOutlet(outlet.id, dto);
      await refreshDhabaData();
      showAlert('Outlet Updated', 'Dhaba outlet details, timings & UPI ID successfully updated.');
      onOutletUpdated();
      onClose();
    } catch (err: any) {
      showAlert('Error', err.response?.data?.message || err.message || 'Failed to update outlet');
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
            {/* Outlet Name & Mobile */}
            <Text style={styles.label}>Outlet Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Dhillon Punjabi Dhaba"
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Mobile / Contact Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="+919319036136"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={styles.label}>Outlet Address *</Text>
            <TextInput
              style={styles.input}
              placeholder="Highway / Street Address"
              value={address}
              onChangeText={setAddress}
              multiline
            />

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>City *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="City"
                  value={city}
                  onChangeText={setCity}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Pincode *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Pincode"
                  keyboardType="numeric"
                  value={pincode}
                  onChangeText={setPincode}
                />
              </View>
            </View>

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

            {/* Dhaba UPI ID for QR Code Payments */}
            <Text style={styles.label}>Dhaba UPI ID (for Customer QR Payments) *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. dhillondhaba@okaxis or 9876543210@ybl"
              value={upiId}
              onChangeText={setUpiId}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
            <Text style={styles.upiHintText}>
              Customers selecting "QR Code Payment (UPI)" at checkout will pay directly to this UPI ID.
            </Text>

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
  upiHintText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 4,
    lineHeight: 15,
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
