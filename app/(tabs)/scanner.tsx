import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, Animated, Easing, Platform, TextInput, Modal } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function ScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  
  // --- NEW: State for the manual entry modal ---
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [manualId, setManualId] = useState('');
  const [cameraKey, setCameraKey] = useState(0);
  
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    requestPermission();
  }, []);

  useFocusEffect(
    useCallback(() => {
      setScanned(false); // Reset scanner on focus
      setCameraKey(prevKey => prevKey + 1); // Remount camera on focus
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(scanAnim, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(scanAnim, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      );
      animation.start();
      return () => animation.stop();
    }, [scanAnim])
  );

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (!scanned) {
      setScanned(true);
      router.push({ pathname: "/attendee", params: { attendeeId: data } });
    }
  };

  // --- FIX: Replaced Alert.prompt with a custom modal ---
  const handleManualEntry = () => {
    setIsModalVisible(true);
  };

  const refreshCamera = () => {
    setCameraKey(prevKey => prevKey + 1);
  };

  const submitManualId = () => {
    if (manualId) {
      router.push({ pathname: "/attendee", params: { attendeeId: manualId.trim() } });
      setIsModalVisible(false);
      setManualId(''); // Reset input
    } else {
      Alert.alert("Whoops!", "Please enter an ID before submitting.");
    }
  };


  if (!permission) {
    return <View style={styles.center}><Text style={styles.infoText}>Requesting camera permission...</Text></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Ionicons name="camera-reverse-outline" size={64} color="#FF6B6B" />
        <Text style={styles.infoText}>We need camera access to scan tickets!</Text>
        <TouchableOpacity style={styles.actionButton} onPress={requestPermission}>
          <Text style={styles.actionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const scanLineStyle = {
    transform: [{
      translateY: scanAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 250] // 250 is the height of the scanBox
      })
    }]
  };

  return (
    <View style={styles.container}>
      <CameraView
        key={cameraKey}
        facing={'back'}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.overlay}>
        <View style={styles.header}>
            <Text style={styles.headerText}>Scan QR Code</Text>
            <TouchableOpacity onPress={refreshCamera} style={styles.refreshButton}>
                <Ionicons name="refresh-circle" size={32} color="#fff" />
            </TouchableOpacity>
        </View>
        
        <View style={styles.scanBoxContainer}>
          <View style={styles.scanBox}>
            <Animated.View style={[styles.scanLine, scanLineStyle]} />
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.manualButton} onPress={handleManualEntry}>
            <Ionicons name="text-outline" size={20} color="#fff" />
            <Text style={styles.manualButtonText}>Enter ID Manually</Text>
          </TouchableOpacity>
          {scanned && (
            <TouchableOpacity style={styles.scanAgainButton} onPress={() => setScanned(false)}>
              <Text style={styles.actionButtonText}>Scan Again</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* --- NEW: Manual Entry Modal --- */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Manual ID Entry</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter Attendee ID..."
              placeholderTextColor="#8A8A8E"
              value={manualId}
              onChangeText={setManualId}
            />
            <TouchableOpacity style={styles.submitButton} onPress={submitManualId}>
              <Text style={styles.actionButtonText}>Submit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setIsModalVisible(false)}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#1A1A2E' },
  infoText: { textAlign: 'center', marginBottom: 20, color: '#fff', fontSize: 18 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'space-between' },
  header: {
    paddingTop: Platform.OS === 'android' ? 40 : 60,
    paddingBottom: 20,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  headerText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  refreshButton: {
    position: 'absolute',
    right: 20,
    top: Platform.OS === 'android' ? 38 : 58,
  },
  scanBoxContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBox: { 
    width: 250, 
    height: 250, 
    borderWidth: 3, 
    borderColor: '#4ECDC4', 
    borderRadius: 20,
    overflow: 'hidden',
  },
  scanLine: {
    width: '100%',
    height: 3,
    backgroundColor: '#FF6B6B',
    shadowColor: '#FF6B6B',
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  footer: {
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  manualButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  manualButtonText: {
    color: '#fff',
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '500',
  },
  scanAgainButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 15,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 15,
  },
  actionButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 15,
    paddingVertical: 18,
    paddingHorizontal: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  // --- NEW: Modal Styles ---
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalView: {
    margin: 20,
    backgroundColor: '#1A1A2E',
    borderRadius: 20,
    padding: 35,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 2,
    borderColor: '#4ECDC4'
  },
  modalTitle: {
    marginBottom: 20,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalInput: {
    width: 250,
    height: 50,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    fontSize: 16,
  },
  submitButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 10,
    padding: 15,
    elevation: 2,
    width: '100%',
    alignItems: 'center',
  },
  cancelButton: {
    marginTop: 15,
  },
  cancelButtonText: {
    color: '#4ECDC4',
    fontSize: 16,
  },
});
