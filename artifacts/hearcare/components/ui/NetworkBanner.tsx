import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

/**
 * A slim animated banner that appears at the top of the screen when the device
 * has no internet connectivity, and slides away when it comes back online.
 */
export function NetworkBanner() {
  const { isOnline } = useNetworkStatus();
  const anim = useRef(new Animated.Value(0)).current; // 0 = collapsed, 1 = expanded
  const hasSeenState = useRef(false);

  useEffect(() => {
    // On first mount, skip the animation and set state immediately
    if (!hasSeenState.current) {
      hasSeenState.current = true;
      anim.setValue(isOnline ? 0 : 1);
      return;
    }

    Animated.timing(anim, {
      toValue: isOnline ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isOnline]);

  const height = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 40],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 1, 1],
  });

  return (
    <Animated.View style={[styles.banner, { height, opacity }]}>
      <Ionicons name="cloud-offline-outline" size={14} color="#F9FAFB" />
      <Text style={styles.text}>Offline — changes will sync when reconnected</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#374151',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
    zIndex: 100,
  },
  text: {
    color: '#F9FAFB',
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    letterSpacing: 0.1,
  },
});
