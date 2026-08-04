import React from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import colors from '@/constants/colors';

const HOSPITAL = {
  name: 'HearCare Audiology Hospital',
  address: '142 Harley Street, London W1G 7LH',
  phone: '+44 20 7946 0000',
  email: 'appointments@hearcare.org',
  hours: [
    { day: 'Monday – Friday', time: '8:00 AM – 6:00 PM' },
    { day: 'Saturday', time: '9:00 AM – 1:00 PM' },
    { day: 'Sunday', time: 'Closed' },
  ],
  emergencyLine: '+44 20 7946 0999',
};

interface ContactButtonProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  color?: string;
  bg?: string;
}

function ContactButton({ icon, label, onPress, color, bg }: ContactButtonProps) {
  const c = useColors();
  return (
    <TouchableOpacity
      style={[
        styles.contactBtn,
        {
          backgroundColor: bg ?? c.muted,
          borderRadius: colors.radius,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Ionicons name={icon} size={22} color={color ?? c.primary} />
      <Text style={[styles.contactBtnText, { color: color ?? c.primary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function HospitalScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();

  const callPhone = (number: string) => {
    Linking.canOpenURL(`tel:${number}`).then((supported) => {
      if (supported) Linking.openURL(`tel:${number}`);
      else Alert.alert('Error', 'Unable to open phone app.');
    });
  };

  const openEmail = () => {
    Linking.openURL(`mailto:${HOSPITAL.email}?subject=Appointment Enquiry`);
  };

  const openDirections = () => {
    const query = encodeURIComponent(HOSPITAL.address);
    const mapsUrl =
      Platform.OS === 'ios'
        ? `maps:?q=${query}`
        : `geo:0,0?q=${query}`;
    Linking.canOpenURL(mapsUrl).then((supported) => {
      if (supported) Linking.openURL(mapsUrl);
      else Linking.openURL(`https://maps.google.com/?q=${query}`);
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 + (Platform.OS === 'web' ? 34 : 0) }}
      >
        {/* Header */}
        <LinearGradient
          colors={['#1A3F6F', '#0D2B52']}
          style={[
            styles.header,
            { paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 12) },
          ]}
        >
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.logoCircle}>
            <Ionicons name="business-outline" size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.hospitalName}>{HOSPITAL.name}</Text>
          <Text style={styles.hospitalAddress}>{HOSPITAL.address}</Text>
        </LinearGradient>

        <View style={styles.content}>
          {/* Quick contact buttons */}
          <View style={styles.contactGrid}>
            <ContactButton
              icon="call-outline"
              label="Call Us"
              color="#1A3F6F"
              bg="#EBF0F8"
              onPress={() => callPhone(HOSPITAL.phone)}
            />
            <ContactButton
              icon="mail-outline"
              label="Email"
              color="#0D7A6A"
              bg="#E6F7F5"
              onPress={openEmail}
            />
            <ContactButton
              icon="navigate-outline"
              label="Directions"
              color="#6D28D9"
              bg="#EDE9FE"
              onPress={openDirections}
            />
            <ContactButton
              icon="calendar-outline"
              label="Book"
              color="#D97706"
              bg="#FEF3C7"
              onPress={() => router.push('/booking')}
            />
          </View>

          {/* Contact info */}
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: c.foreground }]}>Contact Details</Text>
            {[
              { icon: 'call-outline' as const, label: 'Main Line', value: HOSPITAL.phone, onPress: () => callPhone(HOSPITAL.phone) },
              { icon: 'alert-circle-outline' as const, label: 'After-Hours', value: HOSPITAL.emergencyLine, onPress: () => callPhone(HOSPITAL.emergencyLine) },
              { icon: 'mail-outline' as const, label: 'Email', value: HOSPITAL.email, onPress: openEmail },
              { icon: 'location-outline' as const, label: 'Address', value: HOSPITAL.address, onPress: openDirections },
            ].map((item, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.infoRow, { borderTopColor: c.border }]}
                onPress={item.onPress}
              >
                <Ionicons name={item.icon} size={18} color={c.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.infoLabel, { color: c.mutedForeground }]}>{item.label}</Text>
                  <Text style={[styles.infoValue, { color: c.foreground }]}>{item.value}</Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={c.mutedForeground} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Opening hours */}
          <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: c.foreground }]}>Opening Hours</Text>
            {HOSPITAL.hours.map((h, i) => (
              <View key={i} style={[styles.hoursRow, { borderTopColor: c.border }]}>
                <Text style={[styles.hoursDay, { color: c.foreground }]}>{h.day}</Text>
                <Text
                  style={[
                    styles.hoursTime,
                    { color: h.time === 'Closed' ? c.destructive : c.secondary },
                  ]}
                >
                  {h.time}
                </Text>
              </View>
            ))}
          </View>

          {/* Map placeholder */}
          <TouchableOpacity
            style={[styles.mapPlaceholder, { backgroundColor: c.muted, borderColor: c.border, borderRadius: colors.radius }]}
            onPress={openDirections}
            activeOpacity={0.8}
          >
            <Ionicons name="map-outline" size={36} color={c.mutedForeground} />
            <Text style={[styles.mapText, { color: c.mutedForeground }]}>Tap to open in Maps</Text>
            <Text style={[styles.mapAddress, { color: c.foreground }]}>{HOSPITAL.address}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 24, paddingBottom: 32, alignItems: 'center', gap: 10 },
  backBtn: { position: 'absolute', top: 12, left: 20, padding: 8 },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
  },
  hospitalName: { fontFamily: 'Inter_700Bold', fontSize: 22, color: '#FFFFFF', textAlign: 'center' },
  hospitalAddress: { fontFamily: 'Inter_400Regular', fontSize: 13, color: 'rgba(255,255,255,0.75)', textAlign: 'center' },
  content: { padding: 20, gap: 16 },
  contactGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  contactBtn: { width: '47%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  contactBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  card: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  cardTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, padding: 14, paddingBottom: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: StyleSheet.hairlineWidth },
  infoLabel: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  infoValue: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  hoursRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 14, borderTopWidth: StyleSheet.hairlineWidth },
  hoursDay: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  hoursTime: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  mapPlaceholder: {
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  mapText: { fontFamily: 'Inter_400Regular', fontSize: 13 },
  mapAddress: { fontFamily: 'Inter_500Medium', fontSize: 14 },
});
