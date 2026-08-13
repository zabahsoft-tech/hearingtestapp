import React, { useEffect } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { useAppointments } from '@/context/AppointmentContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import colors from '@/constants/colors';

interface QuickActionItem {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  description: string;
  color: string;
  bg: string;
  onPress: () => void;
}

function QuickActionCard({ item }: { item: QuickActionItem }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.actionCard, { opacity: pressed ? 0.85 : 1, borderRadius: colors.radius }]}
      onPress={item.onPress}
      testID={`quick-action-${item.id}`}
    >
      <View style={[styles.actionIcon, { backgroundColor: item.bg }]}>
        <Ionicons name={item.icon} size={28} color={item.color} />
      </View>
      <Text style={styles.actionLabel}>{item.label}</Text>
      <Text style={styles.actionDesc}>{item.description}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { appointments } = useAppointments();

  const firstName = user?.patient?.firstName ?? 'Patient';
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const upcoming = appointments.filter(
    (a) => a.status === 'upcoming' && new Date(a.date) >= now,
  );
  const nextAppt = upcoming.sort((a, b) => a.date.localeCompare(b.date))[0];

  const QUICK_ACTIONS: QuickActionItem[] = [
    {
      id: 'book',
      icon: 'calendar-outline',
      label: 'Book Appointment',
      description: 'Schedule with a specialist',
      color: '#1A3F6F',
      bg: '#EBF0F8',
      onPress: () => router.push('/booking'),
    },
    {
      id: 'screening',
      icon: 'ear-outline',
      label: 'Hearing Screening',
      description: 'Preliminary check',
      color: '#0D9E8A',
      bg: '#E6F7F5',
      onPress: () => router.push('/screening'),
    },
    {
      id: 'appointments',
      icon: 'clipboard-outline',
      label: 'My Appointments',
      description: 'View upcoming & past',
      color: '#7C3AED',
      bg: '#EDE9FE',
      onPress: () => router.push('/(tabs)/appointments'),
    },
    {
      id: 'results',
      icon: 'bar-chart-outline',
      label: 'My Results',
      description: 'Screening history',
      color: '#D97706',
      bg: '#FEF3C7',
      onPress: () => router.push('/(tabs)/results'),
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
    >
      {/* Hero header */}
      <LinearGradient
        colors={['#1A3F6F', '#0D2B52']}
        style={[
          styles.hero,
          { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16) },
        ]}
      >
        <View style={styles.heroContent}>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.heroName}>{firstName}</Text>
          <Text style={styles.heroSub}>How are you hearing today?</Text>
        </View>
        <Pressable
          style={styles.contactBtn}
          onPress={() => router.push('/hospital')}
        >
          <Ionicons name="call-outline" size={20} color="#FFFFFF" />
        </Pressable>
      </LinearGradient>

      <View style={styles.content}>
        {/* Next appointment card */}
        {nextAppt && (
          <View style={[styles.section]}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>Next Appointment</Text>
            <Pressable
              style={[styles.apptCard, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}
              onPress={() => router.push('/(tabs)/appointments')}
            >
              <View style={styles.apptCardLeft}>
                <View style={[styles.apptDateBox, { backgroundColor: '#EBF0F8' }]}>
                  <Text style={[styles.apptDay, { color: c.primary }]}>
                    {new Date(nextAppt.date).toLocaleDateString('en-US', { day: '2-digit' })}
                  </Text>
                  <Text style={[styles.apptMonth, { color: c.primary }]}>
                    {new Date(nextAppt.date).toLocaleDateString('en-US', { month: 'short' })}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.apptService, { color: c.foreground }]} numberOfLines={1}>
                    {nextAppt.serviceName}
                  </Text>
                  <Text style={[styles.apptAud, { color: c.mutedForeground }]} numberOfLines={1}>
                    {nextAppt.audiologistName}
                  </Text>
                  <Text style={[styles.apptTime, { color: c.secondary }]}>{nextAppt.time}</Text>
                </View>
              </View>
              <StatusBadge status={nextAppt.status} />
            </Pressable>
          </View>
        )}

        {/* Quick actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>Quick Actions</Text>
          <View style={styles.actionGrid}>
            {QUICK_ACTIONS.map((item) => (
              <Pressable
                key={item.id}
                style={({ pressed }) => [
                  styles.actionCard,
                  {
                    backgroundColor: c.card,
                    borderColor: c.border,
                    borderRadius: colors.radius,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
                onPress={item.onPress}
                testID={`quick-action-${item.id}`}
              >
                <View style={[styles.actionIcon, { backgroundColor: item.bg, borderRadius: colors.radius - 2 }]}>
                  <Ionicons name={item.icon} size={26} color={item.color} />
                </View>
                <Text style={[styles.actionLabel, { color: c.foreground }]}>{item.label}</Text>
                <Text style={[styles.actionDesc, { color: c.mutedForeground }]}>{item.description}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Hospital contact */}
        <View style={styles.section}>
          <Pressable
            style={[styles.hospitalCard, { backgroundColor: '#EBF0F8', borderRadius: colors.radius }]}
            onPress={() => router.push('/hospital')}
          >
            <View style={styles.hospitalLeft}>
              <Ionicons name="business-outline" size={22} color={c.primary} />
              <View>
                <Text style={[styles.hospitalName, { color: c.foreground }]}>HearCare Audiology</Text>
                <Text style={[styles.hospitalSub, { color: c.mutedForeground }]}>
                  Contact &amp; directions
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.mutedForeground} />
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 24, paddingBottom: 28 },
  heroContent: { gap: 2 },
  greeting: { fontFamily: 'Inter_400Regular', fontSize: 16, color: 'rgba(255,255,255,0.75)' },
  heroName: { fontFamily: 'Inter_700Bold', fontSize: 28, color: '#FFFFFF' },
  heroSub: { fontFamily: 'Inter_400Regular', fontSize: 14, color: 'rgba(255,255,255,0.65)', marginTop: 4 },
  contactBtn: {
    position: 'absolute',
    right: 24,
    bottom: 28,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 20, gap: 24, paddingBottom: 100 },
  section: { gap: 12 },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  apptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  apptCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  apptDateBox: {
    width: 50,
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apptDay: { fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 22 },
  apptMonth: { fontFamily: 'Inter_500Medium', fontSize: 11, letterSpacing: 0.5 },
  apptService: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  apptAud: { fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 2 },
  apptTime: { fontFamily: 'Inter_600SemiBold', fontSize: 13, marginTop: 2 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  actionCard: {
    width: '47%',
    padding: 16,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  actionIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  actionDesc: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16 },
  hospitalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  hospitalLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hospitalName: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  hospitalSub: { fontFamily: 'Inter_400Regular', fontSize: 13 },
});
