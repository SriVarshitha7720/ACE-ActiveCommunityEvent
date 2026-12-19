import React, { useContext, useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, Image, Linking, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../store/AuthContext';
import { COLORS } from '../theme/colors';
import api from '../api';
import { API_URL } from '../config';

const CustomImage = ({ uri, style }) => {
  const [error, setError] = useState(false);
  const fallback = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=500';
  
  return (
    <Image 
      source={{ uri: error ? fallback : (uri || fallback) }} 
      style={style} 
      onError={() => setError(true)} 
    />
  );
};

export default function HomeScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [events, setEvents] = useState([]);
  const [pastEvents, setPastEvents] = useState([]);
  const [trendingClubs, setTrendingClubs] = useState([]);
  const [examAlerts, setExamAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [backendOffline, setBackendOffline] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchDashboardData = async () => {
    try {
      const [upcomingRes, pastRes, clubsRes, notifRes] = await Promise.all([
        api.get('/events?type=upcoming'),
        api.get('/events?type=past'),
        api.get('/clubs'),
        api.get('/notifications?type=exam')
      ]);

      setEvents(upcomingRes.data || []);
      setPastEvents(pastRes.data || []);
      setTrendingClubs(clubsRes.data?.slice(0, 5) || []);
      setExamAlerts(notifRes.data?.slice(0, 2) || []);
      setBackendOffline(false);
    } catch (e) {
      if (e.response?.status === 401) return;
      console.log('Error loading dashboard data:', e);
      if (!e.response) {
        setBackendOffline(true);
      }
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  const filteredEvents = events.filter(event => 
    event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const deptRoomName = user?.department ? `${user.department.replace(/\s+/g, '_')}_Department` : 'Global_Campus';

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <ScrollView 
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Welcome Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Hi, {user?.name || 'Student'} 👋</Text>
              <Text style={styles.subtitle}>
                {user?.department || 'General'} Dept {user?.year ? `• Year ${user.year}` : ''} {user?.rollNumber ? `• ${user.rollNumber}` : ''}
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.aiHeaderBadge} 
              onPress={() => navigation.navigate('AIChat')}
            >
              <Text style={styles.aiBadgeText}>🤖 Ask AI</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View style={{ paddingHorizontal: 16, marginTop: -16 }}>
          <TextInput
            style={styles.searchBar}
            placeholder="🔍 Search events, venues, topics..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Backend Offline Banner */}
        {backendOffline && (
          <TouchableOpacity style={styles.offlineBanner} onPress={fetchDashboardData}>
            <Text style={styles.offlineTitle}>⚠️ Cannot reach ACE Backend ({API_URL})</Text>
            <Text style={styles.offlineSub}>
              Ensure backend is running (`npm start` in /backend) and your phone is on the same Wi-Fi. Tap to retry.
            </Text>
          </TouchableOpacity>
        )}

        {/* Quick Navigation Cards */}
        <View style={styles.quickNavSection}>
          <Text style={styles.sectionTitleSmall}>Quick Services</Text>
          <View style={styles.quickGrid}>
            <TouchableOpacity 
              style={styles.quickCard} 
              onPress={() => navigation.navigate('Chat', { roomName: deptRoomName, title: `${user?.department || 'Dept'} Hub` })}
            >
              <Text style={styles.quickEmoji}>🏢</Text>
              <Text style={styles.quickTitle}>Dept Chat</Text>
              <Text style={styles.quickSub}>Group Chat</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.quickCard} 
              onPress={() => navigation.navigate('ResourceRequests')}
            >
              <Text style={styles.quickEmoji}>📝</Text>
              <Text style={styles.quickTitle}>Resources</Text>
              <Text style={styles.quickSub}>Labs & Halls</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.quickCard} 
              onPress={() => navigation.navigate('ChatHub')}
            >
              <Text style={styles.quickEmoji}>💬</Text>
              <Text style={styles.quickTitle}>Chat Hub</Text>
              <Text style={styles.quickSub}>All Groups</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.quickCard} 
              onPress={() => navigation.navigate('Notifications')}
            >
              <Text style={styles.quickEmoji}>📚</Text>
              <Text style={styles.quickTitle}>Exams</Text>
              <Text style={styles.quickSub}>Updates</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Academic / Exam Notice Banner */}
        {examAlerts.length > 0 && (
          <TouchableOpacity 
            style={styles.alertBanner}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Text style={styles.alertEmoji}>🔔</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>{examAlerts[0].title}</Text>
              <Text style={styles.alertMsg} numberOfLines={1}>{examAlerts[0].message}</Text>
            </View>
            <Text style={styles.alertArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* Upcoming Events Carousel */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Upcoming Events</Text>
            <Text style={styles.sectionCount}>({filteredEvents.length})</Text>
          </View>

          {filteredEvents.length === 0 ? (
            <Text style={styles.emptyText}>No upcoming events match your search.</Text>
          ) : (
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingRight: 16 }}
            >
              {filteredEvents.map((event) => {
                const isEligible = event.userEligibility?.isEligible !== false;
                const minCGPA = event.eligibility?.minCGPA || 0;

                return (
                  <TouchableOpacity 
                    key={event._id} 
                    style={styles.carouselCard}
                    onPress={() => navigation.navigate('EventDetails', { event })}
                  >
                    <CustomImage uri={event.imageUrl} style={styles.carouselImage} />
                    
                    {/* Eligibility Pill */}
                    <View style={[styles.eligibilityTag, isEligible ? styles.tagEligible : styles.tagIneligible]}>
                      <Text style={styles.tagText}>{isEligible ? '✓ Eligible' : '⚠️ Criteria Req'}</Text>
                    </View>

                    <View style={styles.carouselOverlay}>
                      <Text style={styles.categoryBadge}>{event.category || 'General'}</Text>
                      <Text style={styles.carouselTitle} numberOfLines={1}>{event.title}</Text>
                      <Text style={styles.carouselText}>
                        📅 {new Date(event.date).toLocaleDateString()} • 📍 {event.location}
                      </Text>
                      
                      <View style={styles.cardInfoRow}>
                        <Text style={styles.slotsBadge}>
                          🎟️ {event.bookedSlots || event.registeredUsers?.length || 0} Registered
                        </Text>
                        {minCGPA > 0 && (
                          <Text style={styles.cgpaBadge}>CGPA ≥ {minCGPA}</Text>
                        )}
                        <Text style={[styles.priceBadge, event.isPaid ? styles.paidBadge : styles.freeBadge]}>
                          {event.isPaid ? `₹${event.price}` : 'FREE'}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Trending Clubs Highlights */}
        {trendingClubs.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Trending Clubs</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Clubs')}>
                <Text style={styles.seeAllText}>See All →</Text>
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {trendingClubs.map(club => (
                <TouchableOpacity 
                  key={club._id} 
                  style={styles.clubHighlightCard}
                  onPress={() => navigation.navigate('ClubDetails', { clubId: club._id })}
                >
                  <CustomImage uri={club.imageUrl} style={styles.clubThumb} />
                  <Text style={styles.clubName} numberOfLines={1}>{club.name}</Text>
                  <Text style={styles.clubCategory}>{club.category || 'Student Club'}</Text>
                  <Text style={styles.clubMembers}>👥 {club.members?.length || 0} Members</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Past Events & Drives */}
        <View style={[styles.section, { marginBottom: 80 }]}>
          <Text style={styles.sectionTitle}>Past Events & Archives</Text>
          {pastEvents.length === 0 ? (
            <Text style={styles.emptyText}>No past events recorded.</Text>
          ) : (
            pastEvents.map((event) => (
              <View key={event._id} style={styles.pastCard}>
                <CustomImage uri={event.imageUrl} style={styles.pastImage} />
                <View style={styles.pastContent}>
                  <Text style={styles.pastTitle}>{event.title}</Text>
                  <Text style={styles.pastDate}>Held on {new Date(event.date).toLocaleDateString()}</Text>
                  <TouchableOpacity onPress={() => Linking.openURL(event.driveLink || 'https://drive.google.com')}>
                    <Text style={styles.driveLink}>📁 View Photo Gallery & Certificates</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Floating AI Assistant Action Button */}
      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => navigation.navigate('AIChat')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabEmoji}>🤖</Text>
        <Text style={styles.fabText}>ACE AI</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: 22, paddingTop: 26, backgroundColor: COLORS.darkNavy, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, paddingBottom: 32 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 22, fontWeight: 'bold', color: COLORS.white },
  subtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4, letterSpacing: 0.3 },
  aiHeaderBadge: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  aiBadgeText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  
  searchBar: { backgroundColor: COLORS.white, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', fontSize: 14, shadowColor: '#000', shadowOpacity: 0.05, elevation: 3 },
  
  // Quick Nav Cards
  quickNavSection: { marginTop: 18, paddingHorizontal: 16 },
  sectionTitleSmall: { fontSize: 15, fontWeight: '700', color: COLORS.darkNavy, marginBottom: 10 },
  quickGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  quickCard: { backgroundColor: COLORS.white, width: '23%', paddingVertical: 12, borderRadius: 12, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, elevation: 2, borderWidth: 1, borderColor: '#F1F5F9' },
  quickEmoji: { fontSize: 24, marginBottom: 4 },
  quickTitle: { fontSize: 12, fontWeight: '700', color: COLORS.darkNavy },
  quickSub: { fontSize: 10, color: COLORS.textLight, marginTop: 2 },

  // Alert Banner
  alertBanner: { marginHorizontal: 16, marginTop: 14, backgroundColor: '#EFF6FF', borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#BFDBFE' },
  offlineBanner: { marginHorizontal: 16, marginTop: 14, backgroundColor: '#FEF2F2', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#FECACA' },
  offlineTitle: { fontSize: 12, fontWeight: 'bold', color: '#DC2626' },
  offlineSub: { fontSize: 11, color: '#7F1D1D', marginTop: 2, lineHeight: 16 },
  alertEmoji: { fontSize: 20, marginRight: 10 },
  alertTitle: { fontSize: 13, fontWeight: 'bold', color: COLORS.darkNavy },
  alertMsg: { fontSize: 12, color: COLORS.textMain, marginTop: 2 },
  alertArrow: { fontSize: 16, color: COLORS.primary, fontWeight: 'bold', marginLeft: 8 },

  section: { marginTop: 22, paddingHorizontal: 16 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.darkNavy },
  sectionCount: { fontSize: 14, color: COLORS.textLight, fontWeight: 'bold' },
  seeAllText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  emptyText: { color: COLORS.textLight, fontStyle: 'italic', textAlign: 'center', marginVertical: 15 },

  // Carousel Cards
  carouselCard: { width: 280, backgroundColor: COLORS.white, borderRadius: 16, marginRight: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.06, elevation: 3, borderWidth: 1, borderColor: '#F1F5F9' },
  carouselImage: { width: '100%', height: 140 },
  eligibilityTag: { position: 'absolute', top: 10, right: 10, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8 },
  tagEligible: { backgroundColor: '#10B981' },
  tagIneligible: { backgroundColor: '#F59E0B' },
  tagText: { color: COLORS.white, fontSize: 10, fontWeight: 'bold' },
  carouselOverlay: { padding: 12 },
  categoryBadge: { fontSize: 10, fontWeight: 'bold', color: COLORS.primary, textTransform: 'uppercase', marginBottom: 2 },
  carouselTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 4 },
  carouselText: { fontSize: 12, color: COLORS.textLight, marginBottom: 8 },
  cardInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  slotsBadge: { fontSize: 11, color: COLORS.textLight, backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  cgpaBadge: { fontSize: 11, color: '#4B5563', backgroundColor: '#E5E7EB', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, fontWeight: '600' },
  priceBadge: { fontSize: 11, fontWeight: 'bold', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  paidBadge: { backgroundColor: '#FEF3C7', color: '#D97706' },
  freeBadge: { backgroundColor: '#DCFCE7', color: '#16A34A' },

  // Club Highlights
  clubHighlightCard: { width: 140, backgroundColor: COLORS.white, borderRadius: 12, padding: 10, marginRight: 10, alignItems: 'center', borderWidth: 1, borderColor: '#F1F5F9', elevation: 2 },
  clubThumb: { width: 50, height: 50, borderRadius: 25, marginBottom: 8 },
  clubName: { fontSize: 13, fontWeight: 'bold', color: COLORS.darkNavy, textAlign: 'center' },
  clubCategory: { fontSize: 11, color: COLORS.primary, marginTop: 2 },
  clubMembers: { fontSize: 10, color: COLORS.textLight, marginTop: 4 },

  // Past Cards
  pastCard: { flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: 12, marginBottom: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#F1F5F9', elevation: 1 },
  pastImage: { width: 85, height: 85 },
  pastContent: { flex: 1, padding: 10, justifyContent: 'center' },
  pastTitle: { fontSize: 13, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 2 },
  pastDate: { fontSize: 11, color: COLORS.textLight, marginBottom: 6 },
  driveLink: { fontSize: 11, color: COLORS.primary, fontWeight: '700' },

  // FAB
  fab: { position: 'absolute', bottom: 20, right: 18, backgroundColor: COLORS.primary, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 30, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.25, elevation: 6 },
  fabEmoji: { fontSize: 18, marginRight: 6 },
  fabText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 }
});
