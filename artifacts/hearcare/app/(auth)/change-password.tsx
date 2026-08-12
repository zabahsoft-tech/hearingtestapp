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
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

export default function ChangePasswordScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user, changePassword } = useAuth();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!current) {
      Alert.alert('Required', 'Enter your current (temporary) password.');
      return;
    }
    if (!next || next.length < 8) {
      Alert.alert('Too Short', 'New password must be at least 8 characters.');
      return;
    }
    if (next !== confirm) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    if (next === current) {
      Alert.alert('Same Password', 'Your new password must differ from the temporary one.');
      return;
    }
    setLoading(true);
    try {
      await changePassword(current, next);
      // Route based on role — super_admin goes to admin dashboard
      router.replace(user?.role === 'super_admin' ? '/(admin)' : '/(tabs)');
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not change password. Please try again.');
    } finally {
      setLoading(false);
    }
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
        showsVerticalScrollIndicator={false}
      >
        {/* Header gradient */}
        <LinearGradient
          colors={['#1A3F6F', '#0D2B52']}
          style={[styles.header, { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 20) }]}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="key-outline" size={36} color="#FFFFFF" />
          </View>
          <Text style={styles.headerTitle}>Change Your Password</Text>
          <Text style={styles.headerSub}>
            Your account requires a password change before you can continue.
          </Text>
        </LinearGradient>

        {/* Form */}
        <View style={[styles.form, { backgroundColor: c.background }]}>
          {user?.name ? (
            <View style={[styles.userBanner, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={[styles.userAvatar, { backgroundColor: '#E8EFF8' }]}>
                <Text style={[styles.userInitials, { color: '#1A3F6F' }]}>
                  {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.userName, { color: c.foreground }]}>{user.name}</Text>
                <Text style={[styles.userEmail, { color: c.mutedForeground }]}>{user.email}</Text>
              </View>
            </View>
          ) : null}

          {/* Current (temp) password */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: c.mutedForeground }]}>
              Current (temporary) password
            </Text>
            <View>
              <TextInput
                style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground, paddingRight: 50 }]}
                placeholder="Enter your temporary password"
                placeholderTextColor={c.mutedForeground}
                secureTextEntry={!showCurrent}
                value={current}
                onChangeText={setCurrent}
              />
              <TouchableOpacity style={styles.eye} onPress={() => setShowCurrent(!showCurrent)}>
                <Ionicons name={showCurrent ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
          </View>

          {/* New password */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: c.mutedForeground }]}>New password</Text>
            <View>
              <TextInput
                style={[styles.input, { backgroundColor: c.card, borderColor: c.border, color: c.foreground, paddingRight: 50 }]}
                placeholder="Min. 8 characters"
                placeholderTextColor={c.mutedForeground}
                secureTextEntry={!showNext}
                value={next}
                onChangeText={setNext}
              />
              <TouchableOpacity style={styles.eye} onPress={() => setShowNext(!showNext)}>
                <Ionicons name={showNext ? 'eye-off-outline' : 'eye-outline'} size={20} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: c.mutedForeground }]}>Confirm new password</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: c.card,
                  borderColor: confirm && confirm !== next ? '#E53935' : c.border,
                  color: c.foreground,
                },
              ]}
              placeholder="Repeat new password"
              placeholderTextColor={c.mutedForeground}
              secureTextEntry={!showNext}
              value={confirm}
              onChangeText={setConfirm}
            />
            {confirm && confirm !== next ? (
              <Text style={styles.errorText}>Passwords do not match</Text>
            ) : null}
          </View>

          <Button
            label="Set New Password"
            loading={loading}
            onPress={handleSubmit}
            fullWidth
            size="lg"
            style={{ marginTop: 8 }}
          />

          <View style={[styles.tip, { backgroundColor: c.muted }]}>
            <Ionicons name="shield-checkmark-outline" size={14} color={c.mutedForeground} />
            <Text style={[styles.tipText, { color: c.mutedForeground }]}>
              Use a strong password with letters, numbers, and symbols.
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
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: 'Inter_700Bold', fontSize: 22, color: '#FFFFFF', textAlign: 'center' },
  headerSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 22,
  },
  form: { flex: 1, padding: 24, gap: 16 },
  userBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 12,
    marginBottom: 4,
  },
  userAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  userInitials: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  userName: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  userEmail: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  field: { gap: 6 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  input: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
  },
  eye: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  errorText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#E53935', marginTop: 4 },
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 8,
    padding: 12,
    marginTop: 4,
  },
  tipText: { fontFamily: 'Inter_400Regular', fontSize: 12, flex: 1, lineHeight: 18 },
});
