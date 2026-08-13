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

export default function ForgotPasswordScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleRequest = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      Alert.alert('Required', 'Please enter your email address.');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(trimmed);
      setSent(true);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    router.push({
      pathname: '/(auth)/reset-password',
      params: { email: email.trim().toLowerCase() },
    });
  };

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
          <Text style={[styles.headerTitle, { color: c.foreground }]}>Forgot Password</Text>
          <View style={{ width: 38 }} />
        </View>

        <View style={styles.body}>
          {!sent ? (
            <>
              {/* Icon */}
              <View style={[styles.iconCircle, { backgroundColor: c.muted }]}>
                <Ionicons name="lock-closed-outline" size={36} color={c.primary} />
              </View>

              <Text style={[styles.title, { color: c.foreground }]}>Reset your password</Text>
              <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
                Enter your email address and we'll generate a secure reset token for you.
              </Text>

              <View style={styles.field}>
                <Text style={[styles.label, { color: c.mutedForeground }]}>Email address</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
                  placeholder="your@email.com"
                  placeholderTextColor={c.mutedForeground}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              <Button
                label="Send Reset Code"
                loading={loading}
                onPress={handleRequest}
                fullWidth
                size="lg"
              />

              <TouchableOpacity style={styles.backToLogin} onPress={() => router.back()}>
                <Ionicons name="arrow-back-outline" size={16} color={c.primary} />
                <Text style={[styles.backToLoginText, { color: c.primary }]}>Back to sign in</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Confirmation */}
              <View style={[styles.iconCircle, { backgroundColor: '#E6F7F5' }]}>
                <Ionicons name="mail-outline" size={36} color="#0D9E8A" />
              </View>

              <Text style={[styles.title, { color: c.foreground }]}>Reset token generated</Text>
              <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
                If <Text style={{ fontFamily: 'Inter_600SemiBold' }}>{email}</Text> is registered, a secure reset token has been generated.{'\n\n'}
                <Text style={{ fontFamily: 'Inter_600SemiBold' }}>Demo mode:</Text> copy the full token from the server console log, then paste it on the next screen.
              </Text>

              <Button label="Enter Reset Token" onPress={handleContinue} fullWidth size="lg" />

              <TouchableOpacity style={styles.backToLogin} onPress={() => router.back()}>
                <Ionicons name="arrow-back-outline" size={16} color={c.primary} />
                <Text style={[styles.backToLoginText, { color: c.primary }]}>Back to sign in</Text>
              </TouchableOpacity>
            </>
          )}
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
  body: { flex: 1, padding: 24, alignItems: 'center', paddingTop: 40, gap: 16 },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: { fontFamily: 'Inter_700Bold', fontSize: 22, textAlign: 'center' },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  field: { width: '100%', gap: 6 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    width: '100%',
  },
  backToLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  backToLoginText: { fontFamily: 'Inter_500Medium', fontSize: 14 },
});
