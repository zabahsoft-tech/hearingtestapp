import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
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

export default function HospitalEditScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { hospitals, hospitalUsers, updateHospital, refresh } = useAdmin();

  const hospital = hospitals.find((h) => h.id === id);
  const assignedUsers = hospitalUsers.filter((u) => u.hospitalId === id && u.role !== 'super_admin');

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (hospital) {
      setName(hospital.name);
      setAddress(hospital.address);
      setPhone(hospital.phone || '');
      setEmail(hospital.email || '');
      setWebsite(hospital.website || '');
      setIsActive(hospital.isActive);
    }
  }, [hospital?.id]);

  if (!hospital) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Text style={[styles.notFound, { color: c.mutedForeground }]}>Hospital not found.</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: c.primary }]}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Hospital name is required.');
      return;
    }
    setLoading(true);
    try {
      await updateHospital(id!, {
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        website: website.trim() || undefined,
        isActive,
      });
      Alert.alert('Saved', 'Hospital details updated.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not save changes.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = () => {
    const action = isActive ? 'deactivate' : 'activate';
    Alert.alert(
      `${isActive ? 'Deactivate' : 'Activate'} Hospital`,
      `Are you sure you want to ${action} "${hospital.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: isActive ? 'Deactivate' : 'Activate', onPress: () => setIsActive(!isActive) },
      ],
    );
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
        <Text style={[styles.headerTitle, { color: c.foreground }]} numberOfLines={1}>
          Edit Hospital
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 32 }}>
        {/* Status banner */}
        <View style={[styles.statusBanner, { backgroundColor: isActive ? '#DCFCE7' : '#FDECEA' }]}>
          <Ionicons
            name={isActive ? 'checkmark-circle-outline' : 'pause-circle-outline'}
            size={18}
            color={isActive ? '#16A34A' : '#E53935'}
          />
          <Text style={[styles.statusBannerText, { color: isActive ? '#16A34A' : '#E53935' }]}>
            {isActive ? 'Hospital is Active' : 'Hospital is Inactive'}
          </Text>
          <TouchableOpacity onPress={handleToggleActive}>
            <Text style={[styles.statusBannerAction, { color: isActive ? '#E53935' : '#16A34A' }]}>
              {isActive ? 'Deactivate' : 'Activate'}
            </Text>
          </TouchableOpacity>
        </View>

        <FieldGroup label="Hospital Name *">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            value={name}
            onChangeText={setName}
          />
        </FieldGroup>

        <FieldGroup label="Address *">
          <TextInput
            style={[styles.input, styles.multiline, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            value={address}
            onChangeText={setAddress}
            multiline
            numberOfLines={2}
          />
        </FieldGroup>

        <FieldGroup label="Phone Number">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </FieldGroup>

        <FieldGroup label="Contact Email">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </FieldGroup>

        <FieldGroup label="Website">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            value={website}
            onChangeText={setWebsite}
            autoCapitalize="none"
          />
        </FieldGroup>

        {/* Assigned staff */}
        <View style={{ gap: 10 }}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>
              Assigned Staff ({assignedUsers.length})
            </Text>
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/(admin)/user-create', params: { hospitalId: id } })}
            >
              <Text style={[styles.seeAll, { color: c.primary }]}>+ Add User</Text>
            </TouchableOpacity>
          </View>
          {assignedUsers.length === 0 ? (
            <Text style={[styles.noUsers, { color: c.mutedForeground }]}>
              No staff assigned to this hospital yet.
            </Text>
          ) : (
            assignedUsers.map((u) => (
              <TouchableOpacity
                key={u.id}
                style={[styles.userRow, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() => router.push({ pathname: '/(admin)/user-edit', params: { id: u.id } })}
                activeOpacity={0.75}
              >
                <View style={[styles.userAvatar, { backgroundColor: '#E6F7F5' }]}>
                  <Ionicons name="person-outline" size={16} color="#0D9E8A" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.userName, { color: c.foreground }]}>{u.name}</Text>
                  <Text style={[styles.userEmail, { color: c.mutedForeground }]}>{u.email}</Text>
                </View>
                <RoleBadge role={u.role} />
                <View style={[styles.statusDot, { backgroundColor: u.isActive ? '#10B981' : '#E53935' }]} />
              </TouchableOpacity>
            ))
          )}
        </View>

        <Button
          label="Save Changes"
          loading={loading}
          onPress={handleSave}
          fullWidth
          size="lg"
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: c.mutedForeground }]}>{label}</Text>
      {children}
    </View>
  );
}

function RoleBadge({ role }: { role: string }) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    hospital_admin: { label: 'Admin',         color: '#1A3F6F', bg: '#E8EFF8' },
    audiologist:    { label: 'Audiologist',   color: '#0D9E8A', bg: '#E6F7F5' },
    receptionist:   { label: 'Receptionist', color: '#F59E0B', bg: '#FEF3C7' },
  };
  const style = map[role] ?? { label: role, color: '#6B7A95', bg: '#F0F4F8' };
  return (
    <View style={[styles.roleBadge, { backgroundColor: style.bg }]}>
      <Text style={[styles.roleBadgeText, { color: style.color }]}>{style.label}</Text>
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
  label: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  multiline: { minHeight: 70, textAlignVertical: 'top', paddingTop: 13 },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    padding: 12,
  },
  statusBannerText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, flex: 1 },
  statusBannerAction: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  seeAll: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  noUsers: { fontFamily: 'Inter_400Regular', fontSize: 13, fontStyle: 'italic' },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  userAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  userName: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  userEmail: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  roleBadgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  notFound: { fontFamily: 'Inter_400Regular', fontSize: 15 },
  backLink: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
