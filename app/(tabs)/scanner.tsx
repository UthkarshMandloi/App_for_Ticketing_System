import React, { useState, useEffect } from "react";
import { View, Text, Button, StyleSheet, Alert, TextInput } from "react-native";
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from "expo-router";
import { Ionicons } from '@expo/vector-icons';

export default function ScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!permission) requestPermission();
  }, []);

  const handleBarCodeScanned = ({ data }) => {
    if (!scanned) {
      setScanned(true);
      router.push({ pathname: "/attendee", params: { attendeeId: data } });
    }
  };

  const handleManualEntry = () => {
    Alert.prompt(
      "Manual Entry",
      "Please enter the Attendee ID:",
      (id) => {
        if (id) {
          router.push({ pathname: "/attendee", params: { attendeeId: id.trim() } });
        }
      },
      'plain-text'
    );
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={{ textAlign: 'center', marginBottom: 20 }}>We need your permission to use the camera.</Text>
        <Button onPress={requestPermission} title="Grant Permission" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.overlay}>
        <View style={styles.topButtons}>
          <Button title="Enter ID Manually" onPress={handleManualEntry} color="#fff" />
        </View>
        <View style={styles.scanBox} />
        {scanned && (
          <View style={styles.bottomButton}>
            <Button title="Tap to Scan Again" onPress={() => setScanned(false)} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  overlay: { flex: 1, backgroundColor: 'transparent', justifyContent: 'space-between' },
  topButtons: { marginTop: 50, alignItems: 'center' },
  scanBox: { alignSelf: 'center', width: 250, height: 250, borderWidth: 2, borderColor: 'white', borderRadius: 10 },
  bottomButton: { marginBottom: 50, marginHorizontal: 20 }
});
