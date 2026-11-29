import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { adminApi } from '../../api/adminApi';
import { AddUserModal } from './AddUserModal';
import { ChangeRoleModal } from './ChangeRoleModal';
import { AdminUserResponseDto, RoleResponseDto } from '../../types';
import { ErrorBoundary } from '../../components/ErrorBoundary';

export const AdminUsersScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [users, setUsers] = useState<AdminUserResponseDto[]>([]);
  const [availableRoles, setAvailableRoles] = useState<RoleResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [searchPhone, setSearchPhone] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [isAddUserOpen, setIsAddUserOpen] = useState<boolean>(false);
  const [roleChangeUser, setRoleChangeUser] = useState<AdminUserResponseDto | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [fetchedUsers, fetchedRoles] = await Promise.all([
        adminApi.getUsers(searchPhone),
        adminApi.getRoles(true),
      ]);
      setUsers(fetchedUsers);
      setAvailableRoles(fetchedRoles);
    } catch (err) {
      console.warn('Failed to load users & roles', err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleSearchSubmit = () => {
    loadData();
  };

  const handleRoleChangePrompt = (user: AdminUserResponseDto) => {
    setRoleChangeUser(user);
  };

  const handleRoleUpdated = (updated: AdminUserResponseDto) => {
    setUsers(prev => prev.map(u => (u.id === updated.id ? { ...u, role: updated.role, roleDisplayName: updated.roleDisplayName } : u)));
    loadData();
  };

  const handleToggleStatus = async (user: AdminUserResponseDto) => {
    const nextStatus = !user.isActive;
    try {
      await adminApi.toggleUserStatus(user.id, nextStatus);
      setUsers(prev => prev.map(u => (u.id === user.id ? { ...u, isActive: nextStatus } : u)));
    } catch {
      Alert.alert('Error', 'Failed to update user status');
    }
  };

  const getRoleBadgeStyle = (user: AdminUserResponseDto) => {
    const matched = availableRoles.find(r => r.name.toLowerCase() === user.role.toLowerCase());
    const label = (matched?.displayName || user.roleDisplayName || user.role).toUpperCase();
    switch (user.role.toLowerCase()) {
      case 'admin':
        return { bg: '#EDE7F6', text: '#5E35B1', label };
      case 'staff':
        return { bg: '#FFF3E0', text: '#E65100', label };
      case 'rider':
        return { bg: '#E3F2FD', text: '#1565C0', label };
      case 'manager':
        return { bg: '#FCE4EC', text: '#C2185B', label };
      default:
        return { bg: '#E8F5E9', text: '#2E7D32', label };
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesSearch =
        !searchPhone ||
        u.phone.includes(searchPhone) ||
        (u.name && u.name.toLowerCase().includes(searchPhone.toLowerCase()));

      const matchesRole =
        roleFilter === 'all' || u.role.toLowerCase() === roleFilter.toLowerCase();

      return matchesSearch && matchesRole;
    });
  }, [users, searchPhone, roleFilter]);

  const renderUserItem = ({ item }: { item: AdminUserResponseDto }) => {
    const badge = getRoleBadgeStyle(item);

    return (
      <View style={[styles.userCard, !item.isActive && styles.userCardInactive]}>
        <View style={styles.cardTop}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarLetter}>
              {item.name ? item.name.charAt(0).toUpperCase() : 'U'}
            </Text>
          </View>

          <View style={styles.userInfo}>
            <View style={styles.userNameRow}>
              <Text style={styles.userName}>{item.name || 'Dhaba Patron'}</Text>
              <View style={[styles.roleBadge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.roleBadgeText, { color: badge.text }]}>{badge.label}</Text>
              </View>
            </View>

            <Text style={styles.userPhone}>+91 {item.phone}</Text>
            {item.email && <Text style={styles.userEmail}>{item.email}</Text>}
            <Text style={styles.userDate}>
              Member since: {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <TouchableOpacity
            style={styles.changeRoleBtn}
            onPress={() => handleRoleChangePrompt(item)}
            activeOpacity={0.8}
          >
            <Ionicons name="key-outline" size={14} color={Colors.primary} />
            <Text style={styles.changeRoleText}>Change Role</Text>
          </TouchableOpacity>

          <View style={styles.statusRow}>
            <Text style={[styles.statusText, { color: item.isActive ? Colors.badgeOpen : Colors.badgeClosed }]}>
              {item.isActive ? 'Active' : 'Disabled'}
            </Text>
            <Switch
              value={item.isActive}
              onValueChange={() => handleToggleStatus(item)}
              trackColor={{ false: '#FFCDD2', true: '#C8E6C9' }}
              thumbColor={item.isActive ? Colors.badgeOpen : Colors.badgeClosed}
            />
          </View>
        </View>
      </View>
    );
  };

  return (
    <ErrorBoundary fallbackMessage="Unable to display Team Users & Roles screen.">
      <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Team Users & Roles</Text>
            <Text style={styles.headerSubtitle}>
              Manage admin, kitchen staff, riders and customers
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addUserBtn}
          onPress={() => setIsAddUserOpen(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="person-add" size={16} color="#FFFFFF" />
          <Text style={styles.addUserText}>+ Add / Assign Role</Text>
        </TouchableOpacity>
      </View>

      {/* Search & Filter Bar */}
      <View style={styles.filterSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by 10-digit phone or name..."
            placeholderTextColor={Colors.textLight}
            keyboardType="phone-pad"
            value={searchPhone}
            onChangeText={setSearchPhone}
            onSubmitEditing={handleSearchSubmit}
          />
          {searchPhone.length > 0 && (
            <TouchableOpacity onPress={() => setSearchPhone('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textLight} />
            </TouchableOpacity>
          )}
        </View>

        {/* Roles Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 44, marginVertical: 4 }}
          contentContainerStyle={{ paddingHorizontal: 4, gap: 8 }}
        >
          {[
            { key: 'all', label: 'All Users' },
            ...availableRoles.filter(r => r.isActive).map(r => ({ key: r.name, label: r.displayName })),
          ].map(r => {
            const isSelected = roleFilter === r.key;
            return (
              <TouchableOpacity
                key={r.key}
                style={[styles.roleTab, isSelected && styles.roleTabActive]}
                onPress={() => setRoleFilter(r.key)}
              >
                <Text style={[styles.roleTabText, isSelected && styles.roleTabTextActive]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Users List */}
      {isLoading && !refreshing ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching users & roles...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={item => item.id.toString()}
          renderItem={renderUserItem}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={54} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>No users found</Text>
              <Text style={styles.emptySubtitle}>
                Add your staff or search with a different phone number.
              </Text>
            </View>
          }
        />
      )}

      {/* Add User Modal */}
      <AddUserModal
        visible={isAddUserOpen}
        onClose={() => setIsAddUserOpen(false)}
        onUserSaved={loadData}
      />

      {/* Change Role Modal */}
      <ChangeRoleModal
        visible={!!roleChangeUser}
        user={roleChangeUser}
        roles={availableRoles}
        onClose={() => setRoleChangeUser(null)}
        onRoleUpdated={handleRoleUpdated}
      />
      </View>
    </ErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'ios' ? 52 : Platform.OS === 'android' ? 38 : Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.sm,
  },
  backBtn: {
    padding: 2,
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
  addUserBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
    gap: 6,
  },
  addUserText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  filterSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F3F5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  roleTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: Spacing.sm,
  },
  roleTab: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  roleTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  roleTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  roleTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listContent: {
    padding: Spacing.md,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  userCardInactive: {
    opacity: 0.6,
  },
  cardTop: {
    flexDirection: 'row',
    gap: 12,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF8E1',
    borderColor: Colors.accent,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  userInfo: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  roleBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  userPhone: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  userEmail: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  userDate: {
    fontSize: 10,
    color: Colors.textLight,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  changeRoleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    borderWidth: 1,
    borderColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  changeRoleText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
    padding: Spacing.lg,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
});
