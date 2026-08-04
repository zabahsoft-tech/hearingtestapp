import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

type Status = 'upcoming' | 'completed' | 'cancelled' | 'normal' | 'possible-loss' | 'refer';

const STATUS_CONFIG: Record<Status, { bg: string; text: string; label: string }> = {
  upcoming: { bg: '#DBEAFE', text: '#1D4ED8', label: 'Upcoming' },
  completed: { bg: '#D1FAE5', text: '#065F46', label: 'Completed' },
  cancelled: { bg: '#FEE2E2', text: '#991B1B', label: 'Cancelled' },
  normal: { bg: '#D1FAE5', text: '#065F46', label: 'Normal' },
  'possible-loss': { bg: '#FEF3C7', text: '#92400E', label: 'Review Suggested' },
  refer: { bg: '#FEE2E2', text: '#991B1B', label: 'Refer for Testing' },
};

interface StatusBadgeProps {
  status: Status;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.upcoming;
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.label, { color: config.text }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 100,
    alignSelf: 'flex-start',
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    letterSpacing: 0.3,
  },
});
