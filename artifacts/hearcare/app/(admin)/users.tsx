import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAdmin } from '@/context/AdminContext';
import type { HospitalUser, UserRole } from '@/types/models';

type Filter = 'all' | 'active' | 'inactive';

const ROLE_LABELS: Record<UserRole, string> = {
  patient: 'Patient',
  super_admin: 'Super Admin',
  hospital_admin: 'Admin',
  audiologist: 'Audiologist',
  receptionist: 'Receptionist',
};

const ROLE_STYLES: Record<string, { color: string; bg: string }> = {
  super_admin:    { color: '#7C3AED', bg: '#EDE9FE' },
  hospital_admin: { color: '#1A3F6F', bg: '#E8EFF8' },
  audiologist:    { color: '#0D9E8A', bg: '#E6F7F5' },
  receptionist:   { color: '#F59E0B', bg: '#FEF3C7' },
  patient:        { color: '#6B7A95', bg: '#F0F4F8' },
};

export default function UsersScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { hospitalUsers, hospitals, refresh, isLoading } = useAdmin();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    refresh();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background }}>
        <ActivityIndicator size="large" color={c.primary} />
      </View>
    );
  }

  // Exclude super admin from listing
  const staffUsers = hospitalUsers.filter((u) => u.role !== 'super_admin');

  const filtered = staffUsers.filter((u) => {
    const matchFilter =
      filter === 'all' ||
      (filter === 'active' && u.isActive) ||
      (filter === 'inactive' && !u.isActive);
    const matchSearch =
      !search ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (ROLE_LABELS[u.role] ?? u.role).toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const getHospitalName = (hospitalId: string | null) => {
    if (!hospitalId) return '—';
    return hospitals.find((h) => h.id === hospitalId)?.name ?? 'Unknown';
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16), backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Staff Users</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: c.primary }]}
          onPress={() => router.push('/(admin)/user-create')}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={[styles.searchBar, { backgroundColor: c.card, borderBottomColor: c.border }]}>
        <View style={[styles.searchInput, { backgroundColor: c.muted, borderColor: c.border }]}>
          <Ionicons name="search-outline" size={16} color={c.mutedForeground} />
          <TextInput
            style={[styles.searchText, { color: c.foreground }]}
            placeholder="Search by name, email or role…"
            placeholderTextColor={c.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={c.mutedForeground} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Filter tabs */}
      <View style={[styles.filterRow, { backgroundColor: c.card, borderBottomColor: c.border }]}>
        {(['all', 'active', 'inactive'] as Filter[]).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && { borderBottomColor: c.primary, borderBottomWidth: 2 }]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, { color: filter === f ? c.primary : c.mutedForeground }]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: insets.bottom + 24 }}
      >
        <Text style={[styles.count, { color: c.mutedForeground }]}>
          {filtered.length} {filtered.length === 1 ? 'user' : 'users'}
        </Text>

        {filtered.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <Ionicons name="people-outline" size={32} color={c.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>No users found</Text>
            <Text style={[styles.emptyBody, { color: c.mutedForeground }]}>
              {search ? 'Try a different search term.' : 'Tap + to create the first staff user.'}
            </Text>
          </View>
        ) : (
          filtered.map((u) => (
            <UserCard
              key={u.id}
              user={u}
              hospitalName={getHospitalName(u.hospitalId)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

function UserCard({ user: u, hospitalName }: { user: HospitalUser; hospitalName: string }) {
  const c = useColors();
  const rs = ROLE_STYLES[u.role] ?? ROLE_STYLES.patient;
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
      onPress={() => router.push({ pathname: '/(admin)/user-edit', params: { id: u.id } })}
      activeOpacity={0.75}
    >
      <View style={styles.cardTop}>
        {/* Avatar initials */}
        <View style={[styles.avatar, { backgroundColor: rs.bg }]}>
          <Text style={[styles.avatarText, { color: rs.color }]}>
            {u.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[styles.userName, { color: c.foreground }]}>{u.name}</Text>
          <Text style={[styles.userEmail, { color: c.mutedForeground }]} numberOfLines={1}>
            {u.email}
          </Text>
        </View>

        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <View style={[styles.roleBadge, { backgroundColor: rs.bg }]}>
            <Text style={[styles.roleBadgeText, { color: rs.color }]}>
              {ROLE_LABELS[u.role] ?? u.role}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: u.isActive ? '#DCFCE7' : '#FDECEA' }]}>
            <Text style={[styles.statusText, { color: u.isActive ? '#16A34A' : '#E53935' }]}>
              {u.isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>
      </View>

      {hospitalName !== '—' ? (
        <View style={styles.hospitalRow}>
          <Ionicons name="business-outline" size={12} color={c.mutedForeground} />
          <Text style={[styles.hospitalName, { color: c.mutedForeground }]}>{hospitalName}</Text>
        </View>
      ) : null}

      {u.requiresPasswordChange ? (
        <View style={[styles.warningRow, { backgroundColor: '#FEF3C7' }]}>
          <Ionicons name="warning-outline" size={13} color="#D97706" />
          <Text style={[styles.warningText, { color: '#D97706' }]}>
            Password change required on next login
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 17 },
  addBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  searchBar: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14 },
  filterRow: { flexDirection: 'row', borderBottomWidth: 1 },
  filterTab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  filterText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  count: { fontFamily: 'Inter_400Regular', fontSize: 12, marginBottom: 2 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 8 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  userName: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  userEmail: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  roleBadgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  statusText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  hospitalRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  hospitalName: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  warningText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 32,
    alignItems: 'center',
    gap: 10,
    marginTop: 24,
  },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  emptyBody: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
});
