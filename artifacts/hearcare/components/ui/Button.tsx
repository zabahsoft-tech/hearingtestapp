import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useColors } from '@/hooks/useColors';
import colors from '@/constants/colors';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'style'> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  label: string;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  label,
  disabled,
  fullWidth = false,
  style,
  onPress,
  ...rest
}: ButtonProps) {
  const c = useColors();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { stiffness: 300, damping: 20 });
  };
  const handlePressOut = () => {
    scale.value = withSpring(1, { stiffness: 300, damping: 20 });
  };

  const bgMap: Record<Variant, string> = {
    primary: c.primary,
    secondary: c.secondary,
    ghost: 'transparent',
    destructive: c.destructive,
    outline: 'transparent',
  };

  const textColorMap: Record<Variant, string> = {
    primary: c.primaryForeground,
    secondary: c.secondaryForeground,
    ghost: c.primary,
    destructive: c.destructiveForeground,
    outline: c.primary,
  };

  const paddingMap: Record<Size, { paddingVertical: number; paddingHorizontal: number }> = {
    sm: { paddingVertical: 8, paddingHorizontal: 16 },
    md: { paddingVertical: 14, paddingHorizontal: 24 },
    lg: { paddingVertical: 17, paddingHorizontal: 32 },
  };

  const fontSizeMap: Record<Size, number> = { sm: 13, md: 15, lg: 17 };

  const isDisabled = disabled || loading;

  return (
    <AnimatedPressable
      style={[
        styles.base,
        animStyle,
        {
          backgroundColor: bgMap[variant],
          borderRadius: colors.radius,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderColor: variant === 'outline' ? c.primary : 'transparent',
          opacity: isDisabled ? 0.5 : 1,
          ...(fullWidth ? { width: '100%' } : {}),
          ...paddingMap[size],
        },
        style as ViewStyle,
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      testID={`btn-${label}`}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={textColorMap[variant]} size="small" />
      ) : (
        <Text
          style={[
            styles.label,
            {
              color: textColorMap[variant],
              fontSize: fontSizeMap[size],
            },
          ]}
        >
          {label}
        </Text>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    minHeight: 44,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.2,
  },
});
