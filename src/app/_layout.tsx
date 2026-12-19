import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
  useRouter,
  useSegments,
  useRootNavigationState,
} from 'expo-router';
import '../services/notificationService';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { colors } from '../theme';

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
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.primary,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      {/* Layar dengan tampilan sendiri (tanpa header bawaan) */}
      <Stack.Screen
        name="login"
        options={{ title: 'Masuk (Login)', headerShown: false }}
      />
      <Stack.Screen
        name="index"
        options={{ title: 'Skincare Checker', headerShown: false }}
      />
      <Stack.Screen
        name="profile"
        options={{ title: 'Profil', headerShown: false }}
      />
      <Stack.Screen
        name="ingredient-search"
        options={{ title: 'Pencarian Bahan API', headerShown: false }}
      />

      {/* Layar lain tetap pakai header bawaan, warnanya sudah pink */}
      <Stack.Screen name="explore" options={{ title: 'Daftar Bahan' }} />
      <Stack.Screen name="scan" options={{ title: 'Scan Label' }} />
      <Stack.Screen name="api-test" options={{ title: 'Test API & Promise' }} />
      <Stack.Screen name="auth-test" options={{ title: 'Fitur Authentication' }} />
      <Stack.Screen
        name="supabase-test"
        options={{ title: 'Test Supabase & SecureStore' }}
      />
      <Stack.Screen name="reminder" options={{ title: 'Pengingat Skincare Malam' }} />
      <Stack.Screen name="push-token" options={{ title: 'Token Push' }} />
      <Stack.Screen
        name="remote-push-test"
        options={{ title: 'Pengujian Push Jarak Jauh' }}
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