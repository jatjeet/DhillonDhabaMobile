import React, { useState } from 'react';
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

interface AddCategoryModalProps {
  visible: boolean;
  outletId: number;
  onClose: () => void;
  onCategoryCreated: () => void;
}

export const AddCategoryModal: React.FC<AddCategoryModalProps> = ({
  visible,
  outletId,
  onClose,
  onCategoryCreated,
}) => {
  const [name, setName] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<string>('1');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required Field', 'Please enter a Category Name');
      return;
    }

    try {
      setIsSubmitting(true);
      await adminApi.createCategory(outletId, name.trim(), parseInt(sortOrder) || 1);
      Alert.alert('Category Added', `Category "${name}" created successfully.`);
      setName('');
      onCategoryCreated();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to create category');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Add Menu Category</Text>
              <Text style={styles.subtitle}>Organize dishes into sections</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <Text style={styles.label}>Category Name (e.g. 🍛 Handi Specials) *</Text>
            <TextInput
              style={styles.input}
              placeholder="E.g., 🍞 Tandoori Naan & Rotis"
              placeholderTextColor={Colors.textLight}
              value={name}
              onChangeText={setName}
              autoFocus
            />

            <Text style={styles.label}>Display Sort Order</Text>
            <TextInput
              style={styles.input}
              placeholder="1"
              placeholderTextColor={Colors.textLight}
              keyboardType="numeric"
              value={sortOrder}
              onChangeText={setSortOrder}
            />

            {/* Quick Emoji / Preset Suggestions */}
            <Text style={styles.presetLabel}>Quick Presets:</Text>
            <View style={styles.presetsRow}>
              {['🔥 Starters', '🍛 Curries', '🍞 Breads', '🍚 Biryanis', '🥤 Beverages', '🍧 Desserts'].map(preset => (
                <TouchableOpacity
                  key={preset}
                  style={styles.presetChip}
                  onPress={() => setName(preset)}
                >
                  <Text style={styles.presetText}>{preset}</Text>
                </TouchableOpacity>
              ))}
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
                  <Ionicons name="add-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>Save Category</Text>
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
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  closeBtn: {
    padding: 4,
  },
  body: {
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
  presetLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 10,
    marginBottom: 6,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.lg,
  },
  presetChip: {
    backgroundColor: '#FFF8E1',
    borderColor: Colors.accent,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    gap: 6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
