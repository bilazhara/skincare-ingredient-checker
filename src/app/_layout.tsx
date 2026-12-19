import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRootNavigationState,
  useRouter,
  useSegments,
} from "expo-router";

import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import "../services/notificationService";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { useNotificationRouting } from "../hooks/useNotificationRouting";
import { colors } from "../theme";

SplashScreen.preventAutoHideAsync();

function NavigationGuard() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  // BAGIAN 4: Notification Listener & In-App Routing
  const { pendingRoute, consumePendingRoute } = useNotificationRouting();

  useEffect(() => {
    // Tunggu navigasi dan autentikasi siap
    if (!navigationState?.key || isLoading) return;

    const firstSegment = segments[0];

    const isAuthRoute =
      firstSegment === "login" || firstSegment === "auth-test";

    // Jika belum login, arahkan ke halaman login
    if (!user) {
      if (!isAuthRoute) {
        router.replace("/login");
      }
      return;
    }

    // Jika sudah login, masuk ke beranda
    if (firstSegment === "login") {
      router.replace("/");
      return;
    }

    // Routing berdasarkan payload notifikasi
    if (pendingRoute !== null) {
      router.navigate(pendingRoute);
      consumePendingRoute();
    }
  }, [
    user,
    isLoading,
    segments,
    navigationState?.key,
    router,
    pendingRoute,
    consumePendingRoute,
  ]);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.primary,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      {/* Layar dengan tampilan sendiri tanpa header bawaan */}
      <Stack.Screen
        name="login"
        options={{
          title: "Masuk (Login)",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="index"
        options={{
          title: "Skincare Checker",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="profile"
        options={{
          title: "Profil",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="ingredient-search"
        options={{
          title: "Pencarian Bahan API",
          headerShown: false,
        }}
      />

      {/* Layar dengan header bawaan */}
      <Stack.Screen name="explore" options={{ title: "Daftar Bahan" }} />

      <Stack.Screen name="scan" options={{ title: "Scan Label" }} />

      <Stack.Screen name="api-test" options={{ title: "Test API & Promise" }} />

      <Stack.Screen
        name="auth-test"
        options={{ title: "Fitur Authentication" }}
      />

      <Stack.Screen
        name="supabase-test"
        options={{
          title: "Test Supabase & SecureStore",
        }}
      />

      {/* MODUL 6: PUSH NOTIFICATION */}
      <Stack.Screen
        name="reminder"
        options={{
          title: "Pengingat Skincare Malam",
        }}
      />

      <Stack.Screen name="push-token" options={{ title: "Token Push" }} />

      <Stack.Screen
        name="remote-push-test"
        options={{
          title: "Pengujian Push Jarak Jauh",
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <NavigationGuard />
      </ThemeProvider>
    </AuthProvider>
  );
}
