import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useAuth } from './context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function LoginScreen() {
  const auth = useAuth();
  const [scannerId, setScannerId] = useState('');
  const [scannerPassword, setScannerPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!auth) {
      Alert.alert('Error', 'Authentication service is not available.');
      return;
    }
    setLoading(true);
    const success = await (auth as any).login(scannerId, scannerPassword);
    setLoading(false);
    if (!success) {
      Alert.alert('Login Failed', 'Please check your credentials and try again.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Ionicons name="ticket" size={64} color="#6200EE" style={{ alignSelf: 'center' }} />
        <Text style={styles.title}>Scanner Login</Text>
        <TextInput
          style={styles.input}
          placeholder="Scanner ID"
          value={scannerId}
          onChangeText={setScannerId}
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry
          value={scannerPassword}
          onChangeText={setScannerPassword}
        />
        {loading ? (
          <ActivityIndicator size="large" color="#6200EE" />
        ) : (
          <View style={styles.buttonContainer}>
            <Button title="Login" onPress={handleLogin} color="#fff" />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#f0eaff' },
  card: { backgroundColor: '#fff', borderRadius: 15, padding: 25, elevation: 5 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 25, textAlign: 'center', color: '#3700B3' },
  input: { height: 50, borderWidth: 1, borderColor: '#ddd', padding: 15, marginBottom: 15, borderRadius: 10, fontSize: 16 },
  buttonContainer: { backgroundColor: '#6200EE', borderRadius: 10, marginTop: 10 }
});
