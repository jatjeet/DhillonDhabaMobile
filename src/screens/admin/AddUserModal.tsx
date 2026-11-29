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
import { CreateUserDto, RoleResponseDto } from '../../types';

interface AddUserModalProps {
  visible: boolean;
  onClose: () => void;
  onUserSaved: () => void;
}

export const AddUserModal: React.FC<AddUserModalProps> = ({
  visible,
  onClose,
  onUserSaved,
}) => {
  const [phone, setPhone] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [role, setRole] = useState<string>('staff');
  const [availableRoles, setAvailableRoles] = useState<RoleResponseDto[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      adminApi.getRoles().then(roles => {
        const active = roles.filter(r => r.isActive);
        setAvailableRoles(active);
        if (active.length > 0 && !active.some(r => r.name === role)) {
          setRole(active[0].name);
        }
      }).catch(err => console.warn('Failed to load roles in AddUserModal', err));
    }
  }, [visible]);

  const getRoleIcon = (roleName: string) => {
    switch (roleName.toLowerCase()) {
      case 'admin': return 'shield-checkmark-outline';
      case 'staff': return 'restaurant-outline';
      case 'rider': return 'bicycle-outline';
      case 'manager': return 'briefcase-outline';
      default: return 'person-outline';
    }
  };

  const handleSave = async () => {
    if (!phone.trim() || phone.trim().length < 10) {
      Alert.alert('Required Field', 'Please enter a valid 10-digit mobile number');
      return;
    }

    try {
      setIsSubmitting(true);
      const dto: CreateUserDto = {
        phone: phone.trim(),
        name: name.trim() || undefined,
        email: email.trim() || undefined,
        role,
      };

      await adminApi.createUser(dto);
      Alert.alert('Role Assigned', `User ${phone} has been assigned the "${role.toUpperCase()}" role.`);
      // Reset
      setPhone('');
      setName('');
      setEmail('');
      setRole('staff');
      onUserSaved();
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to save user role');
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
              <Text style={styles.title}>Add User & Assign Role</Text>
              <Text style={styles.subtitle}>Configure permissions for staff, riders or admins</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {/* Phone Number */}
            <Text style={styles.label}>Mobile Phone Number *</Text>
            <View style={styles.phoneInputRow}>
              <Text style={styles.prefix}>+91</Text>
              <TextInput
                style={styles.phoneInput}
                placeholder="10-digit number (e.g. 9812345678)"
                placeholderTextColor={Colors.textLight}
                keyboardType="phone-pad"
                maxLength={10}
                value={phone}
                onChangeText={setPhone}
                autoFocus
              />
            </View>

            {/* Name */}
            <Text style={styles.label}>Full Name (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="E.g., Chef Harpreet Singh"
              placeholderTextColor={Colors.textLight}
              value={name}
              onChangeText={setName}
            />

            {/* Email */}
            <Text style={styles.label}>Email Address (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="staff@dhillondhaba.com"
              placeholderTextColor={Colors.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            {/* Role Selection */}
            <Text style={styles.label}>Select Role *</Text>
            <View style={styles.rolesGrid}>
              {(availableRoles.length > 0
                ? availableRoles.map(r => ({
                    key: r.name,
                    label: r.displayName,
                    desc: r.description || `${r.permissions.length} permissions configured`,
                    icon: getRoleIcon(r.name),
                  }))
                : [
                    { key: 'staff', label: 'Kitchen Staff', desc: 'Accept orders & kitchen queue', icon: 'restaurant-outline' },
                    { key: 'rider', label: 'Delivery Rider', desc: 'View orders & delivery route', icon: 'bicycle-outline' },
                    { key: 'admin', label: 'Full Admin', desc: 'Edit rates, menu, staff & coupons', icon: 'shield-checkmark-outline' },
                    { key: 'customer', label: 'Customer', desc: 'Standard customer privileges', icon: 'person-outline' },
                  ]
              ).map(r => {
                const isSelected = role === r.key;
                return (
                  <TouchableOpacity
                    key={r.key}
                    style={[styles.roleCard, isSelected && styles.roleCardSelected]}
                    onPress={() => setRole(r.key)}
                  >
                    <View style={styles.roleTop}>
                      <Ionicons
                        name={r.icon as any}
                        size={18}
                        color={isSelected ? Colors.primary : Colors.textMuted}
                      />
                      <Text style={[styles.roleName, isSelected && styles.roleNameSelected]}>
                        {r.label}
                      </Text>
                    </View>
                    <Text style={styles.roleDesc}>{r.desc}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Save Button */}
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
                  <Text style={styles.saveBtnText}>Save User & Role</Text>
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
    marginTop: 1,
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
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.sm,
    backgroundColor: '#FAFAFA',
  },
  prefix: {
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    borderRightWidth: 1,
    borderRightColor: '#E0E0E0',
  },
  phoneInput: {
    flex: 1,
    padding: 10,
    fontSize: 13,
    color: Colors.text,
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
  rolesGrid: {
    gap: 8,
    marginTop: 4,
    marginBottom: Spacing.lg,
  },
  roleCard: {
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: BorderRadius.sm,
    padding: 10,
    backgroundColor: '#FAFAFA',
  },
  roleCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF8E1',
  },
  roleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  roleNameSelected: {
    color: Colors.primaryDark,
  },
  roleDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    marginLeft: 26,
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
