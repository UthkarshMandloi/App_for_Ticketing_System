import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View, Animated, Dimensions, Platform, RefreshControl } from 'react-native';
import { fetchAllAttendees, fetchStats } from '../../api'; // Assuming fetchStats is in your api file
import { useAuth } from '../../context/AuthContext';

interface Attendee {
  attendee_id: string;
  Name: string;
  attendance_status?: string;
}

interface AttendanceStats {
  total_entries: number;
  total_attended: number;
  total_absent: number;
}

const AnimatedBackground = () => {
  const { width, height } = Dimensions.get('window');
  const stars = useRef([...Array(50)].map(() => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: Math.random() * 2 + 1,
    opacity: new Animated.Value(0),
  }))).current;

  const meteors = useRef([...Array(3)].map(() => ({
    x: new Animated.Value(Math.random() * width * 2),
    y: new Animated.Value(-100),
    delay: Math.random() * 5000,
  }))).current;

  useEffect(() => {
    const starAnimations = stars.map(star =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(star.opacity, { toValue: 1, duration: Math.random() * 1000 + 500, useNativeDriver: true }),
          Animated.timing(star.opacity, { toValue: 0.2, duration: Math.random() * 1000 + 500, useNativeDriver: true }),
        ])
      )
    );
    Animated.stagger(100, starAnimations).start();

    const meteorAnimations = meteors.map(meteor =>
      Animated.loop(
        Animated.timing(meteor.x, {
          toValue: -100,
          duration: 3000,
          useNativeDriver: true,
          delay: meteor.delay,
        })
      )
    );
    Animated.parallel(meteorAnimations).start();
  }, []);

  return (
    <View style={styles.animatedBg}>
      {stars.map((star, index) => (
        <Animated.View key={index} style={{ position: 'absolute', left: star.x, top: star.y, width: star.size, height: star.size, borderRadius: star.size / 2, backgroundColor: 'white', opacity: star.opacity }} />
      ))}
      {meteors.map((meteor, index) => (
        <Animated.View key={index} style={{ position: 'absolute', top: meteor.y, left: meteor.x, width: 60, height: 2, backgroundColor: 'white', transform: [{ rotate: '-45deg' }] }} />
      ))}
    </View>
  );
};


export default function HomeScreen() {
  const router = useRouter();
  const auth = useAuth() as any;
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc'); // --- NEW: Sort order state ---

  const loadData = useCallback(async () => {
    try {
      const [attendeesData, statsData] = await Promise.all([
        fetchAllAttendees(),
        fetchStats()
      ]);
      setAttendees(attendeesData);
      setStats(statsData);
    } catch (error) {
      console.error("Failed to load data:", error);
      // Avoid alerting on background refresh
      if (loading || refreshing) {
        alert('Failed to load data. Please try again.');
      }
    }
  }, [loading, refreshing]);

  // --- NEW: Effect for auto-refreshing data every 10 seconds ---
  useEffect(() => {
    const intervalId = setInterval(() => {
      loadData();
    }, 10000); // 10 seconds

    return () => clearInterval(intervalId); // Cleanup on unmount
  }, [loadData]);


  useEffect(() => {
    const initialLoad = async () => {
      setLoading(true);
      await loadData();
      setLoading(false);
    };
    initialLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  // --- NEW: Toggle sort order function ---
  const toggleSortOrder = () => {
    setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
  };

  const processedAttendees = useMemo(() => {
    const filtered = attendees.filter(attendee =>
      attendee?.Name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // --- NEW: Sorting logic ---
    return filtered.sort((a, b) => {
      const nameA = a.Name.toLowerCase();
      const nameB = b.Name.toLowerCase();
      if (nameA < nameB) return sortOrder === 'asc' ? -1 : 1;
      if (nameA > nameB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [attendees, searchQuery, sortOrder]);


  return (
    <View style={styles.container}>
      <AnimatedBackground />
      <View style={styles.header}>
        <Text style={styles.title}>Attendees</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity onPress={onRefresh}>
            <Ionicons name="refresh-outline" size={30} color="#FFD166" />
          </TouchableOpacity>
          <TouchableOpacity onPress={auth?.logout}>
            <Ionicons name="log-out-outline" size={30} color="#FFD166" />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.scanButton} onPress={() => router.push('/(tabs)/scanner')}>
        <Ionicons name="qr-code-outline" size={28} color="#fff" />
        <Text style={styles.scanButtonText}>Scan Ticket</Text>
      </TouchableOpacity>

      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stats.total_entries}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stats.total_attended}</Text>
            <Text style={styles.statLabel}>Attended</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{stats.total_absent}</Text>
            <Text style={styles.statLabel}>Absent</Text>
          </View>
        </View>
      )}

      {/* --- MODIFIED: Search container with sort button --- */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={22} color="#8A8A8E" style={styles.searchIcon} />
        <TextInput
          style={styles.searchBar}
          placeholder="Search for an attendee..."
          placeholderTextColor="#8A8A8E"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <TouchableOpacity onPress={toggleSortOrder} style={styles.sortButton}>
          <Ionicons name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} size={22} color="#4ECDC4" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4ECDC4" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={processedAttendees} // --- MODIFIED: Use processed data ---
          keyExtractor={(item) => item.attendee_id}
          renderItem={({ item }) => (
            <Link href={{ pathname: '/attendee', params: { attendeeId: item.attendee_id } }} asChild>
              <TouchableOpacity style={styles.attendeeItem}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{item.Name.charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.attendeeName}>{item.Name}</Text>
                  <Text style={styles.attendeeStatus}>{item.attendance_status || 'Not Checked In'}</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#4ECDC4" />
              </TouchableOpacity>
            </Link>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>No space cadets found!</Text>}
          contentContainerStyle={{ paddingBottom: 20 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#fff"
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1A1A2E' },
  animatedBg: { ...StyleSheet.absoluteFillObject },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 10 },
  headerIcons: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#fff', fontFamily: Platform.OS === 'ios' ? 'AvenirNext-Bold' : 'sans-serif-condensed' },
  scanButton: { flexDirection: 'row', backgroundColor: '#FF6B6B', padding: 18, marginHorizontal: 20, marginTop: 10, borderRadius: 20, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowRadius: 5, shadowOpacity: 0.2 },
  scanButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
    marginVertical: 20,
    padding: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    color: '#FFD166',
    fontSize: 14,
    marginTop: 4,
  },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.9)', marginHorizontal: 20, marginBottom: 15, borderRadius: 15 },
  searchIcon: { paddingLeft: 15 },
  searchBar: { flex: 1, height: 50, paddingHorizontal: 10, fontSize: 16, color: '#000' },
  // --- NEW: Sort button style ---
  sortButton: {
    padding: 15,
  },
  attendeeItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.95)', padding: 15, marginVertical: 6, marginHorizontal: 20, borderRadius: 15, elevation: 2 },
  avatar: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: '#4ECDC4', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  avatarText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  attendeeName: { fontSize: 18, fontWeight: '600', color: '#1C1C1E' },
  attendeeStatus: { fontSize: 14, color: '#8A8A8E', marginTop: 2 },
  emptyText: { textAlign: 'center', marginTop: 30, color: '#fff', fontSize: 16 }
});
