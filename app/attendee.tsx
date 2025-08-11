import React, { useEffect, useState } from "react";
import { View, Text, Button, ActivityIndicator, Alert, StyleSheet, Platform, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchAttendee, markAttendance } from '../api';
import { useAuth } from './context/AuthContext';

export default function AttendeeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { attendeeId } = useLocalSearchParams();
  
  const [attendee, setAttendee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  useEffect(() => {
    const idToFetch = Array.isArray(attendeeId) ? attendeeId[0] : attendeeId;
    if (!idToFetch) {
      setLoading(false);
      return;
    }
    const loadAttendee = async () => {
      try {
        const data = await fetchAttendee(idToFetch);
        setAttendee(data);
      } catch (error) {
        Alert.alert("Error Loading", error.message || "Could not load attendee details.");
      } finally {
        setLoading(false);
      }
    };
    loadAttendee();
  }, [attendeeId]);

  const handleMarkAttendance = async () => {
    setMarking(true);
    const idToMark = Array.isArray(attendeeId) ? attendeeId[0] : attendeeId;
    try {
      const res = await markAttendance(idToMark, session); // Use session credentials
      Alert.alert("Success", res.message || "Attendance marked!", [
        { text: 'OK', onPress: () => router.back() }
      ]);
      setAttendee(prev => ({ ...prev, attendance_status: "Attended" }));
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to mark attendance.");
    } finally {
      setMarking(false);
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#6200EE" /></View>;
  }

  if (!attendee) {
    return (
      <View style={styles.center}>
        <Text style={styles.infoText}>Attendee Not Found</Text>
        <Button title="Go Back" onPress={() => router.back()} />
      </View>
    );
  }

  const isPresent = attendee.attendance_status === "Attended";

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{attendee["Name"] || "Unnamed Attendee"}</Text>
        <View style={styles.separator} />
        {Object.entries(attendee).map(([key, value]) => {
          if (key === 'Name' || key === 'attendee_id' || key === 'attendance_ts') return null;
          return (
            <View key={key} style={styles.detailRow}>
              <Text style={styles.detailKey}>{key}:</Text>
              <Text style={styles.detailValue}>{value || 'N/A'}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.buttonContainer}>
        <Button
          title={marking ? "Marking..." : "Mark as Present"}
          onPress={handleMarkAttendance}
          disabled={marking || isPresent}
          color={Platform.OS === 'ios' ? '#fff' : '#6200EE'}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0eaff', padding: 10 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: '#f0eaff' },
  card: { backgroundColor: '#fff', borderRadius: 15, padding: 20, margin: 10, elevation: 4 },
  name: { fontSize: 26, fontWeight: 'bold', textAlign: 'center', color: '#3700B3' },
  separator: { height: 1, backgroundColor: '#dedede', marginVertical: 15 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  detailKey: { fontSize: 16, color: 'gray' },
  detailValue: { fontSize: 16, fontWeight: '500', flexShrink: 1, textAlign: 'right' },
  buttonContainer: { margin: 20, backgroundColor: '#BB86FC', borderRadius: 10 },
  infoText: { fontSize: 18, fontWeight: 'bold', marginBottom: 20 }
});
