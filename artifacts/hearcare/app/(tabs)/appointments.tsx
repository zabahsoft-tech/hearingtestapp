import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAppointments } from '@/context/AppointmentContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import colors from '@/constants/colors';
import type { Appointment } from '@/types/models';

type FilterStatus = 'all' | 'upcoming' | 'completed' | 'cancelled';
const FILTERS: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function AppointmentItem({ appt, onCancel }: { appt: Appointment; onCancel: () => void }) {
  const c = useColors();
  const date = new Date(appt.date);
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
      <View style={styles.cardTop}>
        <View style={[styles.dateBox, { backgroundColor: c.muted }]}>
          <Text style={[styles.dateDay, { color: c.primary }]}>
            {date.toLocaleDateString('en-US', { day: '2-digit' })}
          </Text>
          <Text style={[styles.dateMonth, { color: c.primary }]}>
            {date.toLocaleDateString('en-US', { month: 'short' })}
          </Text>
          <Text style={[styles.dateYear, { color: c.mutedForeground }]}>
            {date.getFullYear()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.serviceName, { color: c.foreground }]}>{appt.serviceName}</Text>
          <Text style={[styles.audiologistName, { color: c.mutedForeground }]}>{appt.audiologistName}</Text>
          <View style={styles.timeRow}>
            <Ionicons name="time-outline" size={13} color={c.mutedForeground} />
            <Text style={[styles.timeText, { color: c.mutedForeground }]}>
              {appt.time} · {appt.durationMinutes} min
            </Text>
          </View>
        </View>
        <StatusBadge status={appt.status} />
      </View>
      {appt.status === 'upcoming' && (
        <TouchableOpacity
          style={[styles.cancelBtn, { borderColor: c.border }]}
          onPress={onCancel}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.cancelText, { color: c.destructive }]}>Cancel</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function AppointmentsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { appointments, cancelAppointment, isLoading } = useAppointments();
  const [filter, setFilter] = useState<FilterStatus>('all');

  const filtered = filter === 'all' ? appointments : appointments.filter((a) => a.status === filter);
  const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {/* Custom header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16),
            backgroundColor: c.card,
            borderBottomColor: c.border,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Appointments</Text>
        <TouchableOpacity
          style={[styles.bookBtn, { backgroundColor: c.primary, borderRadius: colors.radius }]}
          onPress={() => router.push('/booking')}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Filter chips */}
      <View style={[styles.filterRow, { borderBottomColor: c.border, backgroundColor: c.card }]}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.value}
            style={[
              styles.filterChip,
              {
                backgroundColor: filter === f.value ? c.primary : c.muted,
                borderRadius: 20,
              },
            ]}
            onPress={() => setFilter(f.value)}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === f.value ? '#FFFFFF' : c.mutedForeground },
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={c.primary} />
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <AppointmentItem appt={item} onCancel={() => cancelAppointment(item.id)} />
          )}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) + 60 },
          ]}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={48} color={c.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: c.foreground }]}>No appointments</Text>
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                Book your first appointment with one of our specialists.
              </Text>
              <Button
                label="Book Appointment"
                onPress={() => router.push('/booking')}
                style={{ marginTop: 16 }}
              />
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontFamily: 'Inter_700Bold', fontSize: 24 },
  bookBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7 },
  filterText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  listContent: { padding: 16, gap: 12 },
  card: {
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    gap: 12,
  },
  cardTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  dateBox: {
    width: 56,
    height: 64,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dateDay: { fontFamily: 'Inter_700Bold', fontSize: 20 },
  dateMonth: { fontFamily: 'Inter_500Medium', fontSize: 12, letterSpacing: 0.5 },
  dateYear: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  serviceName: { fontFamily: 'Inter_600SemiBold', fontSize: 15, marginBottom: 2 },
  audiologistName: { fontFamily: 'Inter_400Regular', fontSize: 13, marginBottom: 4 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeText: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  cancelBtn: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, alignItems: 'center' },
  cancelText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  loaderContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40, gap: 8 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 18, marginTop: 8 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
