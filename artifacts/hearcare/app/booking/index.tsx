import React, { useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { Button } from '@/components/ui/Button';
import { MOCK_SERVICES } from '@/types/models';
import type { HospitalService } from '@/types/models';
import colors from '@/constants/colors';

const CATEGORY_COLORS: Record<string, { bg: string; fg: string }> = {
  diagnostic: { bg: '#EBF0F8', fg: '#1A3F6F' },
  pediatric: { bg: '#E6F7F5', fg: '#0D7A6A' },
  therapeutic: { bg: '#EDE9FE', fg: '#6D28D9' },
  screening: { bg: '#FEF3C7', fg: '#92400E' },
};

function ServiceCard({
  service,
  selected,
  onSelect,
}: {
  service: HospitalService;
  selected: boolean;
  onSelect: () => void;
}) {
  const c = useColors();
  const cc = CATEGORY_COLORS[service.category] ?? { bg: c.muted, fg: c.primary };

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
      testID={`service-${service.id}`}
    >
      <View style={[styles.iconWrap, { backgroundColor: cc.bg, borderRadius: 10 }]}>
        <Ionicons name={service.icon as any} size={26} color={cc.fg} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: c.foreground }]}>{service.name}</Text>
        <Text style={[styles.description, { color: c.mutedForeground }]} numberOfLines={2}>
          {service.description}
        </Text>
        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={12} color={c.mutedForeground} />
          <Text style={[styles.duration, { color: c.mutedForeground }]}>
            {service.durationMinutes} min
          </Text>
          <View style={[styles.categoryChip, { backgroundColor: cc.bg }]}>
            <Text style={[styles.categoryText, { color: cc.fg }]}>
              {service.category.charAt(0).toUpperCase() + service.category.slice(1)}
            </Text>
          </View>
        </View>
      </View>
      {selected && <Ionicons name="checkmark-circle" size={22} color={c.primary} />}
    </Pressable>
  );
}

export default function ChooseServiceScreen() {
  const c = useColors();
  const [selected, setSelected] = useState<HospitalService | null>(null);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FlatList
        data={MOCK_SERVICES}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
            Select the type of appointment you need. Our specialists will assess and advise further.
          </Text>
        }
        renderItem={({ item }) => (
          <ServiceCard
            service={item}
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
              pathname: '/booking/audiologist',
              params: { serviceId: selected!.id, serviceName: selected!.name, duration: selected!.durationMinutes },
            })
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12, paddingBottom: 16 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, marginBottom: 8 },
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
  iconWrap: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: 'Inter_600SemiBold', fontSize: 15, marginBottom: 4 },
  description: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, marginBottom: 8 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  duration: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  categoryChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  categoryText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
