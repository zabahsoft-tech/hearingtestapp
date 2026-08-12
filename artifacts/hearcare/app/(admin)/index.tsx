import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { useAdmin } from '@/context/AdminContext';

interface StatCardProps {
  label: string;
  value: number;
  sub?: string;
  icon: string;
  color: string;
  bg: string;
}

function StatCard({ label, value, sub, icon, color, bg }: StatCardProps) {
  const c = useColors();
  return (
    <View style={[styles.statCard, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <Text style={[styles.statValue, { color: c.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: c.mutedForeground }]}>{label}</Text>
      {sub ? <Text style={[styles.statSub, { color: color }]}>{sub}</Text> : null}
    </View>
  );
}

interface QuickActionProps {
  icon: string;
  label: string;
  color: string;
  bg: string;
  onPress: () => void;
}

function QuickAction({ icon, label, color, bg, onPress }: QuickActionProps) {
  const c = useColors();
  return (
    <TouchableOpacity
      style={[styles.quickAction, { backgroundColor: c.card, borderColor: c.border }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.qaIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>
      <Text style={[styles.qaLabel, { color: c.foreground }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function AdminDashboard() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { hospitals, hospitalUsers, refresh, isLoading } = useAdmin();

  useEffect(() => {
    refresh();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F4F8' }}>
        <ActivityIndicator size="large" color="#1A3F6F" />
      </View>
    );
  }

  const activeHospitals = hospitals.filter((h) => h.isActive).length;
  const staffUsers = hospitalUsers.filter((u) => u.role !== 'super_admin');
  const activeUsers = staffUsers.filter((u) => u.isActive).length;

  const recentHospitals = [...hospitals].slice(0, 3);
  const recentUsers = staffUsers.slice(0, 4);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* Header */}
      <LinearGradient
        colors={['#1A3F6F', '#0D2B52']}
        style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) }]}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.adminBadge}>
              <Ionicons name="shield-checkmark" size={14} color="#FFFFFF" />
              <Text style={styles.adminBadgeText}>Super Admin</Text>
            </View>
            <Text style={styles.headerGreeting}>HearCare Admin</Text>
          </View>
          <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
            <Ionicons name="log-out-outline" size={22} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>
        <Text style={styles.headerSub}>{user?.email}</Text>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {/* Stats */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard
              label="Hospitals"
              value={hospitals.length}
              sub={`${activeHospitals} active`}
              icon="business-outline"
              color="#1A3F6F"
              bg="#E8EFF8"
            />
            <StatCard
              label="Staff Users"
              value={staffUsers.length}
              sub={`${activeUsers} active`}
              icon="people-outline"
              color="#0D9E8A"
              bg="#E6F7F5"
            />
            <StatCard
              label="Inactive"
              value={hospitals.length - activeHospitals}
              sub="hospitals"
              icon="pause-circle-outline"
              color="#F59E0B"
              bg="#FEF3C7"
            />
            <StatCard
              label="Suspended"
              value={staffUsers.length - activeUsers}
              sub="users"
              icon="person-remove-outline"
              color="#E53935"
              bg="#FDECEA"
            />
          </View>
        </View>

        {/* Quick actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <QuickAction
              icon="add-circle-outline"
              label="New Hospital"
              color="#1A3F6F"
              bg="#E8EFF8"
              onPress={() => router.push('/(admin)/hospital-create')}
            />
            <QuickAction
              icon="person-add-outline"
              label="New User"
              color="#0D9E8A"
              bg="#E6F7F5"
              onPress={() => router.push('/(admin)/user-create')}
            />
            <QuickAction
              icon="business-outline"
              label="Hospitals"
              color="#7C3AED"
              bg="#EDE9FE"
              onPress={() => router.push('/(admin)/hospitals')}
            />
            <QuickAction
              icon="people-outline"
              label="All Users"
              color="#F59E0B"
              bg="#FEF3C7"
              onPress={() => router.push('/(admin)/users')}
            />
          </View>
        </View>

        {/* Recent hospitals */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>Recent Hospitals</Text>
            <TouchableOpacity onPress={() => router.push('/(admin)/hospitals')}>
              <Text style={[styles.seeAll, { color: c.primary }]}>See all</Text>
            </TouchableOpacity>
          </View>
          {recentHospitals.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Ionicons name="business-outline" size={28} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                No hospitals yet — create one to get started.
              </Text>
            </View>
          ) : (
            recentHospitals.map((h) => (
              <TouchableOpacity
                key={h.id}
                style={[styles.listCard, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() => router.push({ pathname: '/(admin)/hospital-edit', params: { id: h.id } })}
                activeOpacity={0.75}
              >
                <View style={[styles.listIcon, { backgroundColor: '#E8EFF8' }]}>
                  <Ionicons name="business-outline" size={18} color="#1A3F6F" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.listTitle, { color: c.foreground }]}>{h.name}</Text>
                  <Text style={[styles.listSub, { color: c.mutedForeground }]} numberOfLines={1}>
                    {h.address}
                  </Text>
                </View>
                <View style={[styles.statusDot, { backgroundColor: h.isActive ? '#10B981' : '#E53935' }]} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Recent users */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>Recent Users</Text>
            <TouchableOpacity onPress={() => router.push('/(admin)/users')}>
              <Text style={[styles.seeAll, { color: c.primary }]}>See all</Text>
            </TouchableOpacity>
          </View>
          {recentUsers.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Ionicons name="people-outline" size={28} color={c.mutedForeground} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                No hospital users yet.
              </Text>
            </View>
          ) : (
            recentUsers.map((u) => (
              <TouchableOpacity
                key={u.id}
                style={[styles.listCard, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() => router.push({ pathname: '/(admin)/user-edit', params: { id: u.id } })}
                activeOpacity={0.75}
              >
                <View style={[styles.listIcon, { backgroundColor: '#E6F7F5' }]}>
                  <Ionicons name="person-outline" size={18} color="#0D9E8A" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.listTitle, { color: c.foreground }]}>{u.name}</Text>
                  <Text style={[styles.listSub, { color: c.mutedForeground }]} numberOfLines={1}>
                    {u.email}
                  </Text>
                </View>
                <RoleBadge role={u.role} />
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function RoleBadge({ role }: { role: string }) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    super_admin:    { label: 'Super Admin',    color: '#7C3AED', bg: '#EDE9FE' },
    hospital_admin: { label: 'Admin',          color: '#1A3F6F', bg: '#E8EFF8' },
    audiologist:    { label: 'Audiologist',    color: '#0D9E8A', bg: '#E6F7F5' },
    receptionist:   { label: 'Receptionist',  color: '#F59E0B', bg: '#FEF3C7' },
    patient:        { label: 'Patient',        color: '#6B7A95', bg: '#F0F4F8' },
  };
  const style = map[role] ?? { label: role, color: '#6B7A95', bg: '#F0F4F8' };
  return (
    <View style={[styles.roleBadge, { backgroundColor: style.bg }]}>
      <Text style={[styles.roleBadgeText, { color: style.color }]}>{style.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { gap: 4 },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  adminBadgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 11, color: '#FFFFFF' },
  headerGreeting: { fontFamily: 'Inter_700Bold', fontSize: 22, color: '#FFFFFF', marginTop: 2 },
  headerSub: { fontFamily: 'Inter_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  signOutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { paddingHorizontal: 16, paddingTop: 20, gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  seeAll: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    flex: 1,
    minWidth: '44%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statValue: { fontFamily: 'Inter_700Bold', fontSize: 26 },
  statLabel: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  statSub: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickAction: {
    flex: 1,
    minWidth: '44%',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  qaIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qaLabel: { fontFamily: 'Inter_500Medium', fontSize: 13, textAlign: 'center' },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  listIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  listSub: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  roleBadgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center', lineHeight: 20 },
});
