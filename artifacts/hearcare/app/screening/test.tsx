import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { playTone, stopTone } from '@/utils/tonePlayer';

// ── Mock threshold tables (deterministic, no Math.random) ────────────────────
//
// In a real implementation these would come from a staircase procedure —
// presenting tones at decreasing dB until the patient stops responding.
// Here we assign a plausible threshold per frequency for the demo.

const MOCK_NORMAL_DB: Record<number, number> = {
  250: 15,
  500: 10,
  1000: 15,
  2000: 20,
  4000: 20,
  8000: 25,
};

const MOCK_LOSS_DB: Record<number, number> = {
  250: 45,
  500: 55,
  1000: 60,
  2000: 65,
  4000: 70,
  8000: 65,
};

function mockThresholdDb(responded: boolean, frequency: number): number {
  return responded
    ? (MOCK_NORMAL_DB[frequency] ?? 15)
    : (MOCK_LOSS_DB[frequency] ?? 60);
}

// ── Test step model ───────────────────────────────────────────────────────────
type TestStep = { ear: 'left' | 'right'; frequency: number };
type Phase = 'intro' | 'playing' | 'respond' | 'inter-step' | 'done';

function buildSteps(): TestStep[] {
  const steps: TestStep[] = [];
  (['left', 'right'] as const).forEach((ear) => {
    TEST_FREQUENCIES.forEach((freq) => steps.push({ ear, frequency: freq }));
  });
  return steps;
}

const ALL_STEPS = buildSteps();
const FREQ_COUNT = TEST_FREQUENCIES.length; // 6

