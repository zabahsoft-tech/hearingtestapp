import React, { useState } from 'react';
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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import type { Patient } from '@/types/models';
import colors from '@/constants/colors';

const GENDER_OPTIONS: { value: Patient['gender']; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

export default function RegisterScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    gender: 'prefer-not-to-say' as Patient['gender'],
    password: '',
  });

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleRegister = async () => {
    const { firstName, lastName, email, password } = form;
    if (!firstName || !lastName || !email || !password) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Registration Failed', e?.message ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({
    label,
    placeholder,
    value,
    onChangeText,
    keyboardType = 'default',
    secureTextEntry = false,
    required = false,
  }: {
    label: string;
    placeholder: string;
    value: string;
    onChangeText: (v: string) => void;
    keyboardType?: 'default' | 'email-address' | 'phone-pad';
    secureTextEntry?: boolean;
    required?: boolean;
  }) => (
    <View>
      <Text style={[styles.label, { color: c.mutedForeground }]}>
        {label}
        {required && <Text style={{ color: c.destructive }}> *</Text>}
      </Text>
      <TextInput
        style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
        placeholder={placeholder}
        placeholderTextColor={c.mutedForeground}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
        autoCorrect={false}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View
          style={[
            styles.header,
            { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 12) },
          ]}
        >
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={c.foreground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: c.foreground }]}>Create Account</Text>
          <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
            Register as a HearCare patient
          </Text>
        </View>

        <View style={styles.fields}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: c.mutedForeground }]}>
                First Name <Text style={{ color: c.destructive }}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
                placeholder="First"
                placeholderTextColor={c.mutedForeground}
                value={form.firstName}
                onChangeText={set('firstName')}
                autoCapitalize="words"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: c.mutedForeground }]}>
                Last Name <Text style={{ color: c.destructive }}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
                placeholder="Last"
                placeholderTextColor={c.mutedForeground}
                value={form.lastName}
                onChangeText={set('lastName')}
                autoCapitalize="words"
              />
            </View>
          </View>

          <Field label="Email" placeholder="your@email.com" value={form.email} onChangeText={set('email')} keyboardType="email-address" required />
          <Field label="Phone" placeholder="+1 (555) 000-0000" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
          <Field label="Date of Birth" placeholder="YYYY-MM-DD" value={form.dateOfBirth} onChangeText={set('dateOfBirth')} />
          <Field label="Password" placeholder="••••••••" value={form.password} onChangeText={set('password')} secureTextEntry required />

          {/* Gender selector */}
          <View>
            <Text style={[styles.label, { color: c.mutedForeground }]}>Gender</Text>
            <View style={styles.genderOptions}>
              {GENDER_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.genderChip,
                    {
                      backgroundColor: form.gender === opt.value ? c.primary : c.card,
                      borderColor: form.gender === opt.value ? c.primary : c.border,
                    },
                  ]}
                  onPress={() => setForm((p) => ({ ...p, gender: opt.value }))}
                >
                  <Text
                    style={[
                      styles.genderText,
                      { color: form.gender === opt.value ? '#FFFFFF' : c.foreground },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        <Button label="Create Account" loading={loading} onPress={handleRegister} fullWidth size="lg" />

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: c.mutedForeground }]}>
            Already have an account?{' '}
          </Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={[styles.footerLink, { color: c.primary }]}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 28, gap: 4 },
  backBtn: { marginBottom: 16, alignSelf: 'flex-start', padding: 4 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 26 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 15 },
  fields: { gap: 16, marginBottom: 24 },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 13, marginBottom: 6, letterSpacing: 0.2 },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  genderOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genderChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, borderWidth: 1.5 },
  genderText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  footerText: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  footerLink: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
