import React, { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import colors from '@/constants/colors';

function SettingRow({
  icon,
  label,
  value,
  onPress,
  right,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <TouchableOpacity
      style={[styles.settingRow, { borderBottomColor: c.border }]}
      onPress={onPress}
      disabled={!onPress && !right}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.settingIconWrap, { backgroundColor: c.muted }]}>
        <Ionicons name={icon} size={18} color={c.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.settingLabel, { color: c.foreground }]}>{label}</Text>
        {value ? <Text style={[styles.settingValue, { color: c.mutedForeground }]}>{value}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={16} color={c.mutedForeground} /> : null)}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, signOut, updatePatient } = useAuth();
  const patient = user?.patient;

  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [firstName, setFirstName] = useState(patient?.firstName ?? '');
  const [lastName, setLastName] = useState(patient?.lastName ?? '');
  const [savingName, setSavingName] = useState(false);

  const initials = `${patient?.firstName?.[0] ?? ''}${patient?.lastName?.[0] ?? ''}`.toUpperCase();

  const saveName = async () => {
    setSavingName(true);
    await updatePatient({ firstName, lastName });
    setSavingName(false);
    setEditingName(false);
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)');
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 100 + (Platform.OS === 'web' ? 34 : 0) }}
    >
      {/* Header */}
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
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Profile</Text>
      </View>

      {/* Avatar + name */}
      <View style={[styles.avatarSection, { backgroundColor: c.card, borderBottomColor: c.border }]}>
        <View style={[styles.avatar, { backgroundColor: c.primary }]}>
          <Text style={styles.initials}>{initials || '?'}</Text>
        </View>
        {editingName ? (
          <View style={styles.nameEdit}>
            <View style={styles.nameRow}>
              <TextInput
                style={[styles.nameInput, { borderColor: c.border, color: c.foreground, backgroundColor: c.muted }]}
                value={firstName}
                onChangeText={setFirstName}
                placeholder="First"
                placeholderTextColor={c.mutedForeground}
              />
              <TextInput
                style={[styles.nameInput, { borderColor: c.border, color: c.foreground, backgroundColor: c.muted }]}
                value={lastName}
                onChangeText={setLastName}
                placeholder="Last"
                placeholderTextColor={c.mutedForeground}
              />
            </View>
            <Button label="Save" loading={savingName} onPress={saveName} size="sm" />
          </View>
        ) : (
          <View style={styles.nameDisplay}>
            <Text style={[styles.patientName, { color: c.foreground }]}>
              {patient?.firstName} {patient?.lastName}
            </Text>
            <Text style={[styles.patientEmail, { color: c.mutedForeground }]}>{user?.email}</Text>
            <TouchableOpacity onPress={() => setEditingName(true)}>
              <Text style={[styles.editLink, { color: c.secondary }]}>Edit name</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Personal info */}
      <View style={[styles.section, { backgroundColor: c.card }]}>
        <Text style={[styles.sectionTitle, { color: c.mutedForeground }]}>Personal Information</Text>
        <SettingRow icon="call-outline" label="Phone" value={patient?.phone || 'Not set'} />
        <SettingRow
          icon="calendar-outline"
          label="Date of Birth"
          value={patient?.dateOfBirth || 'Not set'}
        />
        <SettingRow
          icon="person-outline"
          label="Gender"
          value={
            patient?.gender === 'prefer-not-to-say'
              ? 'Prefer not to say'
              : patient?.gender
              ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)
              : 'Not set'
          }
        />
        <SettingRow
          icon="shield-outline"
          label="Patient ID"
          value={patient?.id?.slice(0, 12) + '...'}
        />
      </View>

      {/* Privacy & notifications */}
      <View style={[styles.section, { backgroundColor: c.card }]}>
        <Text style={[styles.sectionTitle, { color: c.mutedForeground }]}>Privacy &amp; Notifications</Text>
        <SettingRow
          icon="notifications-outline"
          label="Appointment Reminders"
          right={
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: c.border, true: c.secondary }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <SettingRow
          icon="analytics-outline"
          label="Anonymous Analytics"
          right={
            <Switch
              value={analyticsEnabled}
              onValueChange={setAnalyticsEnabled}
              trackColor={{ false: c.border, true: c.secondary }}
              thumbColor="#FFFFFF"
            />
          }
        />
        <SettingRow icon="document-text-outline" label="Privacy Policy" onPress={() => {}} />
        <SettingRow icon="lock-closed-outline" label="Terms of Service" onPress={() => {}} />
      </View>

      {/* Medical disclaimer */}
      <View style={[styles.section, { backgroundColor: c.card }]}>
        <Text style={[styles.sectionTitle, { color: c.mutedForeground }]}>Medical Disclaimer</Text>
        <View style={{ padding: 16 }}>
          <Text style={[styles.disclaimerText, { color: c.mutedForeground }]}>
            The HearCare app provides preliminary hearing screening tools for informational
            purposes only. The in-app screening test uses standard device hardware and is{' '}
            <Text style={{ fontFamily: 'Inter_600SemiBold' }}>not a medical diagnostic tool</Text>.
            Always consult a qualified audiologist for a clinical diagnosis.
          </Text>
        </View>
      </View>

      {/* Sign out */}
      <View style={{ padding: 20 }}>
        <Button
          label="Sign Out"
          variant="outline"
          fullWidth
          onPress={handleSignOut}
        />
        <Text style={[styles.appVersion, { color: c.mutedForeground }]}>
          HearCare v1.0.0 · © 2026 HearCare Audiology
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontFamily: 'Inter_700Bold', fontSize: 24 },
  avatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontFamily: 'Inter_700Bold', fontSize: 24, color: '#FFFFFF' },
  nameDisplay: { flex: 1, gap: 2 },
  patientName: { fontFamily: 'Inter_700Bold', fontSize: 20 },
  patientEmail: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  editLink: { fontFamily: 'Inter_500Medium', fontSize: 13, marginTop: 4 },
  nameEdit: { flex: 1, gap: 10 },
  nameRow: { flexDirection: 'row', gap: 8 },
  nameInput: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  section: {
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: { fontFamily: 'Inter_500Medium', fontSize: 15 },
  settingValue: { fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 1 },
  disclaimerText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20 },
  appVersion: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 16,
  },
});
