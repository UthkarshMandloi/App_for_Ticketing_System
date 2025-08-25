import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../context/AuthContext'; // Corrected path
import { ActivityIndicator, View } from 'react-native';

const InitialLayout = () => {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // --- FIX: The logic is now more flexible ---
    // An "authenticated screen" is now defined as any screen inside the (tabs) group OR the attendee screen.
    const inAuthGroup = segments[0] as string === '(tabs)' || segments[0] as string === 'attendee' || segments[0] as string === 'status';

    // If the user has a session but is not in an authenticated screen, redirect them to the home screen.
    if (session && !inAuthGroup) {
      router.replace('/(tabs)'); 
    } 
    // If the user does NOT have a session and is trying to access an authenticated screen, redirect them to login.
    else if (!session && inAuthGroup) {
      router.replace('/login');
    }
  }, [session, isLoading, segments]);

  // Display a loading indicator while the session is being checked.
  if (isLoading) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator size="large" /></View>;
  }

  return (
    <Stack>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {/* The attendee screen is presented as a modal that slides up from the bottom */}
      <Stack.Screen name="attendee" options={{ title: 'Attendee Details', presentation: 'modal' }} />
      <Stack.Screen name="status" options={{ title: 'Status' }} />
    </Stack>
  );
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <InitialLayout />
    </AuthProvider>
  );
}
