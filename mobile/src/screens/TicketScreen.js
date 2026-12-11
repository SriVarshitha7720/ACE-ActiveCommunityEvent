import React, { useContext } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { COLORS } from '../theme/colors';
import { AuthContext } from '../store/AuthContext';

export default function TicketScreen({ route, navigation }) {
  const { qrCode, event } = route.params;
  const { user } = useContext(AuthContext);

  const ticketCode = event.userRegistration?.ticketCode || event.ticketCode || `ACE-${event._id?.toString().slice(-4).toUpperCase()}`;

  const handleDownload = () => {
    Alert.alert('Ticket Saved', `QR Pass and Ticket Code (${ticketCode}) ready for event verification.`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, alignItems: 'center' }}>
      <View style={styles.ticketCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.collegeBadge}>ACE PLATFORM OFFICIAL ENTRY PASS</Text>
          <Text style={styles.eventTitle}>{event.title}</Text>
          <Text style={styles.eventCategory}>{event.category || 'College Event'}</Text>
        </View>

        <View style={styles.eventDetailsBox}>
          <Text style={styles.eventDate}>📅 {new Date(event.date).toLocaleDateString()} • 📍 {event.location}</Text>
          <Text style={styles.studentInfo}>👤 {user?.name} ({user?.rollNumber || 'Student'})</Text>
          <Text style={styles.deptInfo}>{user?.department} Dept • Year {user?.year || '1'}</Text>
        </View>

        {event.selectedRole && (
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>Pass Type: {event.selectedRole.toUpperCase()}</Text>
          </View>
        )}

        <View style={styles.qrContainer}>
          {qrCode ? (
            <Image source={{ uri: qrCode }} style={styles.qrCode} />
          ) : (
            <Text style={styles.errorText}>Generating entry QR code...</Text>
          )}
        </View>

        {/* Unique Verification Pass Code */}
        <View style={styles.codeContainer}>
          <Text style={styles.codeLabel}>Verification Ticket Code:</Text>
          <Text style={styles.codeValue}>{ticketCode}</Text>
        </View>

        <Text style={styles.instructions}>
          Present this QR pass or ticket code at the entrance scanner for attendance entry.
        </Text>
      </View>

      <TouchableOpacity style={[styles.primaryButton, { backgroundColor: COLORS.secondary, marginTop: 18 }]} onPress={handleDownload}>
        <Text style={styles.buttonText}>Download / Save Entry Pass</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.primaryButton, { marginTop: 10 }]} onPress={() => navigation.navigate('Events')}>
        <Text style={styles.buttonText}>Back to Dashboard</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  ticketCard: { backgroundColor: COLORS.white, width: '100%', padding: 24, borderRadius: 20, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 4 }, shadowRadius: 10, elevation: 4, borderWidth: 1, borderColor: '#F1F5F9' },
  cardHeader: { alignItems: 'center', marginBottom: 12 },
  collegeBadge: { fontSize: 10, fontWeight: '800', color: COLORS.primary, letterSpacing: 0.8, marginBottom: 6 },
  eventTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.darkNavy, textAlign: 'center', marginBottom: 2 },
  eventCategory: { fontSize: 12, color: COLORS.textLight, fontWeight: '600' },
  eventDetailsBox: { backgroundColor: '#F8FAFC', width: '100%', padding: 12, borderRadius: 10, alignItems: 'center', marginVertical: 10 },
  eventDate: { fontSize: 13, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 4 },
  studentInfo: { fontSize: 13, color: COLORS.textMain, fontWeight: '600' },
  deptInfo: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  roleBadge: { backgroundColor: COLORS.primary, paddingVertical: 4, paddingHorizontal: 12, borderRadius: 12, marginVertical: 6 },
  roleText: { color: COLORS.white, fontWeight: 'bold', fontSize: 11 },
  qrContainer: { padding: 12, backgroundColor: COLORS.white, borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.05, elevation: 2, marginVertical: 12 },
  qrCode: { width: 190, height: 190 },
  codeContainer: { backgroundColor: '#EFF6FF', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, marginVertical: 6, alignItems: 'center', width: '100%', borderWidth: 1, borderColor: '#BFDBFE' },
  codeLabel: { fontSize: 11, color: COLORS.textLight, fontWeight: '600' },
  codeValue: { fontSize: 15, fontWeight: '800', color: COLORS.primary, letterSpacing: 1, marginTop: 2 },
  instructions: { fontSize: 12, color: COLORS.textLight, fontStyle: 'italic', textAlign: 'center', marginTop: 8 },
  primaryButton: { backgroundColor: COLORS.darkNavy, paddingVertical: 14, borderRadius: 10, alignItems: 'center', width: '100%' },
  buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  errorText: { color: COLORS.error }
});
