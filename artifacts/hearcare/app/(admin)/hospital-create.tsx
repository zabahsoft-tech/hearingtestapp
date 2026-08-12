import React, { useState } from 'react';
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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAdmin } from '@/context/AdminContext';
import { Button } from '@/components/ui/Button';

export default function HospitalCreateScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { createHospital } = useAdmin();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Hospital name is required.');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Required', 'Address is required.');
      return;
    }
    setLoading(true);
    try {
      await createHospital({
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        website: website.trim() || undefined,
        isActive,
      });
      Alert.alert('Success', `"${name.trim()}" has been created.`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not create hospital.');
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
        <Text style={[styles.headerTitle, { color: c.foreground }]}>New Hospital</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 32 }}>
        {/* Name */}
        <FieldGroup label="Hospital Name *">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            placeholder="e.g. City General Hospital"
            placeholderTextColor={c.mutedForeground}
            value={name}
            onChangeText={setName}
          />
        </FieldGroup>

        {/* Address */}
        <FieldGroup label="Address *">
          <TextInput
            style={[styles.input, styles.multiline, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            placeholder="Full address including city and postcode"
            placeholderTextColor={c.mutedForeground}
            value={address}
            onChangeText={setAddress}
            multiline
            numberOfLines={2}
          />
        </FieldGroup>

        {/* Phone */}
        <FieldGroup label="Phone Number">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            placeholder="+1 (555) 000-0000"
            placeholderTextColor={c.mutedForeground}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </FieldGroup>

        {/* Email */}
        <FieldGroup label="Contact Email">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            placeholder="info@hospital.com"
            placeholderTextColor={c.mutedForeground}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </FieldGroup>

        {/* Website */}
        <FieldGroup label="Website">
          <TextInput
            style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            placeholder="https://www.hospital.com"
            placeholderTextColor={c.mutedForeground}
            value={website}
            onChangeText={setWebsite}
            autoCapitalize="none"
          />
        </FieldGroup>

        {/* Active status */}
        <View style={[styles.switchRow, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.switchLabel, { color: c.foreground }]}>Active</Text>
            <Text style={[styles.switchSub, { color: c.mutedForeground }]}>
              Inactive hospitals are hidden from staff
            </Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={setIsActive}
            trackColor={{ true: c.primary }}
          />
        </View>

        <Button
          label="Create Hospital"
          loading={loading}
          onPress={handleCreate}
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  switchLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  switchSub: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
});
