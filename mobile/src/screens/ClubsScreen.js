import React, { useState, useContext, useCallback, useMemo, memo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, Alert, TextInput, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../store/AuthContext';
import { COLORS } from '../theme/colors';
import api from '../api';

const CLUB_CATEGORIES = ['All', 'Technical', 'Cultural', 'Sports', 'Photography', 'Innovation'];

const CustomImage = memo(({ uri, style }) => {
  const [error, setError] = useState(false);
  const fallback = 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=500';
  
  return (
    <Image 
      source={{ uri: error ? fallback : (uri || fallback) }} 
      style={style} 
      onError={() => setError(true)} 
    />
  );
});

const ClubCard = memo(({ item, userId, isAdmin, onMoreDetails, onDelete }) => {
  const isMember = item.members?.includes(userId);

  return (
    <View style={styles.card}>
      <CustomImage uri={item.imageUrl} style={styles.cardImage} />
      <View style={styles.cardContent}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.categoryBadge}>{item.category || 'Technical'}</Text>
          <Text style={styles.membersCount}>👥 {item.members?.length || 0} Members</Text>
        </View>
        <Text style={styles.title}>{item.name}</Text>
        <Text style={styles.description} numberOfLines={2}>{item.description}</Text>

        {isMember ? (
          <TouchableOpacity 
            style={[styles.button, { backgroundColor: COLORS.secondary }]}
            onPress={() => onMoreDetails(item._id)}
          >
            <Text style={styles.buttonText}>Joined ✓ (View Slots & Chat)</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={styles.button}
            onPress={() => onMoreDetails(item._id)}
          >
            <Text style={styles.buttonText}>More Details & Join</Text>
          </TouchableOpacity>
        )}

        {isAdmin && (
          <TouchableOpacity 
            style={[styles.button, { backgroundColor: COLORS.error, marginTop: 8 }]}
            onPress={() => onDelete(item._id)}
          >
            <Text style={styles.buttonText}>Delete Club (Admin)</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});

export default function ClubsScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchClubs = useCallback(async (category = selectedCategory) => {
    setLoading(true);
    try {
      const url = category === 'All' ? '/clubs' : `/clubs?category=${category}`;
      const { data } = await api.get(url);
      setClubs(data || []);
    } catch (e) {
      console.log('Error fetching clubs:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useFocusEffect(
    useCallback(() => {
      fetchClubs(selectedCategory);
    }, [fetchClubs, selectedCategory])
  );

  const handleCategorySelect = useCallback((cat) => {
    setSelectedCategory(cat);
  }, []);

  const filteredClubs = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return clubs.filter(club => 
      club.name.toLowerCase().includes(q) ||
      club.description.toLowerCase().includes(q)
    );
  }, [clubs, searchQuery]);

  const handleMoreDetails = useCallback((clubId) => {
    navigation.navigate('ClubDetails', { clubId });
  }, [navigation]);

  const handleDeleteClub = useCallback(async (id) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this club?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              await api.delete(`/clubs/${id}`);
              Alert.alert('Success', 'Club deleted successfully!');
              fetchClubs(selectedCategory);
            } catch (e) {
              Alert.alert('Error', 'Failed to delete club');
            }
          }
        }
      ]
    );
  }, [fetchClubs, selectedCategory]);

  const renderItem = useCallback(({ item }) => (
    <ClubCard 
      item={item}
      userId={user?._id}
      isAdmin={user?.role === 'admin'}
      onMoreDetails={handleMoreDetails}
      onDelete={handleDeleteClub}
    />
  ), [user?._id, user?.role, handleMoreDetails, handleDeleteClub]);

  const keyExtractor = useCallback((item) => item._id, []);

  return (
    <View style={styles.container}>
      <View style={styles.searchSection}>
        <TextInput 
          style={styles.searchInput}
          placeholder="🔍 Search clubs, technical, cultural..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Category Filter Chips */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {CLUB_CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[styles.filterChip, selectedCategory === cat && styles.filterChipActive]}
              onPress={() => handleCategorySelect(cat)}
            >
              <Text style={[styles.filterChipText, selectedCategory === cat && styles.filterChipTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={filteredClubs}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          initialNumToRender={5}
          maxToRenderPerBatch={5}
          windowSize={5}
          removeClippedSubviews={true}
          ListEmptyComponent={
            <Text style={styles.empty}>No clubs found matching your search.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  searchSection: { padding: 14, backgroundColor: COLORS.white },
  searchInput: { backgroundColor: '#F8FAFC', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', fontSize: 14 },
  filterBar: { paddingVertical: 10, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  filterChip: { paddingVertical: 5, paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#F1F5F9', marginRight: 8 },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textMain },
  filterChipTextActive: { color: COLORS.white },
  list: { padding: 16 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, marginBottom: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.05, elevation: 3, borderWidth: 1, borderColor: '#F1F5F9' },
  cardImage: { width: '100%', height: 140 },
  cardContent: { padding: 14 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  categoryBadge: { fontSize: 11, fontWeight: 'bold', color: COLORS.primary, textTransform: 'uppercase' },
  membersCount: { fontSize: 11, color: COLORS.textLight },
  title: { fontSize: 17, fontWeight: 'bold', color: COLORS.darkNavy, marginBottom: 4 },
  description: { fontSize: 13, color: COLORS.textLight, lineHeight: 18, marginBottom: 12 },
  button: { backgroundColor: COLORS.primary, paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },
  empty: { textAlign: 'center', color: COLORS.textLight, marginTop: 40 }
});
