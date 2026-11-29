import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Switch,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../theme';
import { MenuItemSummaryDto, AdminMenuItemResponseDto, UpdateMenuItemDto } from '../types';
import { menuApi } from '../api/menuApi';
import { showAlert } from '../utils/alert';
import { resolveImageUrl } from '../api/client';

interface EditMenuItemModalProps {
  visible: boolean;
  item: MenuItemSummaryDto | AdminMenuItemResponseDto | null;
  onClose: () => void;
  onSaved: (updatedItem: any) => void;
}

// Curated high-res photos for authentic Punjabi dhaba dishes
const QUICK_PRESET_IMAGES = [
  {
    label: 'Paneer Tikka',
    url: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600&auto=format&fit=crop&q=80',
  },
  {
    label: 'Dal Makhani',
    url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80',
  },
  {
    label: 'Butter Chicken',
    url: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=600&auto=format&fit=crop&q=80',
  },
  {
    label: 'Tandoori Naan',
    url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80',
  },
  {
    label: 'Biryani Rice',
    url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80',
  },
  {
    label: 'Patiala Lassi',
    url: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600&auto=format&fit=crop&q=80',
  },
  {
    label: 'Punjabi Thali',
    url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&auto=format&fit=crop&q=80',
  },
];

export const EditMenuItemModal: React.FC<EditMenuItemModalProps> = ({
  visible,
  item,
  onClose,
  onSaved,
}) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState<string>('');
  const [basePrice, setBasePrice] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [isVeg, setIsVeg] = useState<boolean>(true);
  const [spiceLevel, setSpiceLevel] = useState<string>('medium');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (item) {
      setName(item.name || '');
      setBasePrice(item.basePrice?.toString() || '0');
      setDescription(item.description || '');
      setIsVeg(item.isVeg ?? true);
      const rawSpice = (item.spiceLevel || 'medium').toLowerCase().replace(' ', '_');
      setSpiceLevel(
        rawSpice === 'not_applicable' || rawSpice === 'none' || rawSpice === 'na'
          ? 'not_applicable'
          : rawSpice
      );
      setImageUrl(item.imageUrl || '');
      setIsAvailable((item as any).isAvailable ?? true);
    }
  }, [item]);

  if (!item) return null;

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      showAlert('Required', 'Dish name cannot be empty.');
      return;
    }

    const parsedPrice = parseFloat(basePrice);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      showAlert('Invalid Price', 'Please enter a valid price amount.');
      return;
    }

    const updateDto: UpdateMenuItemDto = {
      name: trimmedName,
      basePrice: parsedPrice,
      description: description.trim(),
      isVeg,
      spiceLevel,
      imageUrl: imageUrl.trim() || undefined,
      isAvailable,
    };

    try {
      setIsSaving(true);
      await menuApi.updateMenuItem(item.id, updateDto);

      // Create updated DTO to pass back immediately
      const anyItem = item as any;
      const updatedItem = {
        ...item,
        name: trimmedName,
        basePrice: parsedPrice,
        description: description.trim(),
        isVeg,
        spiceLevel,
        isAvailable,
        imageUrl: imageUrl.trim() || item.imageUrl,
        ...(anyItem.variants
          ? {
              variants: anyItem.variants.map((v: any, idx: number) =>
                idx === 0 || v.isDefault ? { ...v, price: parsedPrice } : v
              ),
            }
          : {}),
      };

      onSaved(updatedItem);
      onClose();
      showAlert('Dish Updated', `"${trimmedName}" has been updated successfully!`);
    } catch (err: any) {
      console.warn('Failed to update menu item', err);
      showAlert('Error', err.response?.data?.message || 'Failed to update menu item.');
    } finally {
      setIsSaving(false);
    }
  };

  const currentPreviewUri =
    resolveImageUrl(imageUrl) ||
    imageUrl ||
    'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&auto=format&fit=crop&q=80';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.modalContainer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Edit Dish</Text>
              <Text style={styles.headerSubtitle}>ID #{item.id} • Dhillon Dhaba Menu</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Dish Photo Preview & Selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>DISH PHOTO</Text>
              <View style={styles.photoRow}>
                <Image source={{ uri: currentPreviewUri }} style={styles.previewImage} resizeMode="cover" />
                <View style={styles.photoInputWrap}>
                  <Text style={styles.photoHint}>Image URL</Text>
                  <TextInput
                    style={styles.urlInput}
                    value={imageUrl}
                    onChangeText={setImageUrl}
                    placeholder="https://... or /uploads/menu/..."
                    placeholderTextColor={Colors.textLight}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              </View>

              {/* Preset Photo Pills */}
              <Text style={styles.presetLabel}>Quick Presets:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetScroll}>
                {QUICK_PRESET_IMAGES.map((preset, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.presetPill,
                      imageUrl === preset.url && styles.presetPillActive,
                    ]}
                    onPress={() => setImageUrl(preset.url)}
                  >
                    <Text
                      style={[
                        styles.presetPillText,
                        imageUrl === preset.url && styles.presetPillTextActive,
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Dish Name */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>DISH NAME *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Amritsari Paneer Tikka"
                placeholderTextColor={Colors.textLight}
              />
            </View>

            {/* Base Price */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>PRICE (₹) *</Text>
              <View style={styles.priceRow}>
                <Text style={styles.rupeeSymbol}>₹</Text>
                <TextInput
                  style={[styles.input, styles.priceInput]}
                  value={basePrice}
                  onChangeText={setBasePrice}
                  placeholder="280"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Veg / Non-Veg Switcher */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>FOOD PREFERENCE</Text>
              <View style={styles.segmentedRow}>
                <TouchableOpacity
                  style={[styles.segmentBtn, isVeg && styles.segmentBtnVegActive]}
                  onPress={() => setIsVeg(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.segmentEmoji}>🟢</Text>
                  <Text style={[styles.segmentText, isVeg && styles.segmentTextVegActive]}>
                    Vegetarian (Veg)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.segmentBtn, !isVeg && styles.segmentBtnNonVegActive]}
                  onPress={() => setIsVeg(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.segmentEmoji}>🔴</Text>
                  <Text style={[styles.segmentText, !isVeg && styles.segmentTextNonVegActive]}>
                    Non-Veg
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Spice Level */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>SPICE LEVEL</Text>
              <View style={styles.spiceRow}>
                {[
                  { key: 'mild', label: '🌶️ Mild' },
                  { key: 'medium', label: '🌶️🌶️ Medium' },
                  { key: 'hot', label: '🌶️🌶️🌶️ Hot' },
                  { key: 'not_applicable', label: '⚪ Not applicable' },
                ].map(opt => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.spiceBtn,
                      spiceLevel === opt.key && styles.spiceBtnActive,
                    ]}
                    onPress={() => setSpiceLevel(opt.key)}
                  >
                    <Text
                      style={[
                        styles.spiceBtnText,
                        spiceLevel === opt.key && styles.spiceBtnTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Availability Switch */}
            <View style={styles.toggleRow}>
              <View style={styles.toggleTextWrap}>
                <Text style={styles.toggleTitle}>Kitchen In-Stock</Text>
                <Text style={styles.toggleSubtitle}>
                  {isAvailable ? 'Item is live and orderable' : 'Item marked as Sold Out (86)'}
                </Text>
              </View>
              <Switch
                value={isAvailable}
                onValueChange={setIsAvailable}
                trackColor={{ false: '#767577', true: Colors.badgeOpen }}
                thumbColor={isAvailable ? '#FFFFFF' : '#f4f3f4'}
              />
            </View>

            {/* Description */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>DESCRIPTION</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Mouthwatering description of fresh ingredients and tandoor cooking..."
                placeholderTextColor={Colors.textLight}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={{ height: 20 }} />
          </ScrollView>

          {/* Action Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={isSaving}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, isSaving && styles.btnDisabled]}
              onPress={handleSave}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>Save Dish</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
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
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
  },
  section: {
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: Colors.text,
    backgroundColor: '#FAFAFA',
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rupeeSymbol: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
    marginRight: 8,
  },
  priceInput: {
    flex: 1,
    fontWeight: '700',
    fontSize: 16,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  previewImage: {
    width: 70,
    height: 70,
    borderRadius: BorderRadius.md,
    backgroundColor: '#F5F5F5',
  },
  photoInputWrap: {
    flex: 1,
  },
  photoHint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  urlInput: {
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: Colors.text,
    backgroundColor: '#FAFAFA',
  },
  presetLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 8,
    marginBottom: 6,
  },
  presetScroll: {
    flexDirection: 'row',
  },
  presetPill: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    marginRight: 6,
  },
  presetPillActive: {
    backgroundColor: Colors.primaryLight,
  },
  presetPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text,
  },
  presetPillTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 10,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    gap: 6,
    backgroundColor: '#FAFAFA',
  },
  segmentBtnVegActive: {
    borderColor: '#2E7D32',
    backgroundColor: '#E8F5E9',
  },
  segmentBtnNonVegActive: {
    borderColor: '#D32F2F',
    backgroundColor: '#FFEBEE',
  },
  segmentEmoji: {
    fontSize: 14,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  segmentTextVegActive: {
    color: '#2E7D32',
  },
  segmentTextNonVegActive: {
    color: '#D32F2F',
  },
  spiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  spiceBtn: {
    width: '48%',
    flexGrow: 1,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
  },
  spiceBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF8E1',
  },
  spiceBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  spiceBtnTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    marginBottom: Spacing.md,
  },
  toggleTextWrap: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  toggleSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  cancelBtnText: {
    color: Colors.textMuted,
    fontWeight: '600',
    fontSize: 14,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    elevation: 2,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
