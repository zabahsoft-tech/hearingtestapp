import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import colors from '@/constants/colors';

export default function SignInScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await signIn({ email: email.trim(), password });
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Sign In Failed', e?.message ?? 'Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header gradient */}
        <LinearGradient
          colors={['#1A3F6F', '#0D2B52']}
          style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 20) }]}
        >
          <View style={styles.logoCircle}>
            <Ionicons name="ear-outline" size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.appName}>HearCare</Text>
          <Text style={styles.tagline}>Your hearing health companion</Text>
        </LinearGradient>

        {/* Form */}
        <View style={[styles.form, { backgroundColor: c.background }]}>
          <Text style={[styles.formTitle, { color: c.foreground }]}>Welcome back</Text>
          <Text style={[styles.formSubtitle, { color: c.mutedForeground }]}>
            Sign in to your account
          </Text>

          <View style={styles.fields}>
            <View>
              <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>Email</Text>
              <TextInput
                style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
                placeholder="your@email.com"
                placeholderTextColor={c.mutedForeground}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                testID="email-input"
              />
            </View>

            <View>
              <Text style={[styles.fieldLabel, { color: c.mutedForeground }]}>Password</Text>
              <View>
                <TextInput
                  style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground, paddingRight: 50 }]}
                  placeholder="••••••••"
                  placeholderTextColor={c.mutedForeground}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  testID="password-input"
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
          </View>

          <TouchableOpacity
            style={styles.forgotBtn}
            onPress={() => router.push('/(auth)/forgot-password')}
          >
            <Text style={[styles.forgotText, { color: c.primary }]}>Forgot password?</Text>
          </TouchableOpacity>

          <Button
            label="Sign In"
            loading={loading}
            onPress={handleSignIn}
            fullWidth
            size="lg"
            style={{ marginTop: 4 }}
          />

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: c.mutedForeground }]}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={[styles.footerLink, { color: c.primary }]}>Register</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.demoBox, { backgroundColor: c.muted, borderColor: c.border }]}>
            <Text style={[styles.demoHint, { color: c.mutedForeground }]}>
              Staff & admin: use the credentials provided by your system administrator{'\n'}
              New patients: tap Register to create an account
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingBottom: 40,
    paddingHorizontal: 24,
    gap: 12,
  },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: { fontFamily: 'Inter_700Bold', fontSize: 32, color: '#FFFFFF' },
  tagline: { fontFamily: 'Inter_400Regular', fontSize: 15, color: 'rgba(255,255,255,0.8)' },
  form: { flex: 1, padding: 24, paddingTop: 32, gap: 8 },
  formTitle: { fontFamily: 'Inter_700Bold', fontSize: 24 },
  formSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 15, marginBottom: 8 },
  fields: { gap: 16, marginBottom: 8 },
  fieldLabel: { fontFamily: 'Inter_500Medium', fontSize: 13, marginBottom: 6, letterSpacing: 0.2 },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  eyeBtn: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  forgotBtn: { alignSelf: 'flex-end', marginTop: 2 },
  forgotText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  footerText: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  footerLink: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  demoBox: { borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 4, width: '100%' },
  demoHint: { fontFamily: 'Inter_400Regular', fontSize: 11.5, textAlign: 'center', lineHeight: 18 },
});
