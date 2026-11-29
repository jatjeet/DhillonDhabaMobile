import React, { useState } from 'react';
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
import { CreateCouponDto } from '../../types';

interface AddCouponModalProps {
  visible: boolean;
  onClose: () => void;
  onCouponCreated: () => void;
}

export const AddCouponModal: React.FC<AddCouponModalProps> = ({
  visible,
  onClose,
  onCouponCreated,
}) => {
  const [code, setCode] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [discountValue, setDiscountValue] = useState<string>('50');
  const [minOrderValue, setMinOrderValue] = useState<string>('199');
  const [maxDiscount, setMaxDiscount] = useState<string>('');
  const [usageLimit, setUsageLimit] = useState<string>('1');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleCreate = async () => {
    if (!code.trim()) {
      Alert.alert('Required Field', 'Please enter a Coupon Code (e.g., DHABA50)');
      return;
    }
    const valNum = parseFloat(discountValue);
    if (isNaN(valNum) || valNum <= 0) {
      Alert.alert('Required Field', 'Please enter a valid Discount Value');
      return;
    }
    if (discountType === 'percent' && valNum > 100) {
      Alert.alert('Invalid Percentage', 'Percentage discount cannot exceed 100%');
      return;
    }

    const minOrder = parseFloat(minOrderValue) || 0;
    const maxDisc = maxDiscount.trim() ? parseFloat(maxDiscount) : null;
    const limit = parseInt(usageLimit) || 1;

    const dto: CreateCouponDto = {
      code: code.trim().toUpperCase(),
      description: description.trim() || undefined,
      discountType,
      discountValue: valNum,
      minOrderValue: minOrder,
      maxDiscount: maxDisc,
      validFrom: new Date().toISOString(),
      validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      usageLimitPerUser: limit,
      isActive,
    };

    try {
      setIsSubmitting(true);
      await adminApi.createCoupon(dto);
      Alert.alert('Coupon Created', `Coupon '${dto.code}' has been published!`);
      // Reset
      setCode('');
      setDescription('');
      setDiscountValue('50');
      setMinOrderValue('199');
      setMaxDiscount('');
      onCouponCreated();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to create coupon');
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
              <Text style={styles.headerTitle}>Create New Discount Coupon</Text>
              <Text style={styles.headerSubtitle}>Promote offers for customer checkout</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Coupon Code */}
            <Text style={styles.label}>Coupon Code *</Text>
            <TextInput
              style={[styles.input, styles.codeInput]}
              placeholder="E.g., DHABA20 or DIWALI50"
              placeholderTextColor={Colors.textLight}
              autoCapitalize="characters"
              value={code}
              onChangeText={setCode}
            />

            {/* Description */}
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={styles.input}
              placeholder="E.g., Flat ₹50 off on weekend handi orders"
              placeholderTextColor={Colors.textLight}
              value={description}
              onChangeText={setDescription}
            />

            {/* Discount Type Picker */}
            <Text style={styles.label}>Discount Type *</Text>
            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[styles.typeBtn, discountType === 'flat' && styles.typeBtnActive]}
                onPress={() => setDiscountType('flat')}
              >
                <Text style={[styles.typeBtnText, discountType === 'flat' && styles.typeBtnTextActive]}>
                  ₹ Flat Amount Discount
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeBtn, discountType === 'percent' && styles.typeBtnActive]}
                onPress={() => setDiscountType('percent')}
              >
                <Text style={[styles.typeBtnText, discountType === 'percent' && styles.typeBtnTextActive]}>
                  % Percentage Discount
                </Text>
              </TouchableOpacity>
            </View>

            {/* Discount Value */}
            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>
                  {discountType === 'flat' ? 'Discount Amount (₹) *' : 'Discount Percentage (%) *'}
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder={discountType === 'flat' ? '50' : '20'}
                  placeholderTextColor={Colors.textLight}
                  keyboardType="numeric"
                  value={discountValue}
                  onChangeText={setDiscountValue}
                />
              </View>

              {discountType === 'percent' && (
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Max Cap (₹)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="100"
                    placeholderTextColor={Colors.textLight}
                    keyboardType="numeric"
                    value={maxDiscount}
                    onChangeText={setMaxDiscount}
                  />
                </View>
              )}
            </View>

            {/* Min Order & Usage Limit */}
            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.label}>Min Order Value (₹)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="199"
                  keyboardType="numeric"
                  value={minOrderValue}
                  onChangeText={setMinOrderValue}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Usage Limit Per User</Text>
                <TextInput
                  style={styles.input}
                  placeholder="1"
                  keyboardType="numeric"
                  value={usageLimit}
                  onChangeText={setUsageLimit}
                />
              </View>
            </View>

            {/* Is Active Toggle */}
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchTitle}>Activate Immediately</Text>
                <Text style={styles.switchSubtitle}>Visible for customers at checkout</Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: '#EEEEEE', true: Colors.badgeOpen }}
                thumbColor={isActive ? Colors.badgeOpen : '#FFFFFF'}
              />
            </View>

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
                  <Ionicons name="pricetag" size={18} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>Create & Publish Coupon</Text>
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
  codeInput: {
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 1.5,
    color: Colors.primaryDark,
    backgroundColor: '#FFF8E1',
    borderColor: Colors.accent,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  typeBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  typeBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  typeBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    padding: 12,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.md,
    marginBottom: 6,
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
