import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, ActivityIndicator, TouchableOpacity, Animated, Easing, Platform, Dimensions } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

// --- Reusable Animated Background Component ---
const AnimatedBackground = () => {
  const { width, height } = Dimensions.get('window');
  const stars = useRef([...Array(50)].map(() => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: Math.random() * 2 + 1,
    opacity: new Animated.Value(0),
  }))).current;

  const meteors = useRef([...Array(3)].map(() => ({
    translateX: new Animated.Value(Math.random() * width + width), // Start off-screen to the right
    y: Math.random() * height * 0.5, // Start in the top half of the screen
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

    // --- FIX: The delay is now correctly placed inside the Animated.sequence ---
    const meteorAnimations = meteors.map(meteor =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(meteor.delay), // Use Animated.delay inside the sequence
          Animated.timing(meteor.translateX, {
            toValue: -100, // Animate to off-screen to the left
            duration: 3000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          // Reset position without animation to loop seamlessly
          Animated.timing(meteor.translateX, {
            toValue: width + 100,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      )
    );
    Animated.parallel(meteorAnimations).start();
  }, []);

  return (
    <View style={styles.animatedBg}>
      {stars.map((star, index) => (
        <Animated.View 
          key={index} 
          style={{ 
            position: 'absolute', 
            width: star.size, 
            height: star.size, 
            borderRadius: star.size / 2, 
            backgroundColor: 'white', 
            opacity: star.opacity,
            transform: [{ translateX: star.x }, { translateY: star.y }] 
          }} 
        />
      ))}
      {meteors.map((meteor, index) => (
        <Animated.View key={index} style={{ position: 'absolute', top: meteor.y, width: 60, height: 2, backgroundColor: 'white', transform: [{ translateX: meteor.translateX }, { rotate: '-45deg' }] }} />
      ))}
    </View>
  );
};


export default function LoginScreen() {
  const auth = useAuth();
  const [scannerId, setScannerId] = useState('');
  const [scannerPassword, setScannerPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, { toValue: 1, duration: 400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 300, useNativeDriver: true })
    ]).start();
  }, []);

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
      <AnimatedBackground />
      <Animated.View style={[styles.card, { opacity: opacityAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.cardInnerBorder} />
        <Ionicons name="planet-outline" size={64} color="#FF6B6B" style={{ alignSelf: 'center', marginBottom: 10 }} />
        <Text style={styles.title}>Galactic Entry</Text>
        <TextInput
          style={styles.input}
          placeholder="Scanner ID"
          placeholderTextColor="#8A8A8E"
          value={scannerId}
          onChangeText={setScannerId}
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#8A8A8E"
          secureTextEntry
          value={scannerPassword}
          onChangeText={setScannerPassword}
        />
        {loading ? (
          <ActivityIndicator size="large" color="#4ECDC4" style={{ marginTop: 20 }}/>
        ) : (
          <TouchableOpacity style={styles.actionButton} onPress={handleLogin}>
            <Text style={styles.actionButtonText}>Launch!</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    justifyContent: 'center', 
    padding: 20, 
    backgroundColor: '#1A1A2E' 
  },
  animatedBg: {
    ...StyleSheet.absoluteFillObject,
  },
  card: { 
    backgroundColor: 'rgba(255, 255, 255, 0.9)', 
    borderRadius: 25, 
    padding: 30, 
    borderWidth: 3,
    borderColor: '#4ECDC4',
  },
  cardInnerBorder: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
    borderWidth: 2,
    borderColor: '#FF6B6B',
    borderRadius: 18,
  },
  title: { 
    fontSize: 34, 
    fontWeight: 'bold', 
    marginBottom: 30, 
    textAlign: 'center', 
    color: '#0D1B2A',
    fontFamily: Platform.OS === 'ios' ? 'AvenirNext-Bold' : 'sans-serif-condensed',
  },
  input: { 
    height: 55, 
    backgroundColor: '#FFFFFF',
    padding: 15, 
    marginBottom: 15, 
    borderRadius: 15, 
    fontSize: 16,
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  actionButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 15,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
