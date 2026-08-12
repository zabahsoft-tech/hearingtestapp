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
import type { Hospital } from '@/types/models';

type Filter = 'all' | 'active' | 'inactive';

export default function HospitalsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { hospitals, refresh, isLoading } = useAdmin();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    refresh();
  }, []);

  const filtered = hospitals.filter((h) => {
    const matchFilter =
      filter === 'all' ||
      (filter === 'active' && h.isActive) ||
      (filter === 'inactive' && !h.isActive);
    const matchSearch =
      !search ||
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.address.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background }}>
        <ActivityIndicator size="large" color={c.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16), backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Hospitals</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: c.primary }]}
          onPress={() => router.push('/(admin)/hospital-create')}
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
            placeholder="Search hospitals…"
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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: insets.bottom + 24 }}>
        {filtered.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <Ionicons name="business-outline" size={32} color={c.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>No hospitals found</Text>
            <Text style={[styles.emptyBody, { color: c.mutedForeground }]}>
              {search ? 'Try a different search term.' : 'Tap + to create the first hospital.'}
            </Text>
          </View>
        ) : (
          filtered.map((h) => <HospitalCard key={h.id} hospital={h} />)
        )}
      </ScrollView>
    </View>
  );
}

function HospitalCard({ hospital: h }: { hospital: Hospital }) {
  const c = useColors();
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
      onPress={() => router.push({ pathname: '/(admin)/hospital-edit', params: { id: h.id } })}
      activeOpacity={0.75}
    >
      <View style={styles.cardTop}>
        <View style={[styles.cardIcon, { backgroundColor: '#E8EFF8' }]}>
          <Ionicons name="business-outline" size={20} color="#1A3F6F" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.cardTitle, { color: c.foreground }]}>{h.name}</Text>
          <Text style={[styles.cardSub, { color: c.mutedForeground }]} numberOfLines={1}>
            {h.address}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: h.isActive ? '#DCFCE7' : '#FDECEA' }]}>
          <Text style={[styles.statusText, { color: h.isActive ? '#16A34A' : '#E53935' }]}>
            {h.isActive ? 'Active' : 'Inactive'}
          </Text>
        </View>
      </View>
      <View style={[styles.cardDivider, { backgroundColor: c.border }]} />
      <View style={styles.cardMeta}>
        {h.phone ? (
          <View style={styles.metaItem}>
            <Ionicons name="call-outline" size={13} color={c.mutedForeground} />
            <Text style={[styles.metaText, { color: c.mutedForeground }]}>{h.phone}</Text>
          </View>
        ) : null}
        {h.email ? (
          <View style={styles.metaItem}>
            <Ionicons name="mail-outline" size={13} color={c.mutedForeground} />
            <Text style={[styles.metaText, { color: c.mutedForeground }]} numberOfLines={1}>
              {h.email}
            </Text>
          </View>
        ) : null}
      </View>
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
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  cardSub: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  cardDivider: { height: 1 },
  cardMeta: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontFamily: 'Inter_400Regular', fontSize: 12 },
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
