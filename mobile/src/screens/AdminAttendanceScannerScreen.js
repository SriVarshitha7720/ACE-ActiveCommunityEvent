import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { COLORS } from '../theme/colors';
import api from '../api';

export default function AdminAttendanceScannerScreen({ route, navigation }) {
  const [ticketInput, setTicketInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [recentScans, setRecentScans] = useState([]);

  const handleVerify = async (codeToVerify) => {
    const code = (codeToVerify || ticketInput).trim();
    if (!code) {
      Alert.alert('Error', 'Please enter a ticket code or paste the scanned QR payload.');
      return;
    }

    setLoading(true);
    setScanResult(null);

    try {
      let payload = { ticketCode: code };
      // Check if it's JSON from a QR code
      if (code.startsWith('{') && code.endsWith('}')) {
        try {
          const parsed = JSON.parse(code);
          payload = { qrData: parsed };
        } catch (e) {
          payload = { ticketCode: code };
        }
      }

      const { data } = await api.post('/events/verify-attendance', payload);

      setScanResult({
        success: true,
        message: data.message,
        student: data.student,
        role: data.role,
        eventTitle: data.eventTitle,
        attendedAt: data.attendedAt
      });

      setRecentScans(prev => [
        {
          id: Date.now().toString(),
          name: data.student?.name || 'Student',
          rollNumber: data.student?.rollNumber || 'N/A',
          time: new Date(data.attendedAt || Date.now()).toLocaleTimeString(),
          success: true
        },
        ...prev.slice(0, 9)
      ]);

      setTicketInput('');
    } catch (error) {
      const errData = error.response?.data;
      if (error.response?.status === 409) {
        // Duplicate entry
        setScanResult({
          duplicate: true,
          message: errData?.message || 'DUPLICATE ENTRY DETECTED!',
          student: errData?.student,
          attendedAt: errData?.attendedAt
        });
      } else {
        Alert.alert('Verification Failed', errData?.message || error.message || 'Invalid ticket pass');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>🎟️ QR Ticket & Attendance Verification</Text>
        <Text style={styles.subtitle}>
          Scan participant QR code or enter ticket pass code to admit attendees and prevent duplicate entries.
        </Text>
      </View>

      <View style={styles.inputCard}>
        <Text style={styles.inputLabel}>Scan Payload or Ticket Code</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. ACE-B7A2-L09X or paste QR data"
          value={ticketInput}
          onChangeText={setTicketInput}
          autoCapitalize="characters"
        />

        <TouchableOpacity 
          style={styles.verifyBtn} 
          onPress={() => handleVerify()} 
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.verifyBtnText}>Verify & Admit Attendee</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Result Card */}
      {scanResult && (
        <View style={[styles.resultCard, scanResult.duplicate ? styles.duplicateBorder : styles.successBorder]}>
          <Text style={[styles.resultStatus, { color: scanResult.duplicate ? COLORS.error : '#10B981' }]}>
            {scanResult.duplicate ? '⚠️ DUPLICATE ENTRY BLOCKED' : '✅ ADMISSION APPROVED'}
          </Text>
          <Text style={styles.resultMsg}>{scanResult.message}</Text>

          {scanResult.student && (
            <View style={styles.studentInfoBox}>
              <Text style={styles.studentName}>👤 {scanResult.student.name}</Text>
              <Text style={styles.studentDetail}>Roll: {scanResult.student.rollNumber || 'N/A'}</Text>
              <Text style={styles.studentDetail}>Dept: {scanResult.student.department || 'N/A'}</Text>
              {scanResult.role && <Text style={styles.studentDetail}>Pass Type: {scanResult.role}</Text>}
              {scanResult.attendedAt && (
                <Text style={styles.studentDetail}>
                  Checked-in: {new Date(scanResult.attendedAt).toLocaleTimeString()}
                </Text>
              )}
            </View>
          )}
        </View>
      )}

      {/* Recent Scans Log */}
      {recentScans.length > 0 && (
        <View style={styles.logCard}>
          <Text style={styles.logTitle}>Recent Verified Attendees</Text>
          {recentScans.map(item => (
            <View key={item.id} style={styles.logItem}>
              <View>
                <Text style={styles.logName}>{item.name}</Text>
                <Text style={styles.logRoll}>{item.rollNumber}</Text>
              </View>
              <Text style={styles.logTime}>{item.time} ✓</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  headerCard: { backgroundColor: COLORS.darkNavy, padding: 20, borderRadius: 16, marginBottom: 16 },
  title: { fontSize: 20, fontWeight: 'bold', color: COLORS.white, marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#94A3B8', lineHeight: 18 },
  inputCard: { backgroundColor: COLORS.white, padding: 18, borderRadius: 14, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, elevation: 2 },
  inputLabel: { fontSize: 14, fontWeight: '700', color: COLORS.darkNavy, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 12, fontSize: 15, marginBottom: 12, backgroundColor: '#F8FAFC' },
  verifyBtn: { backgroundColor: COLORS.primary, padding: 14, borderRadius: 10, alignItems: 'center' },
  verifyBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  resultCard: { backgroundColor: COLORS.white, padding: 18, borderRadius: 14, marginBottom: 16, borderWidth: 2, shadowColor: '#000', shadowOpacity: 0.06, elevation: 3 },
  successBorder: { borderColor: '#10B981' },
  duplicateBorder: { borderColor: COLORS.error },
  resultStatus: { fontSize: 18, fontWeight: 'bold', marginBottom: 6 },
  resultMsg: { fontSize: 14, color: COLORS.textMain, marginBottom: 12 },
  studentInfoBox: { backgroundColor: '#F1F5F9', padding: 12, borderRadius: 8 },
  studentName: { fontSize: 16, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 4 },
  studentDetail: { fontSize: 13, color: COLORS.textLight, marginTop: 2 },
  logCard: { backgroundColor: COLORS.white, padding: 16, borderRadius: 14, shadowColor: '#000', shadowOpacity: 0.04, elevation: 1 },
  logTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 12 },
  logItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  logName: { fontSize: 14, fontWeight: '600', color: COLORS.darkNavy },
  logRoll: { fontSize: 12, color: COLORS.textLight },
  logTime: { fontSize: 12, color: '#10B981', fontWeight: 'bold' }
});
