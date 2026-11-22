import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
  useRouter,
  useSegments,
  useRootNavigationState,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '../context/AuthContext';

SplashScreen.preventAutoHideAsync();

function NavigationGuard() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    // Tunggu hingga navigasi selesai diinisialisasi dan status auth siap
    if (!navigationState?.key || isLoading) return;

    const firstSegment = segments[0];
    const isAuthRoute = firstSegment === 'login' || firstSegment === 'auth-test';

    // Jika belum login dan sedang mengakses halaman selain login/auth -> arahkan ke login
    if (!user && !isAuthRoute) {
      router.replace('/login');
    } else if (user && firstSegment === 'login') {
      // Jika sudah login tapi berada di halaman login -> langsung masuk ke beranda
      router.replace('/');
    }
  }, [user, isLoading, segments, navigationState?.key, router]);

  return (
    <Stack>
      <Stack.Screen
        name="login"
        options={{
          title: 'Masuk (Login)',
          headerStyle: { backgroundColor: '#F1F8F1' },
          headerTintColor: '#2E7D32',
          headerBackVisible: false,
        }}
      />
      <Stack.Screen
        name="index"
        options={{
          title: 'Skincare Checker',
          headerStyle: { backgroundColor: '#F1F8F1' },
          headerTintColor: '#2E7D32',
        }}
      />
      <Stack.Screen
        name="explore"
        options={{
          title: 'Daftar Bahan',
          headerStyle: { backgroundColor: '#F1F8F1' },
          headerTintColor: '#2E7D32',
        }}
      />
      <Stack.Screen
        name="ingredient-search"
        options={{
          title: 'Pencarian Bahan API',
          headerStyle: { backgroundColor: '#F1F8F1' },
          headerTintColor: '#2E7D32',
        }}
      />
      <Stack.Screen
        name="api-test"
        options={{
          title: 'Test API & Promise',
          headerStyle: { backgroundColor: '#F1F8F1' },
          headerTintColor: '#2E7D32',
        }}
      />
      <Stack.Screen
        name="auth-test"
        options={{
          title: 'Fitur Authentication',
          headerStyle: { backgroundColor: '#F1F8F1' },
          headerTintColor: '#2E7D32',
        }}
      />
      <Stack.Screen
        name="supabase-test"
        options={{
          title: 'Test Supabase & SecureStore',
          headerStyle: { backgroundColor: '#F1F8F1' },
          headerTintColor: '#2E7D32',
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <AuthProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <NavigationGuard />
      </ThemeProvider>
    </AuthProvider>
  );
}
