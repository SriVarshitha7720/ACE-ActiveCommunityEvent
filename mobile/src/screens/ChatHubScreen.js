import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS } from '../theme/colors';
import api from '../api';

export default function ChatHubScreen({ navigation }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchGroups = async () => {
    try {
      const { data } = await api.get('/chats/my-groups');
      setGroups(data);
    } catch (e) {
      console.log('Error fetching chat groups:', e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchGroups();
    }, [])
  );

  const handleOpenRoom = (roomName, title) => {
    navigation.navigate('Chat', { roomName, title });
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.chatCard} 
      onPress={() => handleOpenRoom(item.roomName, item.name)}
    >
      <View style={styles.iconBox}>
        <Text style={styles.iconEmoji}>
          {item.type === 'department' ? '🏢' : item.type === 'club' ? '🛡️' : item.type === 'event' ? '🎟️' : '🌐'}
        </Text>
      </View>

      <View style={styles.chatDetails}>
        <View style={styles.titleRow}>
          <Text style={styles.chatName} numberOfLines={1}>{item.name}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.badge}</Text>
          </View>
        </View>
        <Text style={styles.lastMsg} numberOfLines={1}>{item.lastMessage}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Campus Communication Hub</Text>
        <Text style={styles.headerSubtitle}>
          Real-time Socket.IO groups for your department, registered events, and clubs.
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={groups}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>No active group chats found.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: 20, backgroundColor: COLORS.darkNavy },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  headerSubtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4, lineHeight: 18 },
  list: { padding: 16 },
  chatCard: { flexDirection: 'row', backgroundColor: COLORS.white, padding: 14, borderRadius: 14, marginBottom: 10, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, elevation: 2 },
  iconBox: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  iconEmoji: { fontSize: 22 },
  chatDetails: { flex: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  chatName: { fontSize: 15, fontWeight: '700', color: COLORS.darkNavy, flex: 1, marginRight: 8 },
  badge: { backgroundColor: '#F1F5F9', paddingVertical: 2, paddingHorizontal: 6, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700', color: COLORS.primary },
  lastMsg: { fontSize: 13, color: COLORS.textLight },
  empty: { textAlign: 'center', color: COLORS.textLight, marginTop: 30 }
});
