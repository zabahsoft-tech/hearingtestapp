import React, { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useAppointments } from '@/context/AppointmentContext';
import { Button } from '@/components/ui/Button';
import colors from '@/constants/colors';

interface ConfirmRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}

function ConfirmRow({ icon, label, value }: ConfirmRowProps) {
  const c = useColors();
  return (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: c.muted }]}>
        <Ionicons name={icon} size={18} color={c.primary} />
      </View>
      <View>
        <Text style={[styles.rowLabel, { color: c.mutedForeground }]}>{label}</Text>
        <Text style={[styles.rowValue, { color: c.foreground }]}>{value}</Text>
      </View>
    </View>
  );
}

export default function ConfirmScreen() {
  const c = useColors();
  const params = useLocalSearchParams<{
    serviceId: string;
    serviceName: string;
    duration: string;
    audiologistId: string;
    audiologistName: string;
    date: string;
    time: string;
    hospitalId?: string;
  }>();
  const { addAppointment } = useAppointments();
  const [loading, setLoading] = useState(false);

  const formattedDate = params.date
    ? new Date(params.date + 'T12:00:00').toLocaleDateString('en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await addAppointment({
        audiologistId: params.audiologistId,
        audiologistName: params.audiologistName,
        serviceId: params.serviceId,
        serviceName: params.serviceName,
        date: params.date,
        time: params.time,
        durationMinutes: parseInt(params.duration ?? '60'),
        status: 'upcoming',
        // hospitalId is threaded from the booking/index.tsx hospital fetch so
        // patient appointments are scoped to a real hospital and visible to staff.
        hospitalId: params.hospitalId ?? undefined,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Appointment Booked!',
        `Your appointment has been confirmed for ${formattedDate} at ${params.time}.`,
        [{ text: 'View Appointments', onPress: () => router.replace('/(tabs)/appointments') }],
      );
    } catch {
      Alert.alert('Error', 'Could not book appointment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Icon */}
        <View style={[styles.iconCircle, { backgroundColor: c.accent }]}>
          <Ionicons name="calendar-outline" size={40} color={c.secondary} />
        </View>

        <Text style={[styles.title, { color: c.foreground }]}>Confirm Your Booking</Text>
        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          Review the details below before confirming.
        </Text>

        {/* Details card */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
          <ConfirmRow icon="medkit-outline" label="Service" value={params.serviceName ?? ''} />
          <ConfirmRow icon="person-outline" label="Audiologist" value={params.audiologistName ?? ''} />
          <ConfirmRow icon="calendar-outline" label="Date" value={formattedDate} />
          <ConfirmRow icon="time-outline" label="Time" value={params.time ?? ''} />
          <ConfirmRow icon="hourglass-outline" label="Duration" value={`${params.duration} minutes`} />
        </View>

        {/* Policy note */}
        <View style={[styles.policyNote, { backgroundColor: c.muted, borderRadius: colors.radius }]}>
          <Ionicons name="information-circle-outline" size={16} color={c.mutedForeground} />
          <Text style={[styles.policyText, { color: c.mutedForeground }]}>
            Cancellations should be made at least 24 hours in advance. Late cancellations may be
            subject to a fee.
          </Text>
        </View>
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
        <Button label="Confirm Booking" loading={loading} fullWidth size="lg" onPress={handleConfirm} />
        <Button
          label="Back"
          variant="ghost"
          fullWidth
          onPress={() => router.back()}
          style={{ marginTop: 4 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, gap: 16, alignItems: 'center' },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24, textAlign: 'center' },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  card: {
    width: '100%',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  rowValue: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  policyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    width: '100%',
  },
  policyText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, flex: 1 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
});
