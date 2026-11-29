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
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { resolveImageUrl } from '../../api/client';
import { CategoryResponseDto, CreateMenuItemDto } from '../../types';

interface AddMenuItemModalProps {
  visible: boolean;
  outletId: number;
  onClose: () => void;
  onItemCreated: () => void;
}

const DHABA_PRESET_PHOTOS = [
  { label: 'Dal Makhani', url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80' },
  { label: 'Butter Chicken', url: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&auto=format&fit=crop&q=80' },
  { label: 'Paneer Tikka', url: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600&auto=format&fit=crop&q=80' },
  { label: 'Tandoori Roti', url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80' },
  { label: 'Biryani Bowl', url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80' },
  { label: 'Tandoori Kebab', url: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=600&auto=format&fit=crop&q=80' },
  { label: 'Punjabi Lassi', url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop&q=80' },
  { label: 'Gulab Jamun', url: 'https://images.unsplash.com/photo-1605197148154-8c01b1fc8bb8?w=600&auto=format&fit=crop&q=80' },
];

export const AddMenuItemModal: React.FC<AddMenuItemModalProps> = ({
  visible,
  outletId,
  onClose,
  onItemCreated,
}) => {
  const [categories, setCategories] = useState<CategoryResponseDto[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [basePrice, setBasePrice] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [isVeg, setIsVeg] = useState<boolean>(true);
  const [spiceLevel, setSpiceLevel] = useState<'mild' | 'medium' | 'hot' | 'not_applicable'>('medium');
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [tagInput, setTagInput] = useState<string>('Bestseller');

  // Portion variants
  const [hasVariants, setHasVariants] = useState<boolean>(false);
  const [halfPrice, setHalfPrice] = useState<string>('');
  const [fullPrice, setFullPrice] = useState<string>('');

  // Image upload state
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [showUrlInput, setShowUrlInput] = useState<boolean>(false);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      loadCategories();
    }
  }, [visible]);

  const loadCategories = async () => {
    try {
      const cats = await adminApi.getCategories(outletId);
      setCategories(cats);
      if (cats.length > 0) {
        setSelectedCategoryId(cats[0].id);
      }
    } catch (err) {
      console.warn('Failed to load categories', err);
    }
  };

  const handleUploadAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    try {
      setIsUploadingPhoto(true);
      let uploadRes;
      if (asset.base64) {
        uploadRes = await adminApi.uploadDishImageBase64(
          `data:image/jpeg;base64,${asset.base64}`,
          asset.fileName || 'dish_photo.jpg'
        );
      } else {
        uploadRes = await adminApi.uploadDishImage(asset.uri, asset.fileName || 'dish_photo.jpg');
      }
      setImageUrl(uploadRes.imageUrl);
    } catch (err: any) {
      console.warn('Backend image upload failed, keeping asset URI', err);
      if (asset.uri) {
        setImageUrl(asset.uri);
      } else {
        Alert.alert('Upload Error', err.response?.data?.message || 'Could not upload photo to server.');
      }
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const pickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Dhillon Dhaba needs media library permission to attach dish photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await handleUploadAsset(result.assets[0]);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to select photo');
    }
  };

  const takePhotoWithCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Dhillon Dhaba needs camera permission to capture dish photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        await handleUploadAsset(result.assets[0]);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to capture photo');
    }
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Required Field', 'Please enter Dish Name');
      return;
    }
    const priceNum = parseFloat(basePrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Required Field', 'Please enter a valid Base Rate (₹)');
      return;
    }
    if (!selectedCategoryId) {
      Alert.alert('Required Field', 'Please select a Menu Category');
      return;
    }

    const variants = [];
    if (hasVariants) {
      const halfP = parseFloat(halfPrice) || priceNum * 0.65;
      const fullP = parseFloat(fullPrice) || priceNum;
      variants.push(
        { name: 'Half Portion', price: Math.round(halfP), isDefault: false },
        { name: 'Full Portion', price: Math.round(fullP), isDefault: true }
      );
    }

    const tags = tagInput
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const dto: CreateMenuItemDto = {
      outletId,
      categoryId: selectedCategoryId,
      name: name.trim(),
      description: description.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      isVeg,
      spiceLevel,
      isAvailable,
      basePrice: priceNum,
      tags,
      variants,
      addonGroups: [],
    };

    try {
      setIsSubmitting(true);
      await adminApi.createMenuItem(dto);
      Alert.alert('Dish Created', `"${name}" added successfully to the Dhaba menu!`);
      // Reset form
      setName('');
      setDescription('');
      setBasePrice('');
      setImageUrl('');
      setShowUrlInput(false);
      setHasVariants(false);
      onItemCreated();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to create menu item');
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
              <Text style={styles.headerTitle}>Add New Menu Dish</Text>
              <Text style={styles.headerSubtitle}>Create a recipe entry on Dhillon Dhaba</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Category Selection */}
            <Text style={styles.label}>Category *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catRow}>
              {categories.map(c => {
                const isSelected = selectedCategoryId === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.catPill, isSelected && styles.catPillActive]}
                    onPress={() => setSelectedCategoryId(c.id)}
                  >
                    <Text style={[styles.catPillText, isSelected && styles.catPillTextActive]}>
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Dish Name */}
            <Text style={styles.label}>Dish Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="E.g., Amritsari Fish Tikka or Makki Di Roti"
              placeholderTextColor={Colors.textLight}
              value={name}
              onChangeText={setName}
            />

            {/* Base Price */}
            <Text style={styles.label}>Base Rate (₹) *</Text>
            <TextInput
              style={styles.input}
              placeholder="E.g., 280"
              placeholderTextColor={Colors.textLight}
              keyboardType="numeric"
              value={basePrice}
              onChangeText={setBasePrice}
            />

            {/* Veg / Non-Veg and Spice Level Row */}
            <View style={styles.row}>
              <View style={styles.halfCol}>
                <Text style={styles.label}>Dietary Type</Text>
                <View style={styles.vegToggleRow}>
                  <TouchableOpacity
                    style={[styles.dietTab, isVeg && styles.dietTabVegActive]}
                    onPress={() => setIsVeg(true)}
                  >
                    <Text style={[styles.dietTabText, isVeg && { color: Colors.veg, fontWeight: '700' }]}>
                      🟢 Veg
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.dietTab, !isVeg && styles.dietTabNonVegActive]}
                    onPress={() => setIsVeg(false)}
                  >
                    <Text style={[styles.dietTabText, !isVeg && { color: Colors.nonVeg, fontWeight: '700' }]}>
                      🔴 Non-Veg
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.halfCol}>
                <Text style={styles.label}>Spice Level</Text>
                <View style={styles.spiceRow}>
                  {(['mild', 'medium', 'hot', 'not_applicable'] as const).map(lvl => (
                    <TouchableOpacity
                      key={lvl}
                      style={[styles.spiceTab, spiceLevel === lvl && styles.spiceTabActive]}
                      onPress={() => setSpiceLevel(lvl)}
                    >
                      <Text style={[styles.spiceText, spiceLevel === lvl && styles.spiceTextActive]}>
                        {lvl === 'mild' ? 'Mild' : lvl === 'medium' ? 'Med' : lvl === 'hot' ? 'Hot' : 'N/A'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Portion Variants Switch */}
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchTitle}>Enable Half / Full Portions</Text>
                <Text style={styles.switchSubtitle}>Allows customers to choose serving sizes</Text>
              </View>
              <Switch
                value={hasVariants}
                onValueChange={setHasVariants}
                trackColor={{ false: '#EEEEEE', true: Colors.primaryLight }}
                thumbColor={hasVariants ? Colors.primary : '#FFFFFF'}
              />
            </View>

            {hasVariants && (
              <View style={styles.variantsBox}>
                <View style={styles.row}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.label}>Half Portion Rate (₹)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="E.g., 180"
                      keyboardType="numeric"
                      value={halfPrice}
                      onChangeText={setHalfPrice}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Full Portion Rate (₹)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="E.g., 280"
                      keyboardType="numeric"
                      value={fullPrice}
                      onChangeText={setFullPrice}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* Description */}
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              placeholder="Short description of taste, ingredients, or cooking method..."
              placeholderTextColor={Colors.textLight}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
            />

            {/* Dish Photo Attachment Section */}
            <View style={styles.photoSection}>
              <View style={styles.photoSectionHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Dish Photo</Text>
                  <Text style={styles.photoSectionSub}>
                    Attach high quality photo for menu display & customers
                  </Text>
                </View>
                {imageUrl ? (
                  <View style={styles.attachedPill}>
                    <Ionicons name="checkmark-circle" size={14} color="#2E7D32" />
                    <Text style={styles.attachedPillText}>Photo Attached</Text>
                  </View>
                ) : null}
              </View>

              {imageUrl ? (
                // Image Preview Card with controls
                <View style={styles.previewContainer}>
                  <Image
                    source={{ uri: resolveImageUrl(imageUrl) }}
                    style={styles.previewImage}
                    resizeMode="cover"
                  />
                  {isUploadingPhoto && (
                    <View style={styles.previewUploadingOverlay}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.previewUploadingText}>Uploading to Dhaba server...</Text>
                    </View>
                  )}
                  <View style={styles.previewActions}>
                    <TouchableOpacity
                      style={styles.previewBtn}
                      onPress={pickFromGallery}
                      disabled={isUploadingPhoto}
                    >
                      <Ionicons name="images-outline" size={16} color={Colors.text} />
                      <Text style={styles.previewBtnText}>Change</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.previewBtn}
                      onPress={takePhotoWithCamera}
                      disabled={isUploadingPhoto}
                    >
                      <Ionicons name="camera-outline" size={16} color={Colors.text} />
                      <Text style={styles.previewBtnText}>Camera</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.previewBtn, styles.previewBtnDanger]}
                      onPress={() => setImageUrl('')}
                      disabled={isUploadingPhoto}
                    >
                      <Ionicons name="trash-outline" size={16} color="#D32F2F" />
                      <Text style={[styles.previewBtnText, { color: '#D32F2F' }]}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                // No image attached yet: Choice to upload from gallery or camera
                <View style={styles.uploadOptionsBox}>
                  {isUploadingPhoto ? (
                    <View style={styles.uploadingBox}>
                      <ActivityIndicator size="small" color={Colors.primary} />
                      <Text style={styles.uploadingText}>Uploading photo to Dhaba server...</Text>
                    </View>
                  ) : (
                    <View style={styles.uploadBtnRow}>
                      <TouchableOpacity
                        style={styles.uploadActionBtn}
                        onPress={pickFromGallery}
                        activeOpacity={0.8}
                      >
                        <View style={styles.uploadIconCircle}>
                          <Ionicons name="images" size={20} color={Colors.primary} />
                        </View>
                        <Text style={styles.uploadBtnTitle}>Upload Photo</Text>
                        <Text style={styles.uploadBtnDesc}>From Gallery / Files</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.uploadActionBtn}
                        onPress={takePhotoWithCamera}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.uploadIconCircle, { backgroundColor: '#E8F5E9' }]}>
                          <Ionicons name="camera" size={20} color="#2E7D32" />
                        </View>
                        <Text style={styles.uploadBtnTitle}>Take Photo</Text>
                        <Text style={styles.uploadBtnDesc}>Use Camera</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Preset Dhaba Photos Grid */}
                  <View style={styles.presetSection}>
                    <Text style={styles.presetHeading}>Quick Preset Authentic Photos:</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetScroll}>
                      {DHABA_PRESET_PHOTOS.map(preset => (
                        <TouchableOpacity
                          key={preset.label}
                          style={styles.presetItem}
                          onPress={() => setImageUrl(preset.url)}
                          activeOpacity={0.8}
                        >
                          <Image source={{ uri: preset.url }} style={styles.presetThumb} />
                          <Text style={styles.presetLabel} numberOfLines={1}>
                            {preset.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {/* Direct URL toggle */}
                  <TouchableOpacity
                    style={styles.directUrlToggle}
                    onPress={() => setShowUrlInput(!showUrlInput)}
                  >
                    <Ionicons
                      name={showUrlInput ? 'chevron-up-outline' : 'link-outline'}
                      size={14}
                      color={Colors.primary}
                    />
                    <Text style={styles.directUrlToggleText}>
                      {showUrlInput ? 'Hide manual image URL' : 'Or paste direct Image URL'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Manual URL Input */}
              {showUrlInput && (
                <View style={styles.manualUrlBox}>
                  <Text style={styles.manualUrlLabel}>Direct Image URL</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="https://images.unsplash.com/..."
                    placeholderTextColor={Colors.textLight}
                    value={imageUrl}
                    onChangeText={setImageUrl}
                    autoCapitalize="none"
                  />
                </View>
              )}
            </View>

            {/* Tags */}
            <Text style={styles.label}>Tags (comma-separated)</Text>
            <TextInput
              style={styles.input}
              placeholder="Bestseller, Tandoor Special, Highway Legend"
              placeholderTextColor={Colors.textLight}
              value={tagInput}
              onChangeText={setTagInput}
            />

            {/* In Stock toggle */}
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchTitle}>Active & In Stock</Text>
                <Text style={styles.switchSubtitle}>Visible on customer menu immediately</Text>
              </View>
              <Switch
                value={isAvailable}
                onValueChange={setIsAvailable}
                trackColor={{ false: '#EEEEEE', true: Colors.badgeOpen }}
                thumbColor={isAvailable ? Colors.badgeOpen : '#FFFFFF'}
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
                  <Ionicons name="add-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>Add Item to Menu</Text>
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
    maxHeight: '92%',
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
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    padding: Spacing.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
    marginTop: 10,
  },
  catRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#FAFAFA',
    marginRight: 8,
  },
  catPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  catPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  catPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#E8E8E8',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.text,
  },
  multilineInput: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfCol: {
    flex: 1,
  },
  vegToggleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  dietTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    backgroundColor: '#FAFAFA',
  },
  dietTabVegActive: {
    backgroundColor: '#E8F5E9',
    borderColor: Colors.veg,
  },
  dietTabNonVegActive: {
    backgroundColor: '#FFEBEE',
    borderColor: Colors.nonVeg,
  },
  dietTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  spiceRow: {
    flexDirection: 'row',
    gap: 4,
  },
  spiceTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    backgroundColor: '#FAFAFA',
  },
  spiceTabActive: {
    backgroundColor: '#FFF8E1',
    borderColor: Colors.accent,
  },
  spiceText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  spiceTextActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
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
  variantsBox: {
    backgroundColor: '#FFF8E1',
    padding: 10,
    borderRadius: BorderRadius.sm,
    marginBottom: 8,
  },
  photoSection: {
    marginTop: 10,
    backgroundColor: '#FCFCFD',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#EFEFEF',
    padding: 12,
  },
  photoSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  photoSectionSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: -2,
  },
  attachedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  attachedPillText: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: '700',
  },
  uploadOptionsBox: {
    gap: 10,
  },
  uploadBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  uploadActionBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.md,
    padding: 12,
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
  },
  uploadIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  uploadBtnTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  uploadBtnDesc: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  uploadingBox: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadingText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
  },
  presetSection: {
    marginTop: 6,
  },
  presetHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  presetScroll: {
    flexDirection: 'row',
  },
  presetItem: {
    alignItems: 'center',
    marginRight: 10,
    width: 64,
  },
  presetThumb: {
    width: 58,
    height: 58,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#E0E0E0',
  },
  presetLabel: {
    fontSize: 10,
    color: Colors.text,
    marginTop: 4,
    textAlign: 'center',
  },
  directUrlToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    marginTop: 4,
  },
  directUrlToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
  },
  manualUrlBox: {
    marginTop: 8,
  },
  manualUrlLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    marginBottom: 4,
  },
  previewContainer: {
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    backgroundColor: '#F1F3F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  previewImage: {
    width: '100%',
    height: 150,
  },
  previewUploadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  previewUploadingText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  previewActions: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  previewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 4,
  },
  previewBtnDanger: {
    borderLeftWidth: 1,
    borderLeftColor: '#EEEEEE',
  },
  previewBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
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
    fontSize: 15,
  },
});
