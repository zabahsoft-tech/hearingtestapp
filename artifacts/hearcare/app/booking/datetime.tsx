import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { Button } from '@/components/ui/Button';
import colors from '@/constants/colors';

const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30',
];

function generateDays(n: number) {
  const days: Date[] = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  for (let i = 1; i <= n; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (d.getDay() !== 0) days.push(d); // skip Sunday
  }
  return days;
}

const DAYS = generateDays(21);
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function DateTimeScreen() {
  const c = useColors();
  const params = useLocalSearchParams<{
    serviceId: string;
    serviceName: string;
    duration: string;
    audiologistId: string;
    audiologistName: string;
    availableDays: string;
  }>();

  const availableDays = (params.availableDays ?? '').split(',');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [displayMonth, setDisplayMonth] = useState(0); // offset in weeks of 7

  const visibleDays = DAYS.slice(displayMonth * 7, displayMonth * 7 + 14);

  const isDayAvailable = (d: Date) => {
    const label = DAY_LABELS[d.getDay()];
    return availableDays.includes(label);
  };

  const canContinue = selectedDate && selectedTime;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Booking summary */}
        <View style={[styles.summary, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
          <View style={styles.summaryRow}>
            <Ionicons name="medkit-outline" size={16} color={c.secondary} />
            <Text style={[styles.summaryText, { color: c.foreground }]}>{params.serviceName}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Ionicons name="person-outline" size={16} color={c.secondary} />
            <Text style={[styles.summaryText, { color: c.foreground }]}>{params.audiologistName}</Text>
          </View>
        </View>

        {/* Calendar */}
        <View style={styles.section}>
          <View style={styles.monthNav}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>Select Date</Text>
            <View style={styles.navBtns}>
              <TouchableOpacity
                disabled={displayMonth === 0}
                onPress={() => setDisplayMonth((m) => m - 1)}
                style={[styles.navBtn, { opacity: displayMonth === 0 ? 0.3 : 1 }]}
              >
                <Ionicons name="chevron-back" size={18} color={c.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                disabled={displayMonth >= 1}
                onPress={() => setDisplayMonth((m) => m + 1)}
                style={[styles.navBtn, { opacity: displayMonth >= 1 ? 0.3 : 1 }]}
              >
                <Ionicons name="chevron-forward" size={18} color={c.primary} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.calGrid}>
            {visibleDays.map((d) => {
              const isAvailable = isDayAvailable(d);
              const isSelected = selectedDate?.toDateString() === d.toDateString();
              return (
                <TouchableOpacity
                  key={d.toISOString()}
                  disabled={!isAvailable}
                  onPress={() => {
                    setSelectedDate(d);
                    setSelectedTime(null);
                  }}
                  style={[
                    styles.dayCell,
                    {
                      backgroundColor: isSelected ? c.primary : isAvailable ? c.card : c.muted,
                      borderColor: isSelected ? c.primary : c.border,
                      borderRadius: 10,
                      opacity: isAvailable ? 1 : 0.4,
                    },
                  ]}
                >
                  <Text style={[styles.dayName, { color: isSelected ? '#FFFFFF' : c.mutedForeground }]}>
                    {DAY_LABELS[d.getDay()]}
                  </Text>
                  <Text style={[styles.dayNum, { color: isSelected ? '#FFFFFF' : c.foreground }]}>
                    {d.getDate()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Time slots */}
        {selectedDate && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>Select Time</Text>
            <View style={styles.timeGrid}>
              {TIME_SLOTS.map((t) => {
                const isSelected = selectedTime === t;
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setSelectedTime(t)}
                    style={[
                      styles.timeChip,
                      {
                        backgroundColor: isSelected ? c.primary : c.card,
                        borderColor: isSelected ? c.primary : c.border,
                        borderRadius: 8,
                      },
                    ]}
                  >
                    <Text style={[styles.timeText, { color: isSelected ? '#FFFFFF' : c.foreground }]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: c.card,
            borderTopColor: c.border,
            paddingBottom: Platform.OS === 'web' ? 34 : 24,
          },
        ]}
      >
        <Button
          label="Continue"
          fullWidth
          disabled={!canContinue}
          size="lg"
          onPress={() =>
            router.push({
              pathname: '/booking/confirm',
              params: {
                ...params,
                date: selectedDate!.toISOString().split('T')[0],
                time: selectedTime!,
              },
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 20, paddingBottom: 16 },
  summary: {
    padding: 14,
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryText: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  section: { gap: 12 },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 17 },
  monthNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navBtns: { flexDirection: 'row', gap: 4 },
  navBtn: { padding: 6 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayCell: {
    width: '13%',
    minWidth: 44,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  dayName: { fontFamily: 'Inter_400Regular', fontSize: 10, letterSpacing: 0.3 },
  dayNum: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timeChip: { paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1.5 },
  timeText: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
