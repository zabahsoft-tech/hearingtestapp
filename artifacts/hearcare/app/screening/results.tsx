import React, { useEffect, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useScreening } from '@/context/ScreeningContext';
import { SafetyNotice } from '@/components/ui/SafetyNotice';
import { Button } from '@/components/ui/Button';
import { TEST_FREQUENCIES } from '@/types/models';
import type { ScreeningSession, EarOutcome, FrequencyResult } from '@/types/models';
import colors from '@/constants/colors';

function EarResultCard({
  ear,
  outcome,
  results,
}: {
  ear: 'left' | 'right';
  outcome: EarOutcome;
  results: FrequencyResult[];
}) {
  const c = useColors();
  const earResults = results.filter((r) => r.ear === ear);

  const outcomeConfig = {
    normal: { icon: 'checkmark-circle' as const, color: '#10B981', bg: '#D1FAE5', label: 'Normal Range' },
    'possible-loss': { icon: 'alert-circle' as const, color: '#F59E0B', bg: '#FEF3C7', label: 'Review Suggested' },
    refer: { icon: 'close-circle' as const, color: '#EF4444', bg: '#FEE2E2', label: 'Refer for Clinical Test' },
  }[outcome];

  return (
    <View style={[styles.earCard, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
      <View style={styles.earCardHeader}>
        <View style={[styles.earIcon, { backgroundColor: ear === 'left' ? '#EBF0F8' : '#E6F7F5' }]}>
          <Ionicons name="ear-outline" size={22} color={ear === 'left' ? c.primary : c.secondary} />
        </View>
        <Text style={[styles.earTitle, { color: c.foreground }]}>
          {ear.charAt(0).toUpperCase() + ear.slice(1)} Ear
        </Text>
        <View style={[styles.outcomeBadge, { backgroundColor: outcomeConfig.bg }]}>
          <Ionicons name={outcomeConfig.icon} size={14} color={outcomeConfig.color} />
          <Text style={[styles.outcomeLabel, { color: outcomeConfig.color }]}>{outcomeConfig.label}</Text>
        </View>
      </View>

      {/* Frequency grid */}
      <View style={[styles.freqGrid, { borderTopColor: c.border }]}>
        {TEST_FREQUENCIES.map((freq) => {
          const r = earResults.find((x) => x.frequency === freq);
          const responded = r?.responded ?? false;
          return (
            <View key={freq} style={styles.freqItem}>
              <Text style={[styles.freqHz, { color: c.mutedForeground }]}>{freq} Hz</Text>
              <Ionicons
                name={responded ? 'checkmark-circle' : 'close-circle'}
                size={20}
                color={responded ? '#10B981' : '#EF4444'}
              />
              <Text style={[styles.freqResponse, { color: responded ? '#10B981' : '#EF4444' }]}>
                {responded ? 'Heard' : 'Missed'}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function ScreeningResultsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { sessions } = useScreening();
  const [session, setSession] = useState<ScreeningSession | null>(null);

  useEffect(() => {
    if (sessions.length > 0) setSession(sessions[0]);
  }, [sessions]);

  if (!session) {
    return (
      <View style={[styles.container, { backgroundColor: c.background }]}>
        <Text style={[styles.loadingText, { color: c.mutedForeground }]}>Loading results...</Text>
      </View>
    );
  }

  const overallNormal = session.overallRecommendation === 'normal';

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 120 + (Platform.OS === 'web' ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Overall result hero */}
        <View
          style={[
            styles.overallCard,
            {
              backgroundColor: overallNormal ? '#D1FAE5' : '#FEF3C7',
              borderRadius: colors.radius,
            },
          ]}
        >
          <Ionicons
            name={overallNormal ? 'checkmark-circle' : 'alert-circle'}
            size={48}
            color={overallNormal ? '#10B981' : '#F59E0B'}
          />
          <Text style={[styles.overallTitle, { color: overallNormal ? '#065F46' : '#92400E' }]}>
            {overallNormal ? 'Screening Normal' : 'Review Recommended'}
          </Text>
          <Text style={[styles.overallSubtitle, { color: overallNormal ? '#065F46' : '#92400E' }]}>
            {overallNormal
              ? 'Your responses were in the expected range for this preliminary screening.'
              : 'Some tones were missed. We recommend booking a clinical appointment with an audiologist.'}
          </Text>
        </View>

        <SafetyNotice />

        {/* Per-ear results */}
        <EarResultCard ear="left" outcome={session.leftEarOutcome} results={session.results} />
        <EarResultCard ear="right" outcome={session.rightEarOutcome} results={session.results} />

        {/* Non-diagnostic disclaimer */}
        <View style={[styles.disclaimerBox, { backgroundColor: c.muted, borderRadius: colors.radius }]}>
          <Ionicons name="medical-outline" size={18} color={c.mutedForeground} />
          <Text style={[styles.disclaimerText, { color: c.mutedForeground }]}>
            <Text style={{ fontFamily: 'Inter_600SemiBold' }}>This is not a medical diagnosis.</Text>{' '}
            These results reflect responses to tones played on standard consumer hardware and should
            not be used to make any medical or clinical decisions. Only a qualified audiologist using
            calibrated diagnostic equipment can diagnose hearing loss.
          </Text>
        </View>

        {/* Next steps */}
        {!overallNormal && (
          <View style={[styles.nextSteps, { backgroundColor: '#EBF0F8', borderRadius: colors.radius }]}>
            <Text style={[styles.nextTitle, { color: c.primary }]}>Recommended Next Steps</Text>
            {['Book a clinical appointment with one of our audiologists.',
              'Bring these screening results to your appointment.',
              'Avoid prolonged exposure to loud noises in the meantime.'].map((step, i) => (
              <View key={i} style={styles.nextStepRow}>
                <View style={[styles.stepNum, { backgroundColor: c.primary }]}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={[styles.nextStepText, { color: c.foreground }]}>{step}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: c.card,
            borderTopColor: c.border,
            paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 12),
          },
        ]}
      >
        {!overallNormal && (
          <Button label="Book Appointment" fullWidth size="lg" onPress={() => router.push('/booking')} />
        )}
        <Button
          label="Back to Home"
          variant={overallNormal ? 'primary' : 'outline'}
          fullWidth
          onPress={() => router.replace('/(tabs)')}
          style={overallNormal ? {} : { marginTop: 8 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontFamily: 'Inter_400Regular', fontSize: 16 },
  content: { padding: 20, gap: 16 },
  overallCard: { padding: 24, alignItems: 'center', gap: 12 },
  overallTitle: { fontFamily: 'Inter_700Bold', fontSize: 22, textAlign: 'center' },
  overallSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center', lineHeight: 21 },
  earCard: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  earCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  earIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  earTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, flex: 1 },
  outcomeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  outcomeLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  freqGrid: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  freqItem: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14 },
  freqHz: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  freqResponse: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  disclaimerBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14 },
  disclaimerText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, flex: 1 },
  nextSteps: { padding: 16, gap: 12 },
  nextTitle: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  nextStepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepNum: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepNumText: { fontFamily: 'Inter_700Bold', fontSize: 12, color: '#FFFFFF' },
  nextStepText: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, flex: 1 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
