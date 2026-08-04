import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useScreening } from '@/context/ScreeningContext';
import { SafetyNotice } from '@/components/ui/SafetyNotice';
import { TEST_FREQUENCIES } from '@/types/models';
import type { FrequencyResult } from '@/types/models';
import colors from '@/constants/colors';

type TestStep = {
  ear: 'left' | 'right';
  frequency: number;
};

type Phase = 'intro' | 'playing' | 'respond' | 'inter-step' | 'done';

function buildSteps(): TestStep[] {
  const steps: TestStep[] = [];
  (['left', 'right'] as const).forEach((ear) => {
    TEST_FREQUENCIES.forEach((freq) => {
      steps.push({ ear, frequency: freq });
    });
  });
  return steps;
}

const ALL_STEPS = buildSteps();

export default function ScreeningTestScreen() {
  const c = useColors();
  const { recordResult, finalizeSession } = useScreening();
  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [toneStartTime, setToneStartTime] = useState(0);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const currentStep = ALL_STEPS[stepIndex];
  const progress = stepIndex / ALL_STEPS.length;
  const isLeftEarSection = currentStep?.ear === 'left';

  // Pulse animation for "listening" phase
  useEffect(() => {
    if (phase === 'playing') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.3, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
    pulseAnim.setValue(1);
  }, [phase]);

  // Fade in on each step
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    return () => fadeAnim.setValue(0);
  }, [stepIndex, phase]);

  // Auto-advance from intro to first tone
  useEffect(() => {
    if (phase === 'intro') {
      const t = setTimeout(() => playTone(), 1500);
      return () => clearTimeout(t);
    }
  }, [phase]);

  const playTone = () => {
    // Mock: simulate tone playback for 2.5 seconds
    setPhase('playing');
    setToneStartTime(Date.now());
    const t = setTimeout(() => setPhase('respond'), 2500);
    return () => clearTimeout(t);
  };

  const handleResponse = async (responded: boolean) => {
    const responseTimeMs = responded ? Date.now() - toneStartTime : undefined;
    const result: FrequencyResult = {
      ear: currentStep.ear,
      frequency: currentStep.frequency,
      responded,
      responseTimeMs,
    };
    recordResult(result);
    await Haptics.selectionAsync();

    if (stepIndex >= ALL_STEPS.length - 1) {
      setPhase('done');
    } else {
      // Brief inter-step pause
      setPhase('inter-step');
      setTimeout(() => {
        setStepIndex((i) => i + 1);
        setPhase('intro');
      }, 600);
    }
  };

  const handleFinalize = async () => {
    const session = await finalizeSession();
    router.replace({
      pathname: '/screening/results',
      params: { sessionId: session.id },
    });
  };

  if (phase === 'done') {
    return (
      <View style={[styles.container, { backgroundColor: c.background }]}>
        <View style={[styles.doneCircle, { backgroundColor: c.accent }]}>
          <Ionicons name="checkmark-circle" size={64} color={c.secondary} />
        </View>
        <Text style={[styles.doneTitle, { color: c.foreground }]}>Screening Complete</Text>
        <Text style={[styles.doneSubtitle, { color: c.mutedForeground }]}>
          All tones have been tested for both ears. Tap below to view your results.
        </Text>
        <SafetyNotice compact />
        <TouchableOpacity
          style={[styles.continueBtn, { backgroundColor: c.primary, borderRadius: colors.radius }]}
          onPress={handleFinalize}
        >
          <Text style={styles.continueBtnText}>View Results</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      {/* Progress bar */}
      <View style={[styles.progressTrack, { backgroundColor: c.muted }]}>
        <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: c.secondary }]} />
      </View>

      <Text style={[styles.progressText, { color: c.mutedForeground }]}>
        Step {stepIndex + 1} of {ALL_STEPS.length}
      </Text>

      {/* Ear indicator */}
      <View style={[styles.earBadge, { backgroundColor: isLeftEarSection ? '#EBF0F8' : '#E6F7F5', borderRadius: 20 }]}>
        <Ionicons
          name="ear-outline"
          size={18}
          color={isLeftEarSection ? c.primary : c.secondary}
        />
        <Text style={[styles.earLabel, { color: isLeftEarSection ? c.primary : c.secondary }]}>
          {currentStep.ear.charAt(0).toUpperCase() + currentStep.ear.slice(1)} Ear
        </Text>
      </View>

      <Text style={[styles.freqLabel, { color: c.mutedForeground }]}>
        {currentStep.frequency} Hz
      </Text>

      {/* Visual tone indicator */}
      <Animated.View
        style={[
          styles.toneCircle,
          {
            backgroundColor: phase === 'playing' ? c.secondary : c.muted,
            transform: [{ scale: pulseAnim }],
            borderRadius: 80,
          },
        ]}
      >
        <Ionicons
          name={phase === 'playing' ? 'volume-high-outline' : 'volume-mute-outline'}
          size={48}
          color={phase === 'playing' ? '#FFFFFF' : c.mutedForeground}
        />
      </Animated.View>

      <Animated.Text style={[styles.phaseLabel, { color: c.foreground, opacity: fadeAnim }]}>
        {phase === 'intro' && 'Get ready...'}
        {phase === 'playing' && 'Listen carefully...'}
        {phase === 'respond' && 'Did you hear a tone?'}
        {phase === 'inter-step' && 'Next tone...'}
      </Animated.Text>

      {/* Response buttons */}
      {phase === 'respond' && (
        <Animated.View style={[styles.responseRow, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={[styles.responseBtn, { backgroundColor: '#D1FAE5', borderColor: '#10B981', borderRadius: colors.radius }]}
            onPress={() => handleResponse(true)}
            testID="btn-heard"
          >
            <Ionicons name="checkmark" size={28} color="#065F46" />
            <Text style={[styles.responseBtnText, { color: '#065F46' }]}>Yes, I heard it</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.responseBtn, { backgroundColor: '#FEE2E2', borderColor: '#EF4444', borderRadius: colors.radius }]}
            onPress={() => handleResponse(false)}
            testID="btn-not-heard"
          >
            <Ionicons name="close" size={28} color="#991B1B" />
            <Text style={[styles.responseBtnText, { color: '#991B1B' }]}>No, I didn't</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      <View style={{ position: 'absolute', bottom: Platform.OS === 'web' ? 50 : 24, left: 20, right: 20 }}>
        <SafetyNotice compact />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  progressTrack: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  progressFill: { height: 4 },
  progressText: { fontFamily: 'Inter_400Regular', fontSize: 13 },
  earBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8 },
  earLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  freqLabel: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  toneCircle: {
    width: 160,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  phaseLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 20, textAlign: 'center' },
  responseRow: { flexDirection: 'row', gap: 16, marginTop: 8 },
  responseBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 20,
    borderWidth: 2,
  },
  responseBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  doneCircle: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontFamily: 'Inter_700Bold', fontSize: 26, textAlign: 'center' },
  doneSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  continueBtn: {
    paddingVertical: 16,
    paddingHorizontal: 40,
    alignItems: 'center',
    width: '100%',
    marginTop: 8,
  },
  continueBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: '#FFFFFF' },
});
