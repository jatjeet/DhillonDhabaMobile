import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { AdminUserResponseDto, RoleResponseDto } from '../../types';

interface ChangeRoleModalProps {
  visible: boolean;
  user: AdminUserResponseDto | null;
  roles: RoleResponseDto[];
  onClose: () => void;
  onRoleUpdated: (updatedUser: AdminUserResponseDto) => void;
}

export const ChangeRoleModal: React.FC<ChangeRoleModalProps> = ({
  visible,
  user,
  roles,
  onClose,
  onRoleUpdated,
}) => {
  const [selectedRole, setSelectedRole] = useState<string>('staff');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setSelectedRole(user.role.toLowerCase());
      setErrorMessage(null);
    }
  }, [user, visible]);

  if (!user) return null;

  const getRoleIcon = (roleName: string) => {
    switch (roleName.toLowerCase()) {
      case 'admin': return 'shield-checkmark-outline';
      case 'staff': return 'restaurant-outline';
      case 'rider': return 'bicycle-outline';
      case 'manager': return 'briefcase-outline';
      default: return 'person-outline';
    }
  };

  const handleApplyRole = async () => {
    if (!selectedRole) return;
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const updated = await adminApi.updateUserRole(user.id, selectedRole);
      onRoleUpdated(updated);
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to update user role';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevokeRole = async () => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const updated = await adminApi.revokeUserRole(user.id);
      onRoleUpdated(updated);
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to revoke role';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ensure default roles exist as fallback
  const displayRoles = roles.length > 0
    ? roles.filter(r => r.isActive && !r.isDeleted)
    : [
        { id: 1, name: 'admin', displayName: 'Full Admin', description: 'Full access to dhaba systems', permissions: ['all'], isSystem: true, isActive: true, userCount: 0, isDeleted: false, createdAt: '', updatedAt: '' },
        { id: 2, name: 'staff', displayName: 'Kitchen Staff', description: 'Kitchen food prep & orders', permissions: ['orders:manage'], isSystem: true, isActive: true, userCount: 0, isDeleted: false, createdAt: '', updatedAt: '' },
        { id: 3, name: 'rider', displayName: 'Delivery Rider', description: 'Delivery rider pickup & drop', permissions: ['orders:deliver'], isSystem: true, isActive: true, userCount: 0, isDeleted: false, createdAt: '', updatedAt: '' },
        { id: 4, name: 'customer', displayName: 'Customer', description: 'Customer ordering privileges', permissions: ['orders:create'], isSystem: true, isActive: true, userCount: 0, isDeleted: false, createdAt: '', updatedAt: '' },
      ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Change User Role</Text>
              <Text style={styles.subtitle}>
                {user.name || 'User'} ({user.phone})
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {/* Current role banner */}
          <View style={styles.currentRoleRow}>
            <Text style={styles.currentRoleLabel}>Current Role:</Text>
            <View style={styles.currentRoleBadge}>
              <Text style={styles.currentRoleText}>
                {user.roleDisplayName || user.role.toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Error notice if any */}
          {errorMessage && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#C62828" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Dynamic Roles List */}
          <ScrollView style={styles.roleList} showsVerticalScrollIndicator={false}>
            {displayRoles.map(r => {
              const isSelected = selectedRole === r.name.toLowerCase();
              return (
                <TouchableOpacity
                  key={r.id || r.name}
                  style={[styles.roleCard, isSelected && styles.roleCardSelected]}
                  onPress={() => setSelectedRole(r.name.toLowerCase())}
                  activeOpacity={0.8}
                >
                  <View style={styles.roleCardLeft}>
                    <View style={[styles.iconWrap, isSelected && styles.iconWrapSelected]}>
                      <Ionicons
                        name={getRoleIcon(r.name) as any}
                        size={20}
                        color={isSelected ? Colors.primary : Colors.textMuted}
                      />
                    </View>
                    <View style={styles.roleInfo}>
                      <View style={styles.roleNameRow}>
                        <Text style={[styles.roleName, isSelected && styles.roleNameSelected]}>
                          {r.displayName}
                        </Text>
                        {r.isSystem && (
                          <View style={styles.systemTag}>
                            <Text style={styles.systemTagText}>SYSTEM</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.roleDesc}>
                        {r.description || `${r.permissions?.length ?? 0} permissions`}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              disabled={isSubmitting}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            {user.role.toLowerCase() !== 'customer' && (
              <TouchableOpacity
                style={styles.revokeBtn}
                onPress={handleRevokeRole}
                disabled={isSubmitting}
              >
                <Ionicons name="arrow-undo-outline" size={14} color="#C62828" />
                <Text style={styles.revokeBtnText}>Revoke to Customer</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.saveBtn, isSubmitting && { opacity: 0.7 }]}
              onPress={handleApplyRole}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark-sharp" size={16} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>Save Role</Text>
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
    maxHeight: '85%',
    padding: Spacing.lg,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingBottom: Spacing.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  currentRoleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    marginBottom: 8,
  },
  currentRoleLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  currentRoleBadge: {
    backgroundColor: '#EDE7F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  currentRoleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5E35B1',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    padding: 8,
    borderRadius: 6,
    gap: 6,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#C62828',
    flex: 1,
  },
  roleList: {
    maxHeight: 280,
    marginVertical: 4,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    marginBottom: 8,
    backgroundColor: '#FAFAFA',
  },
  roleCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF8F1',
  },
  roleCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EEEEEE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrapSelected: {
    backgroundColor: '#FFE0B2',
  },
  roleInfo: {
    flex: 1,
  },
  roleNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  roleName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  roleNameSelected: {
    color: Colors.primary,
  },
  systemTag: {
    backgroundColor: '#E0E0E0',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  systemTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#616161',
  },
  roleDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#BDBDBD',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  radioCircleSelected: {
    borderColor: Colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    marginTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: Spacing.sm,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  revokeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#FFEBEE',
  },
  revokeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#C62828',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
