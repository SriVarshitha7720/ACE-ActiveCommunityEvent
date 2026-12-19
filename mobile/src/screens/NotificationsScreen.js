import React, { useState, useCallback, memo } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS } from '../theme/colors';
import api from '../api';

const FILTERS = [
  { key: 'all', label: 'All Notices' },
  { key: 'exam', label: '📚 Exams & Timetables' },
  { key: 'placement', label: '💼 Placements' },
  { key: 'event', label: '🎟️ Events' },
  { key: 'club', label: '🛡️ Clubs' },
  { key: 'alert', label: '⚠️ Urgent Alerts' }
];

const getBadgeStyle = (type, priority) => {
  if (priority === 'urgent' || type === 'alert') return { bg: '#FEE2E2', text: '#DC2626', icon: '⚠️' };
  if (type === 'exam') return { bg: '#FEF3C7', text: '#D97706', icon: '📚' };
  if (type === 'placement') return { bg: '#E0E7FF', text: '#4F46E5', icon: '💼' };
  if (type === 'event') return { bg: '#DCFCE7', text: '#16A34A', icon: '🎟️' };
  if (type === 'club') return { bg: '#F3E8FF', text: '#7E22CE', icon: '🛡️' };
  return { bg: '#F1F5F9', text: COLORS.primary, icon: '📢' };
};

const NotificationCard = memo(({ item, onPress }) => {
  const badge = getBadgeStyle(item.type, item.priority);

  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(item)} activeOpacity={0.7}>
      <View style={styles.cardHeader}>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.text }]}>
            {badge.icon} {item.type?.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.date}>
          {new Date(item.createdAt || item.date).toLocaleDateString()}
        </Text>
      </View>

      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.message}>{item.message}</Text>
    </TouchableOpacity>
  );
});

export default function NotificationsScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async (type = selectedFilter) => {
    setLoading(true);
    try {
      const url = type === 'all' ? '/notifications' : `/notifications?type=${type}`;
      const { data } = await api.get(url);
      setNotifications(data || []);
    } catch (e) {
      console.log('Error fetching notifications:', e);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [selectedFilter]);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications(selectedFilter);
    }, [fetchNotifications, selectedFilter])
  );

  const handleFilterChange = useCallback((filterKey) => {
    setSelectedFilter(filterKey);
  }, []);

  const handlePress = useCallback((item) => {
    const type = item.type?.toLowerCase();
    if (type === 'event' && item.relatedId) {
      navigation.navigate('EventDetails', { eventId: item.relatedId });
    } else if (type === 'club' && item.relatedId) {
      navigation.navigate('ClubDetails', { clubId: item.relatedId });
    }
  }, [navigation]);

  const renderItem = useCallback(({ item }) => (
    <NotificationCard item={item} onPress={handlePress} />
  ), [handlePress]);

  const keyExtractor = useCallback((item) => item._id, []);

  return (
    <View style={styles.container}>
      {/* Category Filter Horizontal Scroll */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, selectedFilter === f.key && styles.filterChipActive]}
              onPress={() => handleFilterChange(f.key)}
            >
              <Text style={[styles.filterChipText, selectedFilter === f.key && styles.filterChipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={true}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.empty}>No notifications in this category.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  filterBar: { paddingVertical: 12, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  filterChip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#F1F5F9', marginRight: 8 },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textMain },
  filterChipTextActive: { color: COLORS.white },
  list: { padding: 16 },
  card: { backgroundColor: COLORS.white, padding: 16, borderRadius: 14, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, elevation: 2, borderWidth: 1, borderColor: '#F1F5F9' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badge: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: 'bold' },
  date: { fontSize: 11, color: COLORS.textLight },
  title: { fontSize: 15, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 6 },
  message: { fontSize: 13, color: COLORS.textMain, lineHeight: 18 },
  emptyContainer: { alignItems: 'center', marginTop: 40 },
  emptyIcon: { fontSize: 40, marginBottom: 10 },
  empty: { textAlign: 'center', color: COLORS.textLight, fontSize: 14 }
});
