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
import { Button } from '@/components/ui/Button';
import { useScreening } from '@/context/ScreeningContext';
import colors from '@/constants/colors';

const SETUP_STEPS = [
  {
    id: 'headphones',
    icon: 'headset-outline' as const,
    title: 'Use Headphones or Earbuds',
    description:
      'Plug in wired headphones or earbuds. Bluetooth headphones may cause delays that affect results.',
    tip: 'Over-ear or in-ear wired headphones give the most consistent results.',
  },
  {
    id: 'quiet',
    icon: 'volume-mute-outline' as const,
    title: 'Find a Quiet Room',
    description:
      'Move to the quietest room available. Background noise can mask tones and give inaccurate results.',
    tip: 'If possible, close doors and windows.',
  },
  {
    id: 'volume',
    icon: 'volume-medium-outline' as const,
    title: 'Set Volume to Around 50%',
    description:
      'Use the physical volume buttons to set your device volume to approximately 50%. Avoid maximum volume.',
    tip: 'Very high volume can be uncomfortable and may mask subtle tones.',
  },
  {
    id: 'position',
    icon: 'body-outline' as const,
    title: 'Sit Comfortably',
    description: 'Sit in a comfortable position. You will need to respond to tones for each ear.',
    tip: 'The test takes about 3–5 minutes.',
  },
];

export default function ScreeningSetupScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { startSession } = useScreening();
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const allChecked = SETUP_STEPS.every((s) => checked[s.id]);
  const toggle = (id: string) => setChecked((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleStart = () => {
    startSession();
    router.push('/screening/test');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 120 + (Platform.OS === 'web' ? 34 : 0) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.iconCircle, { backgroundColor: c.accent }]}>
          <Ionicons name="headset-outline" size={44} color={c.secondary} />
        </View>
        <Text style={[styles.title, { color: c.foreground }]}>Get Ready</Text>
        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          Complete this checklist to ensure the most accurate preliminary screening.
        </Text>

        <View style={styles.steps}>
          {SETUP_STEPS.map((step) => (
            <TouchableOpacity
              key={step.id}
              style={[
                styles.stepCard,
                {
                  backgroundColor: checked[step.id] ? c.accent : c.card,
                  borderColor: checked[step.id] ? c.secondary : c.border,
                  borderRadius: colors.radius,
                },
              ]}
              onPress={() => toggle(step.id)}
              activeOpacity={0.85}
              testID={`setup-${step.id}`}
            >
              <View style={styles.stepTop}>
                <View style={[styles.stepIconWrap, { backgroundColor: checked[step.id] ? c.secondary : c.muted }]}>
                  <Ionicons name={step.icon} size={22} color={checked[step.id] ? '#FFFFFF' : c.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepTitle, { color: c.foreground }]}>{step.title}</Text>
                  <Text style={[styles.stepDesc, { color: c.mutedForeground }]}>{step.description}</Text>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: checked[step.id] ? c.secondary : 'transparent',
                      borderColor: checked[step.id] ? c.secondary : c.border,
                    },
                  ]}
                >
                  {checked[step.id] && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                </View>
              </View>
              {step.tip ? (
                <View style={[styles.tipRow, { borderTopColor: c.border }]}>
                  <Ionicons name="bulb-outline" size={14} color={c.secondary} />
                  <Text style={[styles.tipText, { color: c.mutedForeground }]}>{step.tip}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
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
          label={allChecked ? "I'm Ready — Start Test" : 'Check All Items Above'}
          fullWidth
          size="lg"
          disabled={!allChecked}
          onPress={handleStart}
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
  steps: { gap: 12, width: '100%' },
  stepCard: {
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  stepTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14 },
  stepIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, marginBottom: 4 },
  stepDesc: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tipText: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
