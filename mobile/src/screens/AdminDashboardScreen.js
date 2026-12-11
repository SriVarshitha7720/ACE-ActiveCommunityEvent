import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { AuthContext } from '../store/AuthContext';
import { COLORS } from '../theme/colors';
import api from '../api';

const EVENT_CATEGORIES = ['Technical', 'Hackathon', 'Cultural', 'Sports', 'Workshop', 'Seminar', 'General'];
const CLUB_CATEGORIES = ['Technical', 'Cultural', 'Sports', 'Photography', 'Innovation', 'General'];
const NOTIF_TYPES = [
  { key: 'exam', label: '📚 Exam Notification' },
  { key: 'event', label: '🎟️ Event Reminder' },
  { key: 'placement', label: '💼 Placement Drive' },
  { key: 'alert', label: '⚠️ Urgent Campus Alert' },
  { key: 'general', label: '📢 General Announcement' }
];

export default function AdminDashboardScreen({ navigation }) {
  const { logout } = useContext(AuthContext);
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // Modals Visibility
  const [isEventModalVisible, setIsEventModalVisible] = useState(false);
  const [isClubModalVisible, setIsClubModalVisible] = useState(false);
  const [isNotifModalVisible, setIsNotifModalVisible] = useState(false);

  // Event Form State
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLoc, setEventLoc] = useState('');
  const [eventImg, setEventImg] = useState('');
  const [eventCategory, setEventCategory] = useState('Technical');
  const [eventDept, setEventDept] = useState('All');
  const [eventMinYear, setEventMinYear] = useState('1');
  const [eventMinCGPA, setEventMinCGPA] = useState('0');
  const [eventMaxSlots, setEventMaxSlots] = useState('100');
  const [isPaid, setIsPaid] = useState(false);
  const [eventPrice, setEventPrice] = useState('');
  const [upiId, setUpiId] = useState('');
  const [driveLink, setDriveLink] = useState('');

  // Club Form State
  const [clubName, setClubName] = useState('');
  const [clubDesc, setClubDesc] = useState('');
  const [clubCategory, setClubCategory] = useState('Technical');
  const [clubImg, setClubImg] = useState('');

  // Notification Form State
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifType, setNotifType] = useState('exam');
  const [notifDept, setNotifDept] = useState('All');

  const fetchAnalytics = async () => {
    try {
      const { data } = await api.get('/admin/analytics');
      setAnalytics(data);
    } catch (e) {
      console.log('Error fetching analytics:', e);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleCreateEvent = async () => {
    if (!eventTitle || !eventDesc || !eventDate || !eventLoc) {
      Alert.alert('Error', 'Please fill title, description, date, and venue.');
      return;
    }
    try {
      const depts = eventDept.split(',').map(d => d.trim());
      await api.post('/admin/events', {
        title: eventTitle,
        description: eventDesc,
        date: eventDate,
        location: eventLoc,
        category: eventCategory,
        maxSlots: parseInt(eventMaxSlots) || 100,
        imageUrl: eventImg || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=500',
        isPaid,
        price: parseFloat(eventPrice) || 0,
        upiId: upiId || 'college@upi',
        driveLink,
        eligibility: {
          department: depts[0] || 'All',
          allowedDepartments: depts,
          minYear: parseInt(eventMinYear) || 1,
          minCGPA: parseFloat(eventMinCGPA) || 0
        }
      });
      Alert.alert('Success', 'Intelligent Event created successfully!');
      setIsEventModalVisible(false);
      fetchAnalytics();
      // Reset form
      setEventTitle(''); setEventDesc(''); setEventDate(''); setEventLoc(''); setEventPrice('');
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to create event');
    }
  };

  const handleCreateClub = async () => {
    if (!clubName || !clubDesc) {
      Alert.alert('Error', 'Please fill name and description.');
      return;
    }
    try {
      await api.post('/clubs', {
        name: clubName,
        description: clubDesc,
        category: clubCategory,
        imageUrl: clubImg || 'https://images.unsplash.com/photo-1515879212627-48761241328a?w=500'
      });
      Alert.alert('Success', 'Club registered successfully!');
      setIsClubModalVisible(false);
      fetchAnalytics();
      setClubName(''); setClubDesc('');
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to create club');
    }
  };

  const handleBroadcastNotif = async () => {
    if (!notifTitle || !notifMessage) {
      Alert.alert('Error', 'Please enter title and message.');
      return;
    }
    try {
      await api.post('/notifications', {
        title: notifTitle,
        message: notifMessage,
        type: notifType,
        department: notifDept,
        priority: notifType === 'alert' || notifType === 'exam' ? 'high' : 'normal'
      });
      Alert.alert('Success', 'Notification broadcasted to students!');
      setIsNotifModalVisible(false);
      setNotifTitle(''); setNotifMessage('');
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to broadcast notification');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.welcome}>Admin Command Center</Text>
            <Text style={styles.subtitle}>ACE Campus Management & Operations</Text>
          </View>
          <TouchableOpacity style={styles.topLogoutBtn} onPress={logout}>
            <Text style={styles.topLogoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Analytics Overview Cards */}
      <View style={styles.analyticsSection}>
        <Text style={styles.sectionHeading}>Campus Analytics</Text>
        {loadingAnalytics ? (
          <ActivityIndicator color={COLORS.primary} />
        ) : (
          <View style={styles.analyticsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{analytics?.totalStudents || 0}</Text>
              <Text style={styles.statLabel}>Students</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{analytics?.totalEvents || 0}</Text>
              <Text style={styles.statLabel}>Active Events</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{analytics?.totalRegistrations || 0}</Text>
              <Text style={styles.statLabel}>Registrations</Text>
            </View>
            <View style={[styles.statCard, analytics?.pendingRequests > 0 && styles.statHighlight]}>
              <Text style={[styles.statNumber, analytics?.pendingRequests > 0 && { color: COLORS.error }]}>
                {analytics?.pendingRequests || 0}
              </Text>
              <Text style={styles.statLabel}>Pending Requests</Text>
            </View>
          </View>
        )}
      </View>

      {/* Action Cards */}
      <View style={styles.actionsGrid}>
        <Text style={styles.sectionHeading}>Management Actions</Text>

        {/* Scan & Verify Attendance */}
        <TouchableOpacity 
          style={[styles.card, styles.highlightCard]} 
          onPress={() => navigation.navigate('AdminAttendanceScanner')}
        >
          <Text style={styles.cardIcon}>🎟️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Scan & Verify QR Attendance</Text>
            <Text style={styles.cardDesc}>Admit participants, scan QR codes, prevent duplicate check-ins</Text>
          </View>
          <Text style={styles.arrowIcon}>→</Text>
        </TouchableOpacity>

        {/* Post Event */}
        <TouchableOpacity style={styles.card} onPress={() => setIsEventModalVisible(true)}>
          <Text style={styles.cardIcon}>📅</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Post Intelligent Event</Text>
            <Text style={styles.cardDesc}>Set CGPA criteria, department eligibility, max slots, and fees</Text>
          </View>
          <Text style={styles.arrowIcon}>+</Text>
        </TouchableOpacity>

        {/* Post Club */}
        <TouchableOpacity style={styles.card} onPress={() => setIsClubModalVisible(true)}>
          <Text style={styles.cardIcon}>🛡️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Register Student Club</Text>
            <Text style={styles.cardDesc}>Create technical, cultural, sports, or innovation clubs</Text>
          </View>
          <Text style={styles.arrowIcon}>+</Text>
        </TouchableOpacity>

        {/* Broadcast Notification */}
        <TouchableOpacity style={styles.card} onPress={() => setIsNotifModalVisible(true)}>
          <Text style={styles.cardIcon}>📢</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Broadcast Announcement</Text>
            <Text style={styles.cardDesc}>Publish exam timetables, placement notices, or campus alerts</Text>
          </View>
          <Text style={styles.arrowIcon}>📢</Text>
        </TouchableOpacity>

        {/* View Requests */}
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('AdminRequests')}>
          <Text style={styles.cardIcon}>📝</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Review Pending Requests</Text>
            <Text style={styles.cardDesc}>
              Approve lab access, seminar hall bookings, complaints, and leave requests
            </Text>
          </View>
          {analytics?.pendingRequests > 0 && (
            <View style={styles.counterBadge}>
              <Text style={styles.counterText}>{analytics.pendingRequests}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Create Event Modal */}
      <Modal visible={isEventModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create Intelligent Event</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Event Title *</Text>
              <TextInput style={styles.input} placeholder="e.g. National Hackathon 2026" value={eventTitle} onChangeText={setEventTitle} />

              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.selectorRow}>
                {EVENT_CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.selectorPill, eventCategory === cat && styles.selectorPillActive]}
                    onPress={() => setEventCategory(cat)}
                  >
                    <Text style={[styles.selectorPillText, eventCategory === cat && styles.selectorPillTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Description *</Text>
              <TextInput style={[styles.input, { height: 70 }]} placeholder="Event overview and schedule..." value={eventDesc} onChangeText={setEventDesc} multiline />

              <Text style={styles.inputLabel}>Date (YYYY-MM-DD) *</Text>
              <TextInput style={styles.input} placeholder="2026-11-15" value={eventDate} onChangeText={setEventDate} />

              <Text style={styles.inputLabel}>Venue / Location *</Text>
              <TextInput style={styles.input} placeholder="Main Auditorium or CS Lab 3" value={eventLoc} onChangeText={setEventLoc} />

              {/* Eligibility Settings */}
              <Text style={[styles.inputLabel, { color: COLORS.primary, fontWeight: '800', marginTop: 10 }]}>
                🎯 Intelligent Eligibility Settings
              </Text>
              
              <Text style={styles.inputLabel}>Allowed Departments (comma separated, or All)</Text>
              <TextInput style={styles.input} placeholder="e.g. Computer Science, IT or All" value={eventDept} onChangeText={setEventDept} />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Min Year (1-4)</Text>
                  <TextInput style={styles.input} placeholder="1" keyboardType="numeric" value={eventMinYear} onChangeText={setEventMinYear} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Min CGPA (e.g. 7.0)</Text>
                  <TextInput style={styles.input} placeholder="0" keyboardType="numeric" value={eventMinCGPA} onChangeText={setEventMinCGPA} />
                </View>
              </View>

              <Text style={styles.inputLabel}>Maximum Slots / Capacity Limit</Text>
              <TextInput style={styles.input} placeholder="100" keyboardType="numeric" value={eventMaxSlots} onChangeText={setEventMaxSlots} />

              <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 10 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.darkNavy, marginRight: 10 }}>Is Paid Event?</Text>
                <TouchableOpacity 
                  style={{ paddingVertical: 6, paddingHorizontal: 16, backgroundColor: isPaid ? COLORS.primary : '#E2E8F0', borderRadius: 6 }}
                  onPress={() => setIsPaid(!isPaid)}
                >
                  <Text style={{ color: isPaid ? COLORS.white : COLORS.textMain, fontWeight: 'bold' }}>{isPaid ? 'YES (PAID)' : 'NO (FREE)'}</Text>
                </TouchableOpacity>
              </View>

              {isPaid && (
                <>
                  <Text style={styles.inputLabel}>Ticket Price (INR) *</Text>
                  <TextInput style={styles.input} placeholder="100" keyboardType="numeric" value={eventPrice} onChangeText={setEventPrice} />
                  <Text style={styles.inputLabel}>UPI ID for Direct Transfers *</Text>
                  <TextInput style={styles.input} placeholder="college@upi" value={upiId} onChangeText={setUpiId} />
                </>
              )}

              <Text style={styles.inputLabel}>Poster Image URL (Optional)</Text>
              <TextInput style={styles.input} placeholder="https://..." value={eventImg} onChangeText={setEventImg} />

              <TouchableOpacity style={styles.submitBtn} onPress={handleCreateEvent}>
                <Text style={styles.submitBtnText}>Publish Event</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsEventModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Create Club Modal */}
      <Modal visible={isClubModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Register New Student Club</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Club Name *</Text>
              <TextInput style={styles.input} placeholder="e.g. AI & Robotics Society" value={clubName} onChangeText={setClubName} />

              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.selectorRow}>
                {CLUB_CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.selectorPill, clubCategory === cat && styles.selectorPillActive]}
                    onPress={() => setClubCategory(cat)}
                  >
                    <Text style={[styles.selectorPillText, clubCategory === cat && styles.selectorPillTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Description *</Text>
              <TextInput style={[styles.input, { height: 80 }]} placeholder="Club vision, activities, and goals..." value={clubDesc} onChangeText={setClubDesc} multiline />

              <TouchableOpacity style={styles.submitBtn} onPress={handleCreateClub}>
                <Text style={styles.submitBtnText}>Register Club</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsClubModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Broadcast Announcement Modal */}
      <Modal visible={isNotifModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Broadcast Campus Announcement</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Notification Type</Text>
              <View style={styles.selectorRow}>
                {NOTIF_TYPES.map(t => (
                  <TouchableOpacity
                    key={t.key}
                    style={[styles.selectorPill, notifType === t.key && styles.selectorPillActive]}
                    onPress={() => setNotifType(t.key)}
                  >
                    <Text style={[styles.selectorPillText, notifType === t.key && styles.selectorPillTextActive]}>{t.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Target Department (or All)</Text>
              <TextInput style={styles.input} placeholder="All or Computer Science" value={notifDept} onChangeText={setNotifDept} />

              <Text style={styles.inputLabel}>Announcement Title *</Text>
              <TextInput style={styles.input} placeholder="e.g. Mid-Term Examination Schedule" value={notifTitle} onChangeText={setNotifTitle} />

              <Text style={styles.inputLabel}>Full Message *</Text>
              <TextInput style={[styles.input, { height: 80 }]} placeholder="Provide detailed instructions or exam guidelines..." value={notifMessage} onChangeText={setNotifMessage} multiline />

              <TouchableOpacity style={styles.submitBtn} onPress={handleBroadcastNotif}>
                <Text style={styles.submitBtnText}>Send Notification Broadcast</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsNotifModalVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: 20, backgroundColor: COLORS.darkNavy, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  welcome: { fontSize: 22, fontWeight: 'bold', color: COLORS.white },
  subtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  topLogoutBtn: { backgroundColor: COLORS.error, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  topLogoutText: { color: COLORS.white, fontWeight: 'bold', fontSize: 12 },
  analyticsSection: { padding: 16 },
  sectionHeading: { fontSize: 16, fontWeight: '800', color: COLORS.darkNavy, marginBottom: 12 },
  analyticsGrid: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  statCard: { backgroundColor: COLORS.white, width: '48%', padding: 16, borderRadius: 12, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, elevation: 2, borderWidth: 1, borderColor: '#F1F5F9', marginBottom: 8 },
  statHighlight: { borderColor: '#FCA5A5', backgroundColor: '#FFF5F5' },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: COLORS.darkNavy },
  statLabel: { fontSize: 12, color: COLORS.textLight, marginTop: 4 },
  actionsGrid: { paddingHorizontal: 16 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 16, borderRadius: 14, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, elevation: 2, borderWidth: 1, borderColor: '#F1F5F9' },
  highlightCard: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1.5 },
  cardIcon: { fontSize: 28, marginRight: 14 },
  cardTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.darkNavy },
  cardDesc: { fontSize: 12, color: COLORS.textLight, marginTop: 2, lineHeight: 16 },
  arrowIcon: { fontSize: 18, color: COLORS.primary, fontWeight: 'bold', marginLeft: 8 },
  counterBadge: { backgroundColor: COLORS.error, width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  counterText: { color: COLORS.white, fontWeight: 'bold', fontSize: 11 },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 16 },
  modalContent: { backgroundColor: COLORS.white, borderRadius: 18, padding: 20, maxHeight: '88%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 14, textAlign: 'center' },
  inputLabel: { fontSize: 12, fontWeight: '700', color: COLORS.darkNavy, marginBottom: 4, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, fontSize: 14, backgroundColor: '#F8FAFC' },
  selectorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  selectorPill: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 6, backgroundColor: '#F1F5F9', marginBottom: 4 },
  selectorPillActive: { backgroundColor: COLORS.primary },
  selectorPillText: { fontSize: 11, fontWeight: '600', color: COLORS.textMain },
  selectorPillTextActive: { color: COLORS.white },
  submitBtn: { backgroundColor: COLORS.primary, padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 16 },
  submitBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  cancelBtn: { padding: 12, alignItems: 'center', marginTop: 4 },
  cancelBtnText: { color: COLORS.textLight, fontWeight: '600' }
});
