import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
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

const ASSIGNABLE_ROLES: { value: UserRole; label: string }[] = [
  { value: 'hospital_admin', label: 'Hospital Admin' },
  { value: 'audiologist',    label: 'Audiologist' },
  { value: 'receptionist',   label: 'Receptionist' },
];

const ROLE_STYLES: Record<string, { color: string; bg: string }> = {
  super_admin:    { color: '#7C3AED', bg: '#EDE9FE' },
  hospital_admin: { color: '#1A3F6F', bg: '#E8EFF8' },
  audiologist:    { color: '#0D9E8A', bg: '#E6F7F5' },
  receptionist:   { color: '#F59E0B', bg: '#FEF3C7' },
};

export default function UserEditScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    hospitalUsers,
    hospitals,
    updateHospitalUser,
    triggerPasswordReset,
    setTempPassword,
    refresh,
  } = useAdmin();

  const user = hospitalUsers.find((u) => u.id === id);
  const hospital = hospitals.find((h) => h.id === user?.hospitalId);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('audiologist');
  const [hospitalId, setHospitalId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Modals
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  const [showTempPassModal, setShowTempPassModal] = useState(false);
  const [tempPass, setTempPass] = useState('');
  const [showTempPass, setShowTempPass] = useState(false);
  const [tempPassLoading, setTempPassLoading] = useState(false);

  const [showHospitalPicker, setShowHospitalPicker] = useState(false);

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setRole(user.role);
      setHospitalId(user.hospitalId);
    }
  }, [user?.id]);

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Text style={[styles.notFound, { color: c.mutedForeground }]}>User not found.</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: c.primary }]}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const activeHospitals = hospitals.filter((h) => h.isActive);
  const assignedHospital = hospitals.find((h) => h.id === hospitalId);
  const rs = ROLE_STYLES[user.role] ?? ROLE_STYLES.hospital_admin;

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Name is required.');
      return;
    }
    setLoading(true);
    try {
      await updateHospitalUser(id!, { name: name.trim(), role, hospitalId });
      Alert.alert('Saved', 'User details updated.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not save changes.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = () => {
    const action = user.isActive ? 'deactivate' : 'activate';
    Alert.alert(
      `${user.isActive ? 'Deactivate' : 'Activate'} Account`,
      `Are you sure you want to ${action} ${user.name}'s account?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: user.isActive ? 'Deactivate' : 'Activate',
          style: user.isActive ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await updateHospitalUser(id!, { isActive: !user.isActive });
              await refresh();
            } catch (e: any) {
              Alert.alert('Error', e?.message);
            }
          },
        },
      ],
    );
  };

  const handleTriggerReset = async () => {
    setResetLoading(true);
    try {
      const token = await triggerPasswordReset(id!);
      setResetToken(token);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not generate reset code.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleSetTempPass = async () => {
    if (!tempPass || tempPass.length < 8) {
      Alert.alert('Too Short', 'Temporary password must be at least 8 characters.');
      return;
    }
    setTempPassLoading(true);
    try {
      await setTempPassword(id!, tempPass);
      setShowTempPassModal(false);
      setTempPass('');
      Alert.alert('Password Set', `${user.name} will be prompted to change their password on next login.`);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not set temporary password.');
    } finally {
      setTempPassLoading(false);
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
          <Ionicons name="arrow-back" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Edit User</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 32 }}
      >
        {/* User profile card */}
        <View style={[styles.profileCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.avatar, { backgroundColor: rs.bg }]}>
            <Text style={[styles.avatarText, { color: rs.color }]}>
              {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.profileName, { color: c.foreground }]}>{user.name}</Text>
            <Text style={[styles.profileEmail, { color: c.mutedForeground }]}>{user.email}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <View style={[styles.roleBadge, { backgroundColor: rs.bg }]}>
              <Text style={[styles.roleBadgeText, { color: rs.color }]}>
                {ASSIGNABLE_ROLES.find((r) => r.value === user.role)?.label ?? user.role}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.statusToggle, { backgroundColor: user.isActive ? '#DCFCE7' : '#FDECEA' }]}
              onPress={handleToggleActive}
            >
              <Text style={[styles.statusToggleText, { color: user.isActive ? '#16A34A' : '#E53935' }]}>
                {user.isActive ? 'Active' : 'Inactive'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {user.requiresPasswordChange ? (
          <View style={[styles.warningBanner, { backgroundColor: '#FEF3C7' }]}>
            <Ionicons name="warning-outline" size={16} color="#D97706" />
            <Text style={[styles.warningText, { color: '#D97706' }]}>
              Password change required on next login
            </Text>
          </View>
        ) : null}

        {/* Name */}
        <FieldGroup label="Full Name">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            value={name}
            onChangeText={setName}
          />
        </FieldGroup>

        {/* Email — read-only for now */}
        <FieldGroup label="Email Address">
          <View style={[styles.input, styles.readonlyInput, { backgroundColor: c.muted, borderColor: c.border }]}>
            <Text style={[styles.readonlyText, { color: c.mutedForeground }]}>{email}</Text>
            <Ionicons name="lock-closed-outline" size={16} color={c.mutedForeground} />
          </View>
        </FieldGroup>

        {/* Role picker */}
        <FieldGroup label="Role">
          <View style={{ gap: 6 }}>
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
                <Text style={[styles.roleLabel, { color: c.foreground }]}>{r.label}</Text>
                <View style={[styles.radioCircle, { borderColor: role === r.value ? c.primary : c.border }]}>
                  {role === r.value ? <View style={[styles.radioDot, { backgroundColor: c.primary }]} /> : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </FieldGroup>

        {/* Hospital assignment */}
        <FieldGroup label="Assigned Hospital">
          <TouchableOpacity
            style={[styles.hospitalPicker, { backgroundColor: c.card, borderColor: c.border }]}
            onPress={() => setShowHospitalPicker(true)}
            activeOpacity={0.75}
          >
            {assignedHospital ? (
              <View style={styles.hospitalPickerContent}>
                <View style={[styles.hospitalIcon, { backgroundColor: '#E8EFF8' }]}>
                  <Ionicons name="business-outline" size={16} color="#1A3F6F" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.hospitalName, { color: c.foreground }]}>{assignedHospital.name}</Text>
                  <Text style={[styles.hospitalAddress, { color: c.mutedForeground }]} numberOfLines={1}>
                    {assignedHospital.address}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={[styles.pickerPlaceholder, { color: c.mutedForeground }]}>
                Select a hospital…
              </Text>
            )}
            <Ionicons name="chevron-down" size={18} color={c.mutedForeground} />
          </TouchableOpacity>
        </FieldGroup>

        {/* Save */}
        <Button label="Save Changes" loading={loading} onPress={handleSave} fullWidth size="lg" />

        {/* Password management section */}
        <View style={[styles.divider, { backgroundColor: c.border }]} />
        <Text style={[styles.sectionTitle, { color: c.foreground }]}>Password Management</Text>

        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: c.card, borderColor: c.border }]}
          onPress={() => setShowResetModal(true)}
          activeOpacity={0.75}
        >
          <View style={[styles.actionIcon, { backgroundColor: '#E8EFF8' }]}>
            <Ionicons name="mail-outline" size={20} color="#1A3F6F" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionTitle, { color: c.foreground }]}>Send Reset Code</Text>
            <Text style={[styles.actionDesc, { color: c.mutedForeground }]}>
              Generate a 6-digit code the user can use to reset their own password
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.mutedForeground} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: c.card, borderColor: c.border }]}
          onPress={() => setShowTempPassModal(true)}
          activeOpacity={0.75}
        >
          <View style={[styles.actionIcon, { backgroundColor: '#FEF3C7' }]}>
            <Ionicons name="key-outline" size={20} color="#D97706" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionTitle, { color: c.foreground }]}>Set Temporary Password</Text>
            <Text style={[styles.actionDesc, { color: c.mutedForeground }]}>
              Set a new password directly — user must change it on next login
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.mutedForeground} />
        </TouchableOpacity>

        {/* Danger zone */}
        <View style={[styles.divider, { backgroundColor: c.border }]} />
        <Text style={[styles.sectionTitle, { color: '#E53935' }]}>Danger Zone</Text>
        <TouchableOpacity
          style={[styles.dangerCard, { borderColor: '#E53935' }]}
          onPress={handleToggleActive}
          activeOpacity={0.75}
        >
          <Ionicons
            name={user.isActive ? 'person-remove-outline' : 'person-add-outline'}
            size={20}
            color="#E53935"
          />
          <Text style={styles.dangerText}>
            {user.isActive ? 'Deactivate Account' : 'Reactivate Account'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Reset code modal */}
      <Modal visible={showResetModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: c.card }]}>
            {resetToken ? (
              <>
                <View style={[styles.modalIconCircle, { backgroundColor: '#E6F7F5' }]}>
                  <Ionicons name="checkmark-circle" size={36} color="#0D9E8A" />
                </View>
                <Text style={[styles.modalTitle, { color: c.foreground }]}>Reset Code Generated</Text>
                <Text style={[styles.modalBody, { color: c.mutedForeground }]}>
                  Share this code with {user.name}. In production this would be emailed automatically.
                </Text>
                <View style={[styles.codeBox, { backgroundColor: c.muted, borderColor: c.border }]}>
                  <Text style={[styles.codeText, { color: c.primary }]}>{resetToken}</Text>
                </View>
                <Text style={[styles.expiry, { color: c.mutedForeground }]}>
                  Expires in 15 minutes
                </Text>
                <Button
                  label="Done"
                  onPress={() => { setShowResetModal(false); setResetToken(null); }}
                  fullWidth
                />
              </>
            ) : (
              <>
                <View style={[styles.modalIconCircle, { backgroundColor: '#E8EFF8' }]}>
                  <Ionicons name="mail-outline" size={36} color="#1A3F6F" />
                </View>
                <Text style={[styles.modalTitle, { color: c.foreground }]}>Send Reset Code</Text>
                <Text style={[styles.modalBody, { color: c.mutedForeground }]}>
                  This will generate a 6-digit reset code for{' '}
                  <Text style={{ fontFamily: 'Inter_600SemiBold', color: c.foreground }}>{user.name}</Text>.
                  Any existing codes will be invalidated.
                </Text>
                <View style={styles.modalButtons}>
                  <Button
                    label="Cancel"
                    variant="outline"
                    onPress={() => setShowResetModal(false)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Generate"
                    loading={resetLoading}
                    onPress={handleTriggerReset}
                    style={{ flex: 1 }}
                  />
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Temp password modal */}
      <Modal visible={showTempPassModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: c.card }]}>
            <View style={[styles.modalIconCircle, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="key-outline" size={36} color="#D97706" />
            </View>
            <Text style={[styles.modalTitle, { color: c.foreground }]}>Set Temporary Password</Text>
            <Text style={[styles.modalBody, { color: c.mutedForeground }]}>
              {user.name} will be required to change this password on their next login.
            </Text>
            <View style={{ width: '100%' }}>
              <View>
                <TextInput
                  style={[styles.input, { backgroundColor: c.muted, borderColor: c.border, color: c.foreground, paddingRight: 50 }]}
                  placeholder="Min. 8 characters"
                  placeholderTextColor={c.mutedForeground}
                  secureTextEntry={!showTempPass}
                  value={tempPass}
                  onChangeText={setTempPass}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowTempPass(!showTempPass)}
                >
                  <Ionicons
                    name={showTempPass ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={c.mutedForeground}
                  />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.modalButtons}>
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => { setShowTempPassModal(false); setTempPass(''); }}
                style={{ flex: 1 }}
              />
              <Button
                label="Set Password"
                loading={tempPassLoading}
                onPress={handleSetTempPass}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Hospital picker modal */}
      <Modal visible={showHospitalPicker} transparent animationType="slide">
        <View style={styles.pickerOverlay}>
          <View style={[styles.pickerSheet, { backgroundColor: c.card }]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: c.foreground }]}>Select Hospital</Text>
              <TouchableOpacity onPress={() => setShowHospitalPicker(false)}>
                <Ionicons name="close" size={22} color={c.foreground} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 400 }}>
              {activeHospitals.map((h) => (
                <TouchableOpacity
                  key={h.id}
                  style={[styles.pickerItem, { borderBottomColor: c.border }]}
                  onPress={() => { setHospitalId(h.id); setShowHospitalPicker(false); }}
                  activeOpacity={0.75}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pickerItemTitle, { color: c.foreground }]}>{h.name}</Text>
                    <Text style={[styles.pickerItemSub, { color: c.mutedForeground }]} numberOfLines={1}>
                      {h.address}
                    </Text>
                  </View>
                  {hospitalId === h.id ? (
                    <Ionicons name="checkmark-circle" size={20} color={c.primary} />
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  profileName: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  profileEmail: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  roleBadgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  statusToggle: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  statusToggleText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 8,
    padding: 10,
  },
  warningText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  readonlyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
  },
  readonlyText: { fontFamily: 'Inter_400Regular', fontSize: 15 },
  eyeBtn: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  roleOption: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, padding: 12, gap: 12 },
  roleLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14, flex: 1 },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  hospitalPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  hospitalPickerContent: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  hospitalIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  hospitalName: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  hospitalAddress: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  pickerPlaceholder: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15 },
  divider: { height: 1, marginVertical: 4 },
  sectionTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  actionIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actionTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  actionDesc: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2, lineHeight: 18 },
  dangerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  dangerText: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#E53935' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    gap: 14,
  },
  modalIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' },
  modalBody: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  codeBox: { borderWidth: 1.5, borderRadius: 12, paddingVertical: 16, paddingHorizontal: 32, alignItems: 'center' },
  codeText: { fontFamily: 'Inter_700Bold', fontSize: 32, letterSpacing: 6 },
  expiry: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: -6 },
  modalButtons: { flexDirection: 'row', gap: 10, width: '100%' },
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  pickerSheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 32 },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 12,
  },
  pickerTitle: { fontFamily: 'Inter_700Bold', fontSize: 17 },
  pickerItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, gap: 12 },
  pickerItemTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  pickerItemSub: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  notFound: { fontFamily: 'Inter_400Regular', fontSize: 15 },
  backLink: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
