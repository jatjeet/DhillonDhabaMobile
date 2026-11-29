import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { CreateOutletDto } from '../../types';

interface AddOutletModalProps {
  visible: boolean;
  onClose: () => void;
  onOutletCreated: () => void;
}

export const AddOutletModal: React.FC<AddOutletModalProps> = ({
  visible,
  onClose,
  onOutletCreated,
}) => {
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [city, setCity] = useState<string>('Jalandhar');
  const [pincode, setPincode] = useState<string>('144001');
  const [opensAt, setOpensAt] = useState<string>('11:00');
  const [closesAt, setClosesAt] = useState<string>('23:00');
  const [deliveryRadius, setDeliveryRadius] = useState<string>('10');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Required Field', 'Please enter Outlet / Branch Name');
      return;
    }
    if (!phone.trim()) {
      Alert.alert('Required Field', 'Please enter Contact Phone Number');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Required Field', 'Please enter Street Address');
      return;
    }

    try {
      setIsSubmitting(true);
      const dto: CreateOutletDto = {
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        opensAt: opensAt.trim(),
        closesAt: closesAt.trim(),
        isDeliveryEnabled: true,
        isPickupEnabled: true,
        deliveryRadiusKm: parseFloat(deliveryRadius) || 10,
        status: 'open',
      };

      await adminApi.createOutlet(dto);
      Alert.alert('Branch Added', `Outlet "${name}" has been registered.`);
      // Reset
      setName('');
      setPhone('');
      setAddress('');
      onOutletCreated();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to add outlet');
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
              <Text style={styles.headerTitle}>Add New Dhaba Branch</Text>
              <Text style={styles.headerSubtitle}>Expand to a new location or cloud kitchen</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Branch / Outlet Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="E.g., Dhillon Dhaba — Model Town Branch"
              placeholderTextColor={Colors.textLight}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Kitchen Phone Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="+91 98765 11223"
              placeholderTextColor={Colors.textLight}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={styles.label}>Physical Address *</Text>
            <TextInput
              style={styles.input}
              placeholder="SCO 14, Main Market, Model Town"
              placeholderTextColor={Colors.textLight}
              value={address}
              onChangeText={setAddress}
            />

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>City *</Text>
                <TextInput
                  style={styles.input}
                  value={city}
                  onChangeText={setCity}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Pincode *</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={pincode}
                  onChangeText={setPincode}
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>Opens At</Text>
                <TextInput
                  style={styles.input}
                  placeholder="11:00"
                  value={opensAt}
                  onChangeText={setOpensAt}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Closes At</Text>
                <TextInput
                  style={styles.input}
                  placeholder="23:00"
                  value={closesAt}
                  onChangeText={setClosesAt}
                />
              </View>
            </View>

            <Text style={styles.label}>Delivery Radius (km)</Text>
            <TextInput
              style={styles.input}
              placeholder="10"
              keyboardType="numeric"
              value={deliveryRadius}
              onChangeText={setDeliveryRadius}
            />

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleCreate}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="storefront" size={18} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>Register Dhaba Outlet</Text>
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
    maxHeight: '90%',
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
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.sm,
    padding: 10,
    fontSize: 13,
    color: Colors.text,
    backgroundColor: '#FAFAFA',
  },
  row: {
    flexDirection: 'row',
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    marginTop: Spacing.lg,
    gap: 8,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
});
