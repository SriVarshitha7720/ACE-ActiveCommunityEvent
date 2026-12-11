import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS } from '../theme/colors';
import api from '../api';

const REQUEST_TYPES = [
  { key: 'seminar_hall', label: '🏛️ Seminar Hall Booking' },
  { key: 'projector', label: '📽️ Projector & AV Request' },
  { key: 'lab_access', label: '🔬 Lab Access Request' },
  { key: 'technical_support', label: '🛠️ Technical Support' },
  { key: 'complaint', label: '📣 Student Complaint' },
  { key: 'faculty_comm', label: '🎓 Faculty Communication' },
];

export default function ResourceRequestsScreen({ navigation }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  // Form State
  const [selectedType, setSelectedType] = useState('seminar_hall');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dateNeeded, setDateNeeded] = useState('');
  const [urgency, setUrgency] = useState('medium');
  const [submitting, setSubmitting] = useState(false);

  const fetchMyRequests = async () => {
    try {
      const { data } = await api.get('/requests/my-requests');
      setRequests(data.resourceRequests || []);
    } catch (e) {
      console.log('Error fetching requests:', e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMyRequests();
    }, [])
  );

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Error', 'Please provide a title and details for your request.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/requests/resource', {
        requestType: selectedType,
        title,
        description,
        dateNeeded: dateNeeded || undefined,
        urgency
      });

      Alert.alert('Success', 'Your request has been submitted to administration!');
      setModalVisible(false);
      setTitle('');
      setDescription('');
      setDateNeeded('');
      fetchMyRequests();
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status) => {
    if (status === 'approved') return '#10B981';
    if (status === 'rejected') return COLORS.error;
    return '#F59E0B'; // Pending
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      {/* Header Info */}
      <View style={styles.bannerCard}>
        <Text style={styles.bannerTitle}>Structured Campus Requests</Text>
        <Text style={styles.bannerSubtitle}>
          Reserve seminar halls, projectors, lab access, request technical assistance, or lodge student inquiries directly.
        </Text>
        <TouchableOpacity style={styles.newRequestBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.newRequestBtnText}>+ New Resource Request</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionHeading}>My Submitted Requests ({requests.length})</Text>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 20 }} />
      ) : requests.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>📝</Text>
          <Text style={styles.emptyText}>You haven't submitted any resource requests yet.</Text>
          <Text style={styles.emptySubText}>Tap "+ New Resource Request" to book equipment or labs.</Text>
        </View>
      ) : (
        requests.map(req => (
          <View key={req._id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardType}>
                {REQUEST_TYPES.find(t => t.key === req.requestType)?.label || req.requestType}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(req.status) }]}>
                <Text style={styles.statusText}>{req.status.toUpperCase()}</Text>
              </View>
            </View>

            <Text style={styles.cardTitle}>{req.title}</Text>
            <Text style={styles.cardDesc}>{req.description}</Text>

            <View style={styles.cardFooter}>
              <Text style={styles.cardDate}>
                Requested: {new Date(req.createdAt).toLocaleDateString()}
              </Text>
              {req.dateNeeded && (
                <Text style={styles.cardNeeded}>
                  For: {new Date(req.dateNeeded).toLocaleDateString()}
                </Text>
              )}
            </View>

            {req.adminComment ? (
              <View style={styles.adminCommentBox}>
                <Text style={styles.adminCommentLabel}>Admin Response:</Text>
                <Text style={styles.adminCommentText}>{req.adminComment}</Text>
              </View>
            ) : null}
          </View>
        ))
      )}

      {/* New Request Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalHeader}>New Resource Request</Text>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Select Request Type</Text>
              <View style={styles.typeSelector}>
                {REQUEST_TYPES.map(t => (
                  <TouchableOpacity
                    key={t.key}
                    style={[styles.typePill, selectedType === t.key && styles.typePillActive]}
                    onPress={() => setSelectedType(t.key)}
                  >
                    <Text style={[styles.typePillText, selectedType === t.key && styles.typePillTextActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Subject / Purpose *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Project Presentation for 3rd Year CSE"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.fieldLabel}>Required Date (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                value={dateNeeded}
                onChangeText={setDateNeeded}
              />

              <Text style={styles.fieldLabel}>Detailed Requirements *</Text>
              <TextInput
                style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
                placeholder="Specify lab number, equipment details, software requirements, or duration..."
                value={description}
                onChangeText={setDescription}
                multiline
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.submitBtn, submitting && { opacity: 0.6 }]} 
                  onPress={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.submitBtnText}>Submit Request</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.cancelBtn} 
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  bannerCard: { backgroundColor: COLORS.darkNavy, padding: 20, borderRadius: 16, marginBottom: 20 },
  bannerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.white, marginBottom: 6 },
  bannerSubtitle: { fontSize: 13, color: '#94A3B8', lineHeight: 18, marginBottom: 16 },
  newRequestBtn: { backgroundColor: COLORS.primary, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  newRequestBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  sectionHeading: { fontSize: 18, fontWeight: '800', color: COLORS.darkNavy, marginBottom: 12 },
  emptyCard: { backgroundColor: COLORS.white, padding: 30, borderRadius: 16, alignItems: 'center', marginTop: 10 },
  emptyIcon: { fontSize: 40, marginBottom: 8 },
  emptyText: { fontSize: 15, fontWeight: '600', color: COLORS.textMain, textAlign: 'center' },
  emptySubText: { fontSize: 13, color: COLORS.textLight, textAlign: 'center', marginTop: 4 },
  card: { backgroundColor: COLORS.white, padding: 16, borderRadius: 14, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardType: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  statusBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8 },
  statusText: { color: COLORS.white, fontSize: 10, fontWeight: 'bold' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 6 },
  cardDesc: { fontSize: 13, color: COLORS.textMain, lineHeight: 18, marginBottom: 10 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8 },
  cardDate: { fontSize: 11, color: COLORS.textLight },
  cardNeeded: { fontSize: 11, color: COLORS.primary, fontWeight: '600' },
  adminCommentBox: { marginTop: 10, backgroundColor: '#EFF6FF', padding: 10, borderRadius: 8, borderLeftWidth: 3, borderLeftColor: COLORS.primary },
  adminCommentLabel: { fontSize: 11, fontWeight: 'bold', color: COLORS.darkNavy },
  adminCommentText: { fontSize: 12, color: COLORS.textMain, marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: COLORS.white, borderRadius: 18, padding: 20, maxHeight: '85%' },
  modalHeader: { fontSize: 18, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 16, textAlign: 'center' },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: COLORS.darkNavy, marginBottom: 6, marginTop: 10 },
  typeSelector: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  typePill: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#F1F5F9', marginBottom: 4 },
  typePillActive: { backgroundColor: COLORS.primary },
  typePillText: { fontSize: 12, color: COLORS.textMain, fontWeight: '600' },
  typePillTextActive: { color: COLORS.white },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 14, backgroundColor: '#F8FAFC' },
  modalButtons: { marginTop: 18 },
  submitBtn: { backgroundColor: COLORS.primary, padding: 13, borderRadius: 10, alignItems: 'center' },
  submitBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  cancelBtn: { padding: 12, alignItems: 'center', marginTop: 4 },
  cancelBtnText: { color: COLORS.textLight, fontWeight: '600' }
});
