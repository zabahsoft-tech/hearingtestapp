import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import colors from '@/constants/colors';
import { SCREENING_DISCLAIMER } from '@/types/models';

interface SafetyNoticeProps {
  compact?: boolean;
  customMessage?: string;
}

export function SafetyNotice({ compact = false, customMessage }: SafetyNoticeProps) {
  const c = useColors();
  const message = customMessage ?? SCREENING_DISCLAIMER;

  if (compact) {
    return (
      <View style={[styles.compact, { backgroundColor: c.muted, borderColor: c.warning }]}>
        <Ionicons name="information-circle" size={14} color={c.warning} />
        <Text style={[styles.compactText, { color: c.mutedForeground }]} numberOfLines={2}>
          {message}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: '#FFF8E8',
          borderColor: c.warning,
          borderRadius: colors.radius,
        },
      ]}
    >
      <View style={styles.header}>
        <Ionicons name="warning-outline" size={20} color={c.warning} />
        <Text style={[styles.title, { color: '#92400E' }]}>Important Notice</Text>
      </View>
      <Text style={[styles.body, { color: '#92400E' }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 14,
    borderWidth: 1.5,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  body: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  compact: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  compactText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 16,
  },
});
