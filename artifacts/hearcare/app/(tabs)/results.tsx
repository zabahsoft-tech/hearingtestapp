import React, { useEffect } from 'react';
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
import { useScreening } from '@/context/ScreeningContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SafetyNotice } from '@/components/ui/SafetyNotice';
import colors from '@/constants/colors';
import type { ScreeningSession, EarOutcome } from '@/types/models';

function earOutcomeIcon(outcome: EarOutcome): { name: React.ComponentProps<typeof Ionicons>['name']; color: string } {
  if (outcome === 'normal') return { name: 'checkmark-circle', color: '#10B981' };
  if (outcome === 'possible-loss') return { name: 'alert-circle', color: '#F59E0B' };
  return { name: 'close-circle', color: '#EF4444' };
}

function SessionCard({ session }: { session: ScreeningSession }) {
  const c = useColors();
  const date = new Date(session.date);
  const leftIcon = earOutcomeIcon(session.leftEarOutcome);
  const rightIcon = earOutcomeIcon(session.rightEarOutcome);

  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={[styles.cardDate, { color: c.foreground }]}>
            {date.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
          <Text style={[styles.cardTime, { color: c.mutedForeground }]}>
            {date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} · {session.durationSeconds}s duration
          </Text>
        </View>
        <StatusBadge
          status={session.overallRecommendation === 'normal' ? 'normal' : 'possible-loss'}
        />
      </View>

      <View style={[styles.earResults, { borderTopColor: c.border }]}>
        <View style={styles.earItem}>
          <Ionicons name={leftIcon.name} size={20} color={leftIcon.color} />
          <Text style={[styles.earLabel, { color: c.mutedForeground }]}>Left ear</Text>
          <Text style={[styles.earOutcome, { color: c.foreground }]}>
            {session.leftEarOutcome === 'normal'
              ? 'Normal'
              : session.leftEarOutcome === 'possible-loss'
              ? 'Review suggested'
              : 'Refer for testing'}
          </Text>
        </View>
        <View style={[styles.earDivider, { backgroundColor: c.border }]} />
        <View style={styles.earItem}>
          <Ionicons name={rightIcon.name} size={20} color={rightIcon.color} />
          <Text style={[styles.earLabel, { color: c.mutedForeground }]}>Right ear</Text>
          <Text style={[styles.earOutcome, { color: c.foreground }]}>
            {session.rightEarOutcome === 'normal'
              ? 'Normal'
              : session.rightEarOutcome === 'possible-loss'
              ? 'Review suggested'
              : 'Refer for testing'}
          </Text>
        </View>
      </View>

      {session.overallRecommendation === 'recommend-appointment' && (
        <TouchableOpacity
          style={[styles.apptCta, { backgroundColor: '#EBF0F8', borderRadius: 8 }]}
          onPress={() => router.push('/booking')}
        >
          <Ionicons name="calendar-outline" size={16} color="#1A3F6F" />
          <Text style={[styles.apptCtaText, { color: '#1A3F6F' }]}>
            Book a clinical appointment
          </Text>
          <Ionicons name="chevron-forward" size={14} color="#1A3F6F" />
        </TouchableOpacity>
      )}

      <Text style={[styles.disclaimer, { color: c.mutedForeground }]}>
        {session.disclaimer}
      </Text>
    </View>
  );
}

export default function ResultsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { sessions, loadSessions, isLoading } = useScreening();

  useEffect(() => {
    loadSessions();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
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
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Screening Results</Text>
      </View>

      {isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={c.primary} />
        </View>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <SessionCard session={item} />}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20) + 60 },
          ]}
          ListHeaderComponent={
            sessions.length > 0 ? (
              <View style={{ marginBottom: 12 }}>
                <SafetyNotice compact />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="bar-chart-outline" size={48} color={c.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: c.foreground }]}>No screenings yet</Text>
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                Complete a hearing screening to see your preliminary results here.
              </Text>
              <Button
                label="Start Screening"
                onPress={() => router.push('/screening')}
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
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontFamily: 'Inter_700Bold', fontSize: 24 },
  listContent: { padding: 16, gap: 16 },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardDate: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  cardTime: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  earResults: {
    flexDirection: 'row',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 16,
  },
  earItem: { flex: 1, alignItems: 'center', gap: 4 },
  earDivider: { width: 1 },
  earLabel: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  earOutcome: { fontFamily: 'Inter_600SemiBold', fontSize: 13, textAlign: 'center' },
  apptCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
  apptCtaText: { fontFamily: 'Inter_500Medium', fontSize: 13, flex: 1 },
  disclaimer: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40, gap: 8 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 18, marginTop: 8 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center', lineHeight: 20 },
});

