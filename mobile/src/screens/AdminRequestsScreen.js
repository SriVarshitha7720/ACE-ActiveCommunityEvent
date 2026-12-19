import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { COLORS } from '../theme/colors';
import api from '../api';

const RESOURCE_LABELS = {
  seminar_hall: '🏛️ Seminar Hall Booking',
  projector: '📽️ Projector & AV Equipment',
  lab_access: '🔬 Lab Access',
  technical_support: '🛠️ Technical Support',
  complaint: '📣 Student Complaint',
  faculty_comm: '🎓 Faculty Communication'
};

export default function AdminRequestsScreen() {
  const [requests, setRequests] = useState({ 
    resourceRequests: [], 
    emailRequests: [], 
    clubRequests: [], 
    eventRequests: [] 
  });
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const { data } = await api.get('/requests/admin/all');
      setRequests(data);
    } catch (error) {
      console.log('Error fetching requests:', error);
      Alert.alert('Error', 'Failed to fetch requests');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAction = async (type, id, status) => {
    try {
      await api.put(`/requests/admin/${type}/${id}`, { 
        status, 
        adminComment: status === 'approved' ? 'Approved by Admin' : 'Rejected based on campus policy' 
      });
      Alert.alert('Success', `Request ${status} successfully!`);
      fetchRequests(); // Refresh
    } catch (error) {
      Alert.alert('Error', 'Failed to update request');
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }} />;
  }

  const renderResourceCard = (item) => (
    <View key={item._id} style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.badgeLabel}>{RESOURCE_LABELS[item.requestType] || item.requestType}</Text>
        <Text style={styles.urgencyText}>Urgency: {item.urgency?.toUpperCase()}</Text>
      </View>
      <Text style={styles.userName}>{item.userId?.name} ({item.userId?.department || 'Student'})</Text>
      <Text style={styles.rollText}>Roll: {item.userId?.rollNumber || 'N/A'} • {item.userId?.email}</Text>
      <Text style={styles.requestDetail}><Text style={styles.bold}>Subject:</Text> {item.title}</Text>
      <Text style={styles.reason}><Text style={styles.bold}>Details:</Text> {item.description}</Text>
      {item.dateNeeded && (
        <Text style={styles.dateNeeded}>Date Needed: {new Date(item.dateNeeded).toLocaleDateString()}</Text>
      )}

      <View style={styles.buttonGroup}>
        <TouchableOpacity style={[styles.btn, styles.approveBtn]} onPress={() => handleAction('resource', item._id, 'approved')}>
          <Text style={styles.btnText}>Approve Request</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.rejectBtn]} onPress={() => handleAction('resource', item._id, 'rejected')}>
          <Text style={styles.btnText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderRequestCard = (item, type) => (
    <View key={item._id} style={styles.card}>
      <Text style={styles.userName}>{item.userId?.name} ({item.userId?.email})</Text>
      
      {type === 'email' && (
        <Text style={styles.requestDetail}>Wants to change email to: <Text style={styles.bold}>{item.newEmail}</Text></Text>
      )}
      {type === 'club' && (
        <Text style={styles.requestDetail}>Wants to leave club: <Text style={styles.bold}>{item.clubId?.name}</Text></Text>
      )}
      {type === 'event' && (
        <Text style={styles.requestDetail}>Wants to cancel registration for: <Text style={styles.bold}>{item.eventId?.title}</Text></Text>
      )}
      
      <Text style={styles.reason}>Reason: "{item.reason}"</Text>
      
      <View style={styles.buttonGroup}>
        <TouchableOpacity style={[styles.btn, styles.approveBtn]} onPress={() => handleAction(type, item._id, 'approved')}>
          <Text style={styles.btnText}>Approve</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.rejectBtn]} onPress={() => handleAction(type, item._id, 'rejected')}>
          <Text style={styles.btnText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Resource & Lab Requests */}
      <Text style={styles.sectionTitle}>
        🏛️ Resource, Lab & Complaint Requests ({requests.resourceRequests?.length || 0})
      </Text>
      {!requests.resourceRequests || requests.resourceRequests.length === 0 ? (
        <Text style={styles.empty}>No pending resource requests.</Text>
      ) : (
        requests.resourceRequests.map(item => renderResourceCard(item))
      )}

      {/* Email Change Requests */}
      <Text style={styles.sectionTitle}>Email Change Requests ({requests.emailRequests?.length || 0})</Text>
      {!requests.emailRequests || requests.emailRequests.length === 0 ? (
        <Text style={styles.empty}>No pending email requests.</Text>
      ) : (
        requests.emailRequests.map(item => renderRequestCard(item, 'email'))
      )}

      {/* Club Leave Requests */}
      <Text style={styles.sectionTitle}>Club Leave Requests ({requests.clubRequests?.length || 0})</Text>
      {!requests.clubRequests || requests.clubRequests.length === 0 ? (
        <Text style={styles.empty}>No pending club leave requests.</Text>
      ) : (
        requests.clubRequests.map(item => renderRequestCard(item, 'club'))
      )}

      {/* Event Cancel Requests */}
      <Text style={styles.sectionTitle}>Event Cancel Requests ({requests.eventRequests?.length || 0})</Text>
      {!requests.eventRequests || requests.eventRequests.length === 0 ? (
        <Text style={styles.empty}>No pending event cancel requests.</Text>
      ) : (
        requests.eventRequests.map(item => renderRequestCard(item, 'event'))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 15 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.darkNavy, marginTop: 18, marginBottom: 10 },
  card: { backgroundColor: COLORS.white, padding: 16, borderRadius: 12, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, elevation: 2, borderWidth: 1, borderColor: '#F1F5F9' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  badgeLabel: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  urgencyText: { fontSize: 11, fontWeight: 'bold', color: '#D97706' },
  userName: { fontSize: 15, fontWeight: 'bold', color: COLORS.darkNavy },
  rollText: { fontSize: 12, color: COLORS.textLight, marginBottom: 6 },
  requestDetail: { fontSize: 13, color: COLORS.textMain, marginTop: 4 },
  bold: { fontWeight: 'bold', color: COLORS.darkNavy },
  reason: { fontSize: 13, color: COLORS.textMain, marginTop: 4, lineHeight: 18 },
  dateNeeded: { fontSize: 12, color: COLORS.primary, marginTop: 4, fontWeight: '600' },
  buttonGroup: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 14, gap: 8 },
  btn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  approveBtn: { backgroundColor: '#10B981' },
  rejectBtn: { backgroundColor: COLORS.error },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 12 },
  empty: { color: COLORS.textLight, fontStyle: 'italic', marginBottom: 10 }
});
