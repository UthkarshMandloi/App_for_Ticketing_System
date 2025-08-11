import React, { useEffect, useState, useRef } from "react";
import { View, Text, Button, ActivityIndicator, Alert, StyleSheet, Platform, ScrollView, Linking, TouchableOpacity, Animated, Easing } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchAttendee, markAttendance } from '../api';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

interface Attendee {
  Name: string;
  attendance_status: string;
  attendee_id: string | number;
  attendance_ts?: string | number | null;
  [key: string]: any;
}

// A simple hand-drawn checkmark icon using SVG
const CheckmarkIcon = () => (
  <Ionicons name="checkmark-circle" size={24} color="#34C759" style={{ marginRight: 8 }} />
);

const AbsentIcon = () => (
  <Ionicons name="close-circle" size={24} color="#FF3B30" style={{ marginRight: 8 }} />
);

export default function AttendeeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { attendeeId } = useLocalSearchParams();
  
  const [attendee, setAttendee] = useState<Attendee | null>(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  // Animation values
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate the card entrance
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: 400,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
    Animated.timing(opacityAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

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
        const message = error instanceof Error ? error.message : "Could not load attendee details.";
        Alert.alert("Error Loading", message);
      } finally {
        setLoading(false);
      }
    };
    loadAttendee();
  }, [attendeeId]);

  const handleMarkAttendance = async () => {
    const idToMark = Array.isArray(attendeeId) ? attendeeId[0] : attendeeId;
    if (!idToMark || !session) {
      Alert.alert("Error", "Cannot mark attendance without attendee ID or session.");
      return;
    }

    setMarking(true);
    try {
      const res = await markAttendance(idToMark, session);
      Alert.alert("Success!", res.message || "Attendance marked!", [
          { text: 'Awesome!', onPress: () => router.back() }
      ]);
      setAttendee(prev => (prev ? { ...prev, attendance_status: "Attended" } : null));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to mark attendance.";
      Alert.alert("Oops!", message);
    } finally {
      setMarking(false);
    }
  };

  const handlePressContact = (key: string, value: string) => {
    if (key.toLowerCase().includes('email')) {
      Linking.openURL(`mailto:${value}`);
    } else if (key.toLowerCase().includes('phone')) {
      Linking.openURL(`tel:${value}`);
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#4A90E2" /></View>;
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
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Animated.View style={[styles.card, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
          <View style={styles.cardInnerBorder} />
          <Text style={styles.name}>{attendee["Name"] || "Unnamed Attendee"}</Text>
          
          <View style={styles.statusBanner}>
            {isPresent ? <CheckmarkIcon /> : <AbsentIcon />}
            <Text style={[styles.statusText, { color: isPresent ? '#34C759' : '#FF3B30' }]}>
              {isPresent ? "Checked In!" : "Not Checked In"}
            </Text>
          </View>
          
          <View style={styles.separator} />

          {Object.entries(attendee).map(([key, value]) => {
            // --- FIX: Added "Attendee ID" and "Attendance" to the list of fields to hide ---
            const fieldsToHide = ['Name', 'attendee_id', 'attendance_ts', 'attendance_status', 'Attendee ID', 'Attendance'];
            if (fieldsToHide.includes(key)) return null;
            
            const isContactInfo = key.toLowerCase().includes('email') || key.toLowerCase().includes('phone');

            return (
              <TouchableOpacity 
                key={key} 
                onPress={() => isContactInfo && handlePressContact(key, String(value))}
                disabled={!isContactInfo}
              >
                <View style={styles.detailRow}>
                  <Text style={styles.detailKey}>{key}:</Text>
                  <Text style={[styles.detailValue, isContactInfo && styles.linkText]}>{String(value) || 'N/A'}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </Animated.View>
      </ScrollView>
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.actionButton, (marking || isPresent) && styles.buttonDisabled]}
          onPress={handleMarkAttendance}
          disabled={marking || isPresent}
        >
          <Text style={styles.actionButtonText}>
            {marking ? "Marking..." : "Mark as Present"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F2F2F7', 
  },
  center: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center", 
    backgroundColor: '#F2F2F7' 
  },
  card: { 
    backgroundColor: '#FFFFFF', 
    borderRadius: 20, 
    padding: 25, 
    margin: 20, 
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  cardInnerBorder: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    bottom: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
  },
  name: { 
    fontSize: 32, 
    fontWeight: 'bold', 
    textAlign: 'center', 
    color: '#1C1C1E', 
    marginBottom: 10,
    fontFamily: Platform.OS === 'ios' ? 'AvenirNext-Bold' : 'sans-serif-condensed',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    marginVertical: 10,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
  },
  separator: { 
    height: 2, 
    backgroundColor: '#E5E5EA', 
    marginVertical: 20,
    borderRadius: 1,
  },
  detailRow: { 
    flexDirection: 'column', 
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  detailKey: { 
    fontSize: 14, 
    color: '#8A8A8E',
    fontWeight: '500',
    marginBottom: 4,
  },
  detailValue: { 
    fontSize: 17, 
    fontWeight: '500', 
    color: '#1C1C1E',
  },
  linkText: {
    color: '#007AFF',
  },
  buttonContainer: { 
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20, 
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  actionButton: {
    backgroundColor: '#34C759',
    borderRadius: 15,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    backgroundColor: '#D1D1D6',
  },
  infoText: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    marginBottom: 20 
  }
});
