import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { SafetyNotice } from '@/components/ui/SafetyNotice';
import { Button } from '@/components/ui/Button';
import colors from '@/constants/colors';

const CONSENT_ITEMS = [
  'This is a preliminary screening only — not a clinical audiological assessment.',
  'Results are for guidance purposes and cannot be used for medical decisions.',
  'The test uses standard device hardware; it is not a calibrated audiometer.',
  'You should be in a quiet environment during the test.',
  'Wear headphones or earbuds if possible for best results.',
  'I am over 16 years of age, or a guardian is consenting on behalf of a minor.',
];

export default function ScreeningConsentScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [consentGiven, setConsentGiven] = useState(false);

  const allChecked = CONSENT_ITEMS.every((_, i) => checked[i]);

  const toggle = (i: number) => setChecked((prev) => ({ ...prev, [i]: !prev[i] }));

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 120 + (Platform.OS === 'web' ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Icon */}
        <View style={[styles.iconCircle, { backgroundColor: '#FFF8E8' }]}>
          <Ionicons name="warning-outline" size={44} color="#D97706" />
        </View>

        <Text style={[styles.title, { color: c.foreground }]}>Before You Begin</Text>
        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          Please read and acknowledge each of the following before starting the screening.
        </Text>

        <SafetyNotice />

        <Text style={[styles.checklistTitle, { color: c.foreground }]}>I understand that:</Text>

        {CONSENT_ITEMS.map((item, i) => (
          <TouchableOpacity
            key={i}
            style={[
              styles.checkItem,
              {
                backgroundColor: checked[i] ? c.accent : c.card,
                borderColor: checked[i] ? c.secondary : c.border,
                borderRadius: colors.radius,
              },
            ]}
            onPress={() => toggle(i)}
            activeOpacity={0.8}
            testID={`consent-${i}`}
          >
            <View
              style={[
                styles.checkbox,
                {
                  backgroundColor: checked[i] ? c.secondary : 'transparent',
                  borderColor: checked[i] ? c.secondary : c.border,
                },
              ]}
            >
              {checked[i] && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
            </View>
            <Text style={[styles.checkText, { color: c.foreground }]}>{item}</Text>
          </TouchableOpacity>
        ))}

        {/* Final consent toggle */}
        <TouchableOpacity
          style={[
            styles.finalConsent,
            {
              backgroundColor: consentGiven ? c.primary : c.card,
              borderColor: consentGiven ? c.primary : c.border,
              borderRadius: colors.radius,
            },
          ]}
          onPress={() => setConsentGiven(!consentGiven)}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.checkbox,
              {
                backgroundColor: consentGiven ? '#FFFFFF' : 'transparent',
                borderColor: consentGiven ? '#FFFFFF' : c.border,
              },
            ]}
          >
            {consentGiven && <Ionicons name="checkmark" size={14} color={c.primary} />}
          </View>
          <Text
            style={[
              styles.consentText,
              { color: consentGiven ? '#FFFFFF' : c.foreground },
            ]}
          >
            I have read and I understand all the above. I consent to proceed with this
            preliminary screening.
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: c.card,
            borderTopColor: c.border,
            paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 12),
          },
        ]}
      >
        <Button
          label="Begin Screening"
          fullWidth
          size="lg"
          disabled={!allChecked || !consentGiven}
          onPress={() => router.push('/screening/setup')}
        />
        <Button
          label="Cancel"
          variant="ghost"
          fullWidth
          onPress={() => router.back()}
          style={{ marginTop: 4 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16, alignItems: 'center' },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24, textAlign: 'center' },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  checklistTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, alignSelf: 'flex-start' },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderWidth: 1.5,
    width: '100%',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  checkText: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, flex: 1 },
  finalConsent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderWidth: 2,
    width: '100%',
  },
  consentText: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20, flex: 1 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
});
