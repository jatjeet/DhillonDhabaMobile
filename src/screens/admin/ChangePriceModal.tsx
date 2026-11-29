import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { AdminMenuItemResponseDto } from '../../types';

interface ChangePriceModalProps {
  visible: boolean;
  item: AdminMenuItemResponseDto | null;
  onClose: () => void;
  onPriceUpdated: (updatedItem: AdminMenuItemResponseDto) => void;
}

export const ChangePriceModal: React.FC<ChangePriceModalProps> = ({
  visible,
  item,
  onClose,
  onPriceUpdated,
}) => {
  const [newPrice, setNewPrice] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (item) {
      setNewPrice(item.basePrice.toString());
    }
  }, [item]);

  if (!item) return null;

  const handleAdjust = (delta: number) => {
    const current = parseFloat(newPrice) || 0;
    const next = Math.max(0, current + delta);
    setNewPrice(next.toString());
  };

  const handleSave = async () => {
    const priceNum = parseFloat(newPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid rate greater than ₹0');
      return;
    }

    try {
      setIsSaving(true);
      const updated = await adminApi.updateItemPrice(item.id, priceNum);
      Alert.alert('Rate Updated', `Rate for ${item.name} set to ₹${priceNum}`);
      onPriceUpdated(updated);
      onClose();
    } catch (err: any) {
      Alert.alert('Update Failed', err.response?.data?.message || 'Failed to update rate');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>Change Item Rate</Text>
              <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <Text style={styles.currentRateLabel}>
              Current Rate: <Text style={styles.boldPrice}>₹{item.basePrice}</Text>
            </Text>

            <View style={styles.inputRow}>
              <Text style={styles.rupeeSymbol}>₹</Text>
              <TextInput
                style={styles.priceInput}
                keyboardType="numeric"
                value={newPrice}
                onChangeText={setNewPrice}
                autoFocus
                selectTextOnFocus
              />
            </View>

            {/* Quick Adjustment Pills */}
            <View style={styles.quickPillsRow}>
              <TouchableOpacity style={styles.pill} onPress={() => handleAdjust(-10)}>
                <Text style={styles.pillText}>-₹10</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.pill} onPress={() => handleAdjust(10)}>
                <Text style={styles.pillText}>+₹10</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.pill} onPress={() => handleAdjust(20)}>
                <Text style={styles.pillText}>+₹20</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.pill} onPress={() => handleAdjust(50)}>
                <Text style={styles.pillText}>+₹50</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>Save New Rate</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  itemName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    padding: Spacing.lg,
    alignItems: 'center',
  },
  currentRateLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  boldPrice: {
    fontWeight: '800',
    color: Colors.text,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FFF8E1',
    marginBottom: Spacing.md,
    width: '70%',
    justifyContent: 'center',
  },
  rupeeSymbol: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.primaryDark,
    marginRight: 6,
  },
  priceInput: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.primaryDark,
    textAlign: 'center',
    minWidth: 80,
  },
  quickPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: Spacing.lg,
  },
  pill: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    width: '100%',
    gap: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
