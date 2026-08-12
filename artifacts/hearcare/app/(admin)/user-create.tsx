import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAdmin } from '@/context/AdminContext';
import { Button } from '@/components/ui/Button';
import type { UserRole } from '@/types/models';

const ASSIGNABLE_ROLES: { value: UserRole; label: string; desc: string }[] = [
  { value: 'hospital_admin', label: 'Hospital Admin', desc: 'Manages all data for their hospital' },
  { value: 'audiologist',    label: 'Audiologist',   desc: 'Conducts hearing tests and consultations' },
  { value: 'receptionist',  label: 'Receptionist',  desc: 'Manages appointments and front-desk tasks' },
];

export default function UserCreateScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { hospitalId: preselectedHospitalId } = useLocalSearchParams<{ hospitalId?: string }>();
  const { hospitals, createHospitalUser, refresh } = useAdmin();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('audiologist');
  const [hospitalId, setHospitalId] = useState<string | null>(preselectedHospitalId ?? null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (preselectedHospitalId) setHospitalId(preselectedHospitalId);
  }, [preselectedHospitalId]);

  const activeHospitals = hospitals.filter((h) => h.isActive);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Full name is required.');
      return;
    }
    if (!email.trim()) {
      Alert.alert('Required', 'Email address is required.');
      return;
    }
    if (!password || password.length < 8) {
      Alert.alert('Too Short', 'Password must be at least 8 characters.');
      return;
    }
    if (!hospitalId) {
      Alert.alert('Required', 'Please assign this user to a hospital.');
      return;
    }
    setLoading(true);
    try {
      await createHospitalUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        hospitalId,
      });
      Alert.alert(
        'User Created',
        `${name.trim()} has been created. They will be prompted to change their password on first login.`,
        [{ text: 'OK', onPress: () => router.back() }],
      );
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not create user.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 16), backgroundColor: c.card, borderBottomColor: c.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="close" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>New Staff User</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: insets.bottom + 32 }}
      >
        {/* Info banner */}
        <View style={[styles.infoBanner, { backgroundColor: '#E8EFF8' }]}>
          <Ionicons name="information-circle-outline" size={18} color="#1A3F6F" />
          <Text style={[styles.infoText, { color: '#1A3F6F' }]}>
            The user will be asked to change their password on first login.
          </Text>
        </View>

        {/* Name */}
        <FieldGroup label="Full Name *">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            placeholder="e.g. Dr. Sarah Mitchell"
            placeholderTextColor={c.mutedForeground}
            value={name}
            onChangeText={setName}
          />
        </FieldGroup>

        {/* Email */}
        <FieldGroup label="Email Address *">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            placeholder="user@hospital.com"
            placeholderTextColor={c.mutedForeground}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </FieldGroup>

        {/* Temporary password */}
        <FieldGroup label="Temporary Password *">
          <View>
            <TextInput
              style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground, paddingRight: 50 }]}
              placeholder="Min. 8 characters"
              placeholderTextColor={c.mutedForeground}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={c.mutedForeground}
              />
            </TouchableOpacity>
          </View>
        </FieldGroup>

        {/* Role */}
        <FieldGroup label="Role *">
          <View style={{ gap: 8 }}>
            {ASSIGNABLE_ROLES.map((r) => (
              <TouchableOpacity
                key={r.value}
                style={[
                  styles.roleOption,
                  {
                    backgroundColor: c.card,
                    borderColor: role === r.value ? c.primary : c.border,
                    borderWidth: role === r.value ? 2 : 1,
                  },
                ]}
                onPress={() => setRole(r.value)}
                activeOpacity={0.75}
              >
                <View style={styles.roleLeft}>
                  <Text style={[styles.roleLabel, { color: c.foreground }]}>{r.label}</Text>
                  <Text style={[styles.roleDesc, { color: c.mutedForeground }]}>{r.desc}</Text>
                </View>
                <View
                  style={[
                    styles.radioCircle,
                    { borderColor: role === r.value ? c.primary : c.border },
                  ]}
                >
                  {role === r.value ? (
                    <View style={[styles.radioDot, { backgroundColor: c.primary }]} />
                  ) : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </FieldGroup>

        {/* Hospital */}
        <FieldGroup label="Assign to Hospital *">
          {activeHospitals.length === 0 ? (
            <View style={[styles.noHospital, { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }]}>
              <Ionicons name="warning-outline" size={16} color="#D97706" />
              <Text style={[styles.noHospitalText, { color: '#D97706' }]}>
                No active hospitals yet. Create a hospital first.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              {activeHospitals.map((h) => (
                <TouchableOpacity
                  key={h.id}
                  style={[
                    styles.hospitalOption,
                    {
                      backgroundColor: c.card,
                      borderColor: hospitalId === h.id ? c.primary : c.border,
                      borderWidth: hospitalId === h.id ? 2 : 1,
                    },
                  ]}
                  onPress={() => setHospitalId(h.id)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.hospitalIcon, { backgroundColor: '#E8EFF8' }]}>
                    <Ionicons name="business-outline" size={16} color="#1A3F6F" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.hospitalName, { color: c.foreground }]}>{h.name}</Text>
                    <Text style={[styles.hospitalAddress, { color: c.mutedForeground }]} numberOfLines={1}>
                      {h.address}
                    </Text>
                  </View>
                  <View
                    style={[styles.radioCircle, { borderColor: hospitalId === h.id ? c.primary : c.border }]}
                  >
                    {hospitalId === h.id ? (
                      <View style={[styles.radioDot, { backgroundColor: c.primary }]} />
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </FieldGroup>

        <Button
          label="Create User"
          loading={loading}
          onPress={handleCreate}
          fullWidth
          size="lg"
          style={{ marginTop: 4 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.label, { color: c.mutedForeground }]}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 17 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 10,
    padding: 12,
  },
  infoText: { fontFamily: 'Inter_400Regular', fontSize: 13, flex: 1, lineHeight: 20 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  eyeBtn: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  roleOption: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, gap: 12 },
  roleLeft: { flex: 1 },
  roleLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  roleDesc: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  hospitalOption: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 12, gap: 10 },
  hospitalIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  hospitalName: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  hospitalAddress: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 1 },
  noHospital: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  noHospitalText: { fontFamily: 'Inter_500Medium', fontSize: 13, flex: 1 },
});
