import React, { useEffect, useState, useRef, useCallback } from "react";
import { View, Text, Button, ActivityIndicator, Alert, StyleSheet, Platform, ScrollView, Linking, TouchableOpacity, Animated, Easing, RefreshControl, Modal } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchAttendee, markAttendance } from '../api';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';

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

// --- NEW: Status Animation Overlay Component ---
const StatusOverlay = ({ status, onAnimationEnd }: { status: 'loading' | 'success' | 'error' | null, onAnimationEnd: () => void }) => {
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (status) {
      Animated.parallel([
        Animated.timing(opacityAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 5, useNativeDriver: true }),
      ]).start();
    }
  }, [status]);

  useEffect(() => {
    if (status === 'success' || status === 'error') {
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(opacityAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 0.5, duration: 300, useNativeDriver: true }),
        ]).start(() => {
          onAnimationEnd();
        });
      }, 1500); // Hold the status icon for 1.5 seconds
      return () => clearTimeout(timer);
    }
  }, [status, onAnimationEnd]);

  if (!status) return null;

  const renderContent = () => {
    switch (status) {
      case 'loading':
        return <ActivityIndicator size="large" color="#fff" />;
      case 'success':
        return <Ionicons name="checkmark-done-outline" size={80} color="#fff" />;
      case 'error':
        return <Ionicons name="close-outline" size={80} color="#fff" />;
      default:
        return null;
    }
  };

  const getBackgroundColor = () => {
    switch (status) {
      case 'success': return '#34C759'; // Green
      case 'error': return '#FF3B30'; // Red
      default: return 'rgba(0, 0, 0, 0.7)'; // Loading
    }
  };

  return (
    <Modal transparent visible={!!status}>
      <View style={styles.overlayContainer}>
        <Animated.View style={[
          styles.statusBox,
          { backgroundColor: getBackgroundColor() },
          { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }
        ]}>
          {renderContent()}
        </Animated.View>
      </View>
    </Modal>
  );
};


export default function AttendeeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { attendeeId, fromScanner } = useLocalSearchParams();
  
  const [attendee, setAttendee] = useState<Attendee | null>(null);
  const [loading, setLoading] = useState(true);
  const [markingStatus, setMarkingStatus] = useState<'loading' | 'success' | 'error' | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Animation values
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const loadAttendee = useCallback(async () => {
    const idToFetch = Array.isArray(attendeeId) ? attendeeId[0] : attendeeId;
    if (!idToFetch) {
      setLoading(false);
      return;
    }
    try {
      const data = await fetchAttendee(idToFetch);
      setAttendee(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load attendee details.";
      Alert.alert("Error Loading", message);
    }
  }, [attendeeId]);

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

    const initialLoad = async () => {
        setLoading(true);
        await loadAttendee();
        setLoading(false);
    };
    initialLoad();
  }, [attendeeId, loadAttendee]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAttendee();
    setRefreshing(false);
  }, [loadAttendee]);

  const handleMarkAttendance = async () => {
    const idToMark = Array.isArray(attendeeId) ? attendeeId[0] : attendeeId;
    if (!idToMark || !session) {
      Alert.alert("Error", "Cannot mark attendance without attendee ID or session.");
      return;
    }

    setMarkingStatus('loading');
    try {
      const res = await markAttendance(idToMark, session);
      // Check if the response indicates success
      if (res && res.message) {
        setMarkingStatus('success');
        
        // Play success sound
        const { sound } = await Audio.Sound.createAsync(
            require('../assets/success.mp3') // IMPORTANT: Add a success sound file here
        );
        await sound.playAsync();
  
        // Haptics feedback for success
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // Update the local attendee status after successful marking
        setAttendee(prev => (prev ? { ...prev, attendance_status: "Attended" } : null));

      } else {
        // Fallback to error if the API response doesn't confirm success
        setMarkingStatus('error');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        console.error("API call succeeded but response format was unexpected.");
      }
    } catch (error) {
      setMarkingStatus('error');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = error instanceof Error ? error.message : "Failed to mark attendance.";
      // Optionally show an alert for critical errors, but the UI shows feedback
      console.error(message);
    }
  };

  const handleAnimationEnd = () => {
    if (markingStatus === 'success') {
      if (fromScanner === 'true') {
        router.replace('/scanner');
      } else {
        router.replace('/(tabs)'); // Or wherever the list view is
      }
    } else {
      // For error, just close the overlay and stay on the page
      setMarkingStatus(null);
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
  const isMarking = markingStatus === 'loading';

  return (
    <View style={styles.container}>
      <StatusOverlay status={markingStatus} onAnimationEnd={handleAnimationEnd} />
      <ScrollView 
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4A90E2" />
        }
      >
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
          style={[styles.actionButton, (isMarking || isPresent) && styles.buttonDisabled]}
          onPress={handleMarkAttendance}
          disabled={isMarking || isPresent}
        >
          <Text style={styles.actionButtonText}>
            {isPresent ? "Already Checked In" : "Mark as Present"}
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
  },
  // --- NEW Styles for Overlay ---
  overlayContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  statusBox: {
    width: 150,
    height: 150,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
