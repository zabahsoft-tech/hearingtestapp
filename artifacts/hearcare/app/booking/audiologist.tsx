import React, { useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { Button } from '@/components/ui/Button';
import { MOCK_AUDIOLOGISTS } from '@/types/models';
import type { Audiologist } from '@/types/models';
import colors from '@/constants/colors';

function AudiologistCard({
  aud,
  selected,
  onSelect,
}: {
  aud: Audiologist;
  selected: boolean;
  onSelect: () => void;
}) {
  const c = useColors();
  const initials = aud.name
    .split(' ')
    .slice(-2)
    .map((n) => n[0])
    .join('');

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: selected ? '#EBF0F8' : c.card,
          borderColor: selected ? c.primary : c.border,
          borderRadius: colors.radius,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
      onPress={onSelect}
      testID={`aud-${aud.id}`}
    >
      <View style={[styles.avatar, { backgroundColor: selected ? c.primary : c.muted }]}>
        <Text style={[styles.avatarText, { color: selected ? '#FFFFFF' : c.primary }]}>
          {initials}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: c.foreground }]}>{aud.name}</Text>
        <Text style={[styles.title, { color: c.secondary }]}>{aud.title}</Text>
        <Text style={[styles.specialty, { color: c.mutedForeground }]}>{aud.specialty}</Text>
        <Text style={[styles.bio, { color: c.mutedForeground }]} numberOfLines={2}>
          {aud.bio}
        </Text>
        <View style={styles.days}>
          {aud.availableDays.map((d) => (
            <View key={d} style={[styles.dayChip, { backgroundColor: c.accent }]}>
              <Text style={[styles.dayText, { color: c.accentForeground }]}>{d}</Text>
            </View>
          ))}
        </View>
      </View>
      {selected && (
        <Ionicons name="checkmark-circle" size={22} color={c.primary} />
      )}
    </Pressable>
  );
}

export default function ChooseAudiologistScreen() {
  const c = useColors();
  const params = useLocalSearchParams<{
    serviceId: string;
    serviceName: string;
    duration: string;
  }>();
  const [selected, setSelected] = useState<Audiologist | null>(null);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FlatList
        data={MOCK_AUDIOLOGISTS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={[styles.serviceInfo, { backgroundColor: c.muted, borderRadius: colors.radius }]}>
            <Ionicons name="information-circle-outline" size={16} color={c.primary} />
            <Text style={[styles.serviceInfoText, { color: c.primary }]}>
              {params.serviceName} · {params.duration} min
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <AudiologistCard
            aud={item}
            selected={selected?.id === item.id}
            onSelect={() => setSelected(item)}
          />
        )}
        showsVerticalScrollIndicator={false}
      />
      <View
        style={[
          styles.footer,
          { backgroundColor: c.card, borderTopColor: c.border, paddingBottom: Platform.OS === 'web' ? 34 : 24 },
        ]}
      >
        <Button
          label="Continue"
          fullWidth
          disabled={!selected}
          size="lg"
          onPress={() =>
            router.push({
              pathname: '/booking/datetime',
              params: {
                ...params,
                audiologistId: selected!.id,
                audiologistName: selected!.name,
                availableDays: selected!.availableDays.join(','),
              },
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12, paddingBottom: 16 },
  serviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    marginBottom: 8,
  },
  serviceInfoText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 16,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  name: { fontFamily: 'Inter_700Bold', fontSize: 16, marginBottom: 2 },
  title: { fontFamily: 'Inter_500Medium', fontSize: 13, marginBottom: 2 },
  specialty: { fontFamily: 'Inter_400Regular', fontSize: 13, marginBottom: 6 },
  bio: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17, color: '#6B7A95', marginBottom: 8 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dayChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  dayText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
