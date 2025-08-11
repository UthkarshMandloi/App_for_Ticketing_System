import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, FlatList, TextInput, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter, Link } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { fetchAllAttendees } from '../../api';
import { Ionicons } from '@expo/vector-icons';

interface Attendee {
  attendee_id: string;
  name: string;
  attendance_status?: string;
}

export default function HomeScreen() {
  const router = useRouter();
  const auth = useAuth() as any;
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAttendees = async () => {
      try {
        const data = await fetchAllAttendees();
        setAttendees(data);
      } catch (error) {
        alert('Failed to load attendees.');
      } finally {
        setLoading(false);
      }
    };
    loadAttendees();
  }, []);

  const filteredAttendees = useMemo(() =>
    attendees.filter(attendee =>
      attendee.name.toLowerCase().includes(searchQuery.toLowerCase())
    ), [attendees, searchQuery]
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Attendees</Text>
        <TouchableOpacity onPress={auth?.logout}>
          <Ionicons name="log-out-outline" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.scanButton} onPress={() => router.push('/(tabs)/scanner')}>
        <Ionicons name="qr-code" size={24} color="#fff" />
        <Text style={styles.scanButtonText}>Scan for Attendance</Text>
      </TouchableOpacity>

      <TextInput
        style={styles.searchBar}
        placeholder="Search by name..."
        placeholderTextColor="#999"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {loading ? (
        <ActivityIndicator size="large" color="#6200EE" />
      ) : (
        <FlatList
          data={filteredAttendees}
          keyExtractor={(item) => item.attendee_id}
          renderItem={({ item }) => (
            <Link href={{ pathname: '/attendee', params: { attendeeId: item.attendee_id } }} asChild>
              <TouchableOpacity style={styles.attendeeItem}>
                <View>
                  <Text style={styles.attendeeName}>{item.name}</Text>
                  <Text style={styles.attendeeStatus}>{item.attendance_status || 'Absent'}</Text>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#6200EE" />
              </TouchableOpacity>
            </Link>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>No attendees found.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0eaff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: '#6200EE' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  scanButton: { flexDirection: 'row', backgroundColor: '#3700B3', padding: 15, margin: 15, borderRadius: 30, alignItems: 'center', justifyContent: 'center', elevation: 3 },
  scanButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginLeft: 10 },
  searchBar: { height: 50, backgroundColor: '#fff', paddingHorizontal: 15, marginHorizontal: 15, marginBottom: 10, borderRadius: 25, fontSize: 16, elevation: 2 },
  attendeeItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 20, marginVertical: 5, marginHorizontal: 15, borderRadius: 10, elevation: 1 },
  attendeeName: { fontSize: 18, fontWeight: '500' },
  attendeeStatus: { fontSize: 14, color: 'gray' },
  emptyText: { textAlign: 'center', marginTop: 20, color: 'gray' }
});
