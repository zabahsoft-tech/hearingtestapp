import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useScreening } from '@/context/ScreeningContext';
import { SafetyNotice } from '@/components/ui/SafetyNotice';
import { Button } from '@/components/ui/Button';
import { Audiogram, AudiogramTable, ThresholdBarChart } from '@/components/ui/Audiogram';
import type { ScreeningSession, EarOutcome } from '@/types/models';
import colors from '@/constants/colors';

// ── Per-ear outcome card ──────────────────────────────────────────────────────

function EarOutcomeChip({ ear, outcome }: { ear: 'left' | 'right'; outcome: EarOutcome }) {
  const c = useColors();
  const cfg = {
    normal: { icon: 'checkmark-circle' as const, color: '#10B981', bg: '#D1FAE5', label: 'Normal Range' },
    'possible-loss': { icon: 'alert-circle' as const, color: '#F59E0B', bg: '#FEF3C7', label: 'Review Suggested' },
    refer: { icon: 'close-circle' as const, color: '#EF4444', bg: '#FEE2E2', label: 'Refer for Clinical Test' },
  }[outcome];

  return (
    <View style={[styles.earChip, { backgroundColor: cfg.bg, borderRadius: colors.radius }]}>
      <View style={[styles.earChipIcon, { backgroundColor: ear === 'left' ? '#EBF0F8' : '#E6F7F5' }]}>
        <Ionicons name="ear-outline" size={18} color={ear === 'left' ? c.primary : c.secondary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.earChipTitle, { color: cfg.color }]}>
          {ear.charAt(0).toUpperCase() + ear.slice(1)} Ear
        </Text>
        <View style={styles.earChipOutcomeRow}>
          <Ionicons name={cfg.icon} size={13} color={cfg.color} />
          <Text style={[styles.earChipOutcome, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>
    </View>
  );
}

// ── Results screen ────────────────────────────────────────────────────────────

export default function ScreeningResultsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { sessionId } = useLocalSearchParams<{ sessionId?: string }>();
  const { sessions, loadSessions, isLoading } = useScreening();
  const [session, setSession] = useState<ScreeningSession | null>(null);

  // Load sessions from storage if not already in memory
  useEffect(() => {
    if (sessions.length === 0) {
      loadSessions();
    }
  }, []);

  useEffect(() => {
    if (sessions.length === 0) return;
    // Prefer the session that was just completed (by id), fallback to newest
    const found = sessionId
      ? sessions.find((s) => s.id === sessionId) ?? sessions[0]
      : sessions[0];
    setSession(found ?? null);
  }, [sessions, sessionId]);

  if (isLoading || (!session && sessions.length === 0)) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator size="large" color="#1A3F6F" />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Ionicons name="bar-chart-outline" size={48} color={c.mutedForeground} />
        <Text style={[styles.loadingText, { color: c.mutedForeground }]}>No results found.</Text>
        <TouchableOpacity onPress={() => router.replace('/(tabs)')} style={{ marginTop: 8 }}>
          <Text style={{ color: '#1A3F6F', fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>
            Back to Home
          </Text>
        </TouchableOpacity>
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
        {/* ── Overall hero ───────────────────────────────────────────────── */}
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
            size={44}
            color={overallNormal ? '#10B981' : '#F59E0B'}
          />
          <Text style={[styles.overallTitle, { color: overallNormal ? '#065F46' : '#92400E' }]}>
            {overallNormal ? 'Screening Normal' : 'Review Recommended'}
          </Text>
          <Text style={[styles.overallSubtitle, { color: overallNormal ? '#065F46' : '#92400E' }]}>
            {overallNormal
              ? 'Your responses were within the expected range for a preliminary screening.'
              : 'Some frequencies showed elevated thresholds. A clinical appointment is recommended.'}
          </Text>
        </View>

        <SafetyNotice />

        {/* ── Per-ear outcome chips ──────────────────────────────────────── */}
        <View style={styles.earChipsRow}>
          <EarOutcomeChip ear="left" outcome={session.leftEarOutcome} />
          <EarOutcomeChip ear="right" outcome={session.rightEarOutcome} />
        </View>

        {/* ── Bar chart (primary visual) ─────────────────────────────────── */}
        <View style={[styles.sectionCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>Threshold by Frequency</Text>
          <Text style={[styles.sectionSubtitle, { color: c.mutedForeground }]}>
            Shorter bar = lower threshold = better hearing. Bar colour shows severity grade.
          </Text>
          <View style={{ marginTop: 4 }}>
            <ThresholdBarChart results={session.results} />
          </View>
        </View>

        {/* ── Audiogram (clinical view) ──────────────────────────────────── */}
        <View style={[styles.sectionCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>Audiogram</Text>
          <Text style={[styles.sectionSubtitle, { color: c.mutedForeground }]}>
            Standard clinical chart — ○ left ear, × right ear. Top = better hearing.
          </Text>
          <View style={{ marginTop: 8 }}>
            <Audiogram results={session.results} />
          </View>
        </View>

        {/* ── Per-Hz dB table ────────────────────────────────────────────── */}
        <View style={[styles.sectionCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>Threshold by Frequency</Text>
          <Text style={[styles.sectionSubtitle, { color: c.mutedForeground }]}>
            Estimated hearing level (dB HL) at each tested frequency
          </Text>
          <AudiogramTable results={session.results} />
        </View>

        {/* ── dB scale reference ────────────────────────────────────────── */}
        <View style={[styles.scaleCard, { backgroundColor: c.muted, borderRadius: colors.radius }]}>
          <Text style={[styles.scaleTitle, { color: c.mutedForeground }]}>dB HL Reference</Text>
          <View style={styles.scaleRows}>
            {[
              { range: '–10 – 25 dB', label: 'Normal', color: '#10B981' },
              { range: '26 – 40 dB',  label: 'Mild loss', color: '#F59E0B' },
              { range: '41 – 55 dB',  label: 'Moderate loss', color: '#F97316' },
              { range: '56 – 70 dB',  label: 'Moderately severe', color: '#EF4444' },
              { range: '71 – 90 dB',  label: 'Severe loss', color: '#DC2626' },
              { range: '> 90 dB',     label: 'Profound loss', color: '#991B1B' },
            ].map(({ range, label, color }) => (
              <View key={range} style={styles.scaleRow}>
                <View style={[styles.scaleDot, { backgroundColor: color }]} />
                <Text style={[styles.scaleRange, { color: c.mutedForeground }]}>{range}</Text>
                <Text style={[styles.scaleLabel, { color: c.foreground }]}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Disclaimer ────────────────────────────────────────────────── */}
        <View style={[styles.disclaimerBox, { backgroundColor: c.muted, borderRadius: colors.radius }]}>
          <Ionicons name="medical-outline" size={16} color={c.mutedForeground} />
          <Text style={[styles.disclaimerText, { color: c.mutedForeground }]}>
            <Text style={{ fontFamily: 'Inter_600SemiBold' }}>Not a medical diagnosis.</Text>{' '}
            Thresholds shown are estimates based on consumer hardware — not calibrated audiological equipment.
            Only a qualified audiologist can diagnose hearing loss.
          </Text>
        </View>

        {/* ── Next steps ────────────────────────────────────────────────── */}
        {!overallNormal && (
          <View style={[styles.nextSteps, { backgroundColor: '#EBF0F8', borderRadius: colors.radius }]}>
            <Text style={[styles.nextTitle, { color: c.primary }]}>Recommended Next Steps</Text>
            {[
              'Book a clinical appointment with one of our audiologists.',
              'Bring this screening report to your appointment.',
              'Avoid prolonged exposure to loud noise in the meantime.',
            ].map((step, i) => (
              <View key={i} style={styles.nextRow}>
                <View style={[styles.stepNum, { backgroundColor: c.primary }]}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={[styles.nextText, { color: c.foreground }]}>{step}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* ── Footer CTA ───────────────────────────────────────────────────── */}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontFamily: 'Inter_400Regular', fontSize: 16 },
  content: { padding: 16, gap: 14 },

  overallCard: { padding: 22, alignItems: 'center', gap: 10 },
  overallTitle: { fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' },
  overallSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center', lineHeight: 20 },

  earChipsRow: { flexDirection: 'row', gap: 10 },
  earChip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  earChipIcon: { width: 36, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  earChipTitle: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  earChipOutcomeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  earChipOutcome: { fontFamily: 'Inter_500Medium', fontSize: 11 },

  sectionCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 16,
    overflow: 'hidden',
  },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  sectionSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2, lineHeight: 17 },

  scaleCard: { padding: 14, gap: 4 },
  scaleTitle: { fontFamily: 'Inter_700Bold', fontSize: 12, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  scaleRows: { gap: 6 },
  scaleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  scaleDot: { width: 10, height: 10, borderRadius: 5 },
  scaleRange: { fontFamily: 'Inter_400Regular', fontSize: 12, width: 100 },
  scaleLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12, flex: 1 },

  disclaimerBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 14 },
  disclaimerText: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, flex: 1 },

  nextSteps: { padding: 16, gap: 10 },
  nextTitle: { fontFamily: 'Inter_700Bold', fontSize: 15 },
  nextRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepNum: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepNumText: { fontFamily: 'Inter_700Bold', fontSize: 11, color: '#FFFFFF' },
  nextText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, flex: 1 },

  footer: { padding: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
