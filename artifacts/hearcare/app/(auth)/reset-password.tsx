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
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

export default function ResetPasswordScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { resetPassword } = useAuth();
  const { email } = useLocalSearchParams<{ email?: string }>();

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleReset = async () => {
    if (!code.trim() || code.trim().length !== 6) {
      Alert.alert('Invalid Code', 'Please enter the 6-digit code from your email.');
      return;
    }
    if (!password) {
      Alert.alert('Required', 'Please enter a new password.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Too Short', 'Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(code.trim(), password);
      setDone(true);
    } catch (e: any) {
      Alert.alert('Reset Failed', e?.message ?? 'Please check your code and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <View style={[styles.successContainer, { backgroundColor: c.background }]}>
        <View style={[styles.successIcon, { backgroundColor: '#E6F7F5' }]}>
          <Ionicons name="checkmark-circle" size={64} color="#0D9E8A" />
        </View>
        <Text style={[styles.successTitle, { color: c.foreground }]}>Password reset!</Text>
        <Text style={[styles.successBody, { color: c.mutedForeground }]}>
          Your password has been updated successfully. You can now sign in with your new password.
        </Text>
        <Button
          label="Go to Sign In"
          onPress={() => router.replace('/(auth)')}
          fullWidth
          style={{ marginTop: 8 }}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 16, backgroundColor: c.card, borderBottomColor: c.border }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={c.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: c.foreground }]}>Reset Password</Text>
          <View style={{ width: 38 }} />
        </View>

        <View style={styles.body}>
          <View style={[styles.iconCircle, { backgroundColor: c.muted }]}>
            <Ionicons name="key-outline" size={36} color={c.primary} />
          </View>

          <Text style={[styles.title, { color: c.foreground }]}>Set new password</Text>
          {email ? (
            <Text style={[styles.emailHint, { color: c.mutedForeground }]}>
              Resetting password for{' '}
              <Text style={{ color: c.foreground, fontFamily: 'Inter_600SemiBold' }}>{email}</Text>
            </Text>
          ) : null}

          <View style={styles.fields}>
            {/* Code */}
            <View>
              <Text style={[styles.label, { color: c.mutedForeground }]}>6-digit reset code</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground, letterSpacing: 4, textAlign: 'center' }]}
                placeholder="000000"
                placeholderTextColor={c.mutedForeground}
                keyboardType="number-pad"
                maxLength={6}
                value={code}
                onChangeText={setCode}
              />
            </View>

            {/* New password */}
            <View>
              <Text style={[styles.label, { color: c.mutedForeground }]}>New password</Text>
              <View>
                <TextInput
                  style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground, paddingRight: 50 }]}
                  placeholder="Min. 8 characters"
                  placeholderTextColor={c.mutedForeground}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={c.mutedForeground}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Confirm */}
            <View>
              <Text style={[styles.label, { color: c.mutedForeground }]}>Confirm new password</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: c.card,
                    borderColor: confirmPassword && confirmPassword !== password ? '#E53935' : c.border,
                    color: c.foreground,
                  },
                ]}
                placeholder="Repeat new password"
                placeholderTextColor={c.mutedForeground}
                secureTextEntry={!showPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              {confirmPassword && confirmPassword !== password ? (
                <Text style={styles.errorText}>Passwords do not match</Text>
              ) : null}
            </View>
          </View>

          <Button
            label="Reset Password"
            loading={loading}
            onPress={handleReset}
            fullWidth
            size="lg"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  body: { flex: 1, padding: 24, alignItems: 'center', paddingTop: 36, gap: 16 },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontFamily: 'Inter_700Bold', fontSize: 22, textAlign: 'center' },
  emailHint: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
  fields: { width: '100%', gap: 16, marginBottom: 4 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 13, marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    width: '100%',
  },
  eyeBtn: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  errorText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#E53935', marginTop: 4 },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  successTitle: { fontFamily: 'Inter_700Bold', fontSize: 26, textAlign: 'center' },
  successBody: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
});