// ── Frequency progress dots ───────────────────────────────────────────────────
function FreqDots({
  ear,
  stepIndex,
  results,
}: {
  ear: 'left' | 'right';
  stepIndex: number;
  results: FrequencyResult[];
}) {
  const c = useColors();
  const earColor = ear === 'left' ? c.primary : c.secondary;
  const earOffset = ear === 'left' ? 0 : FREQ_COUNT;

  return (
    <View style={styles.freqDotsRow}>
      <View style={[styles.earPill, { backgroundColor: ear === 'left' ? '#EBF0F8' : '#E6F7F5' }]}>
        <Text style={[styles.earPillText, { color: earColor }]}>{ear === 'left' ? 'L' : 'R'}</Text>
      </View>

      {TEST_FREQUENCIES.map((freq, fi) => {
        const globalIndex = earOffset + fi;
        const result = results.find((r) => r.ear === ear && r.frequency === freq);
        const isCurrent = globalIndex === stepIndex;
        const isDone = result !== undefined;
        const heard = result?.responded ?? false;

        let dotBg: string;
        let icon: 'checkmark' | 'close' | null = null;

        if (isDone) {
          dotBg = heard ? '#D1FAE5' : '#FEE2E2';
          icon = heard ? 'checkmark' : 'close';
        } else if (isCurrent) {
          dotBg = earColor + '22'; // transparent tint
        } else {
          dotBg = c.muted;
        }

        return (
          <View
            key={freq}
            style={[
              styles.freqDot,
              {
                backgroundColor: dotBg,
                borderColor: isCurrent ? earColor : 'transparent',
                borderWidth: isCurrent ? 2 : 0,
              },
            ]}
          >
            {icon ? (
              <Ionicons
                name={icon}
                size={10}
                color={heard ? '#065F46' : '#991B1B'}
              />
            ) : (
              <Text style={[styles.freqDotHz, { color: isCurrent ? earColor : c.mutedForeground }]}>
                {freq >= 1000 ? `${freq / 1000}k` : freq}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function ScreeningTestScreen() {
  const c = useColors();
  const { recordResult, finalizeSession, currentSession } = useScreening();
  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [toneStartTime, setToneStartTime] = useState(0);
  const [respondingDisabled, setRespondingDisabled] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const interStepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentStep = ALL_STEPS[stepIndex];
  const progress = stepIndex / ALL_STEPS.length;
  const isLeft = currentStep?.ear === 'left';
  const results = currentSession?.results ?? [];

  // Pulse animation during "playing"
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

  // Stop tone and clear any pending timers when component unmounts
  useEffect(() => () => {
    stopTone();
    if (interStepTimerRef.current) clearTimeout(interStepTimerRef.current);
  }, []);

  // Auto-advance from intro → playing after a brief "get ready" pause
  useEffect(() => {
    if (phase === 'intro') {
      const t = setTimeout(() => startTonePhase(), 1500);
      return () => clearTimeout(t);
    }
  }, [phase]);

  // Start real audio when phase becomes 'playing', stop when it ends
  useEffect(() => {
    if (phase === 'playing' && currentStep) {
      playTone(currentStep.frequency, currentStep.ear, 2.5).catch(() => {});
      const t = setTimeout(() => {
        stopTone();
        setPhase('respond');
      }, 2500);
      return () => {
        clearTimeout(t);
        stopTone();
      };
    }
  }, [phase, stepIndex]);

  const startTonePhase = () => {
    setToneStartTime(Date.now());
    setPhase('playing');
  };

  const handleResponse = async (responded: boolean) => {
    if (respondingDisabled) return;
    setRespondingDisabled(true);
    stopTone(); // immediately silence tone on button press
    const responseTimeMs = responded ? Date.now() - toneStartTime : undefined;
    const thresholdDb = mockThresholdDb(responded, currentStep.frequency);

    const result: FrequencyResult = {
      ear: currentStep.ear,
      frequency: currentStep.frequency,
      responded,
      responseTimeMs,
      thresholdDb,
    };
    recordResult(result);
    // Haptics best-effort — don't let a failure abort the flow
    Haptics.selectionAsync().catch(() => {});

    if (stepIndex >= ALL_STEPS.length - 1) {
      setPhase('done');
      setRespondingDisabled(false);
    } else {
      setPhase('inter-step');
      interStepTimerRef.current = setTimeout(() => {
        setStepIndex((i) => i + 1);
        setPhase('intro');
        setRespondingDisabled(false);
      }, 600);
    }
  };

  const handleFinalize = async () => {
    if (finalizing) return;
    setFinalizing(true);
    try {
      const session = await finalizeSession();
      router.replace({ pathname: '/screening/results', params: { sessionId: session.id } });
    } catch {
      setFinalizing(false);
    }
  };

  // ── Done state ──────────────────────────────────────────────────────────────
  if (phase === 'done') {
    return (
      <View style={[styles.container, { backgroundColor: c.background }]}>
        <View style={[styles.doneCircle, { backgroundColor: c.accent }]}>
          <Ionicons name="checkmark-circle" size={64} color={c.secondary} />
        </View>
        <Text style={[styles.doneTitle, { color: c.foreground }]}>Screening Complete</Text>
        <Text style={[styles.doneSubtitle, { color: c.mutedForeground }]}>
          All frequencies tested for both ears. Tap below to view your audiogram.
        </Text>
        <SafetyNotice compact />
        <TouchableOpacity
          style={[styles.continueBtn, { backgroundColor: finalizing ? '#6B7A95' : c.primary, borderRadius: colors.radius }]}
          onPress={handleFinalize}
          disabled={finalizing}
        >
          {finalizing
            ? <ActivityIndicator color="#FFFFFF" />
            : <Text style={styles.continueBtnText}>View Audiogram & Results</Text>
          }
        </TouchableOpacity>
      </View>
    );
  }

  // ── Active test ─────────────────────────────────────────────────────────────
  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      {/* Progress bar */}
      <View style={[styles.progressTrack, { backgroundColor: c.muted }]}>
        <View
          style={[
            styles.progressFill,
            { width: `${progress * 100}%`, backgroundColor: isLeft ? c.primary : c.secondary },
          ]}
        />
      </View>

      {/* Frequency progress dots — both ears */}
      <View style={styles.progressDotsSection}>
        <FreqDots ear="left" stepIndex={stepIndex} results={results} />
        <FreqDots ear="right" stepIndex={stepIndex} results={results} />
      </View>

      {/* Current frequency — large prominent display */}
      <View style={styles.freqDisplay}>
        <Text style={[styles.freqNumber, { color: isLeft ? c.primary : c.secondary }]}>
          {currentStep.frequency >= 1000
            ? `${currentStep.frequency / 1000}k`
            : currentStep.frequency}
        </Text>
        <Text style={[styles.freqUnit, { color: c.mutedForeground }]}>Hz</Text>
      </View>

      {/* Ear badge */}
      <View
        style={[
          styles.earBadge,
          { backgroundColor: isLeft ? '#EBF0F8' : '#E6F7F5', borderRadius: 20 },
        ]}
      >
        <Ionicons name="ear-outline" size={16} color={isLeft ? c.primary : c.secondary} />
        <Text style={[styles.earLabel, { color: isLeft ? c.primary : c.secondary }]}>
          {isLeft ? 'Left' : 'Right'} Ear
        </Text>
      </View>

      {/* Visual tone indicator */}
      <Animated.View
        style={[
          styles.toneCircle,
          {
            backgroundColor: phase === 'playing' ? (isLeft ? c.primary : c.secondary) : c.muted,
            transform: [{ scale: pulseAnim }],
            borderRadius: 80,
          },
        ]}
      >
        <Ionicons
          name={phase === 'playing' ? 'volume-high-outline' : 'volume-mute-outline'}
          size={44}
          color={phase === 'playing' ? '#FFFFFF' : c.mutedForeground}
        />
      </Animated.View>

      <Animated.Text style={[styles.phaseLabel, { color: c.foreground, opacity: fadeAnim }]}>
        {phase === 'intro' && 'Get ready…'}
        {phase === 'playing' && 'Listen carefully…'}
        {phase === 'respond' && 'Did you hear the tone?'}
        {phase === 'inter-step' && 'Next frequency…'}
      </Animated.Text>

      {/* Response buttons */}
      {phase === 'respond' && (
        <Animated.View style={[styles.responseRow, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={[
              styles.responseBtn,
              { backgroundColor: '#D1FAE5', borderColor: '#10B981', borderRadius: colors.radius },
              respondingDisabled && { opacity: 0.5 },
            ]}
            onPress={() => handleResponse(true)}
            disabled={respondingDisabled}
            testID="btn-heard"
          >
            <Ionicons name="checkmark" size={26} color="#065F46" />
            <Text style={[styles.responseBtnText, { color: '#065F46' }]}>Yes, I heard it</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.responseBtn,
              { backgroundColor: '#FEE2E2', borderColor: '#EF4444', borderRadius: colors.radius },
              respondingDisabled && { opacity: 0.5 },
            ]}
            onPress={() => handleResponse(false)}
            disabled={respondingDisabled}
            testID="btn-not-heard"
          >
            <Ionicons name="close" size={26} color="#991B1B" />
            <Text style={[styles.responseBtnText, { color: '#991B1B' }]}>No, I didn't</Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      <View
        style={{
          position: 'absolute',
          bottom: Platform.OS === 'web' ? 50 : 24,
          left: 20,
          right: 20,
        }}
      >
        <SafetyNotice compact />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 12 },
  progressTrack: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  progressFill: { height: 4 },

  // Frequency progress dots
  progressDotsSection: { gap: 8, alignSelf: 'stretch', marginTop: 16 },
  freqDotsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  earPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  earPillText: { fontFamily: 'Inter_700Bold', fontSize: 12 },
  freqDot: {
    flex: 1,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  freqDotHz: { fontFamily: 'Inter_600SemiBold', fontSize: 9 },

  // Frequency display
  freqDisplay: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginTop: 4 },
  freqNumber: { fontFamily: 'Inter_700Bold', fontSize: 52, lineHeight: 56 },
  freqUnit: { fontFamily: 'Inter_400Regular', fontSize: 20, marginBottom: 8 },

  earBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  earLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },

  toneCircle: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  phaseLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 18, textAlign: 'center' },

  responseRow: { flexDirection: 'row', gap: 14, marginTop: 4, alignSelf: 'stretch' },
  responseBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 18,
    borderWidth: 2,
  },
  responseBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },

  doneCircle: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontFamily: 'Inter_700Bold', fontSize: 24, textAlign: 'center' },
  doneSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, textAlign: 'center', lineHeight: 21 },
  continueBtn: { paddingVertical: 16, paddingHorizontal: 32, alignItems: 'center', width: '100%', marginTop: 4 },
  continueBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: '#FFFFFF' },
});
