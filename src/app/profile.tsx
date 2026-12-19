import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import BottomNav from "../components/BottomNav";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { colors } from "../theme";

type IconName = keyof typeof Ionicons.glyphMap;

// Semua halaman yang dulu ada di tombol beranda dipindah ke sini
const DEV_TOOLS: { label: string; icon: IconName; href: string }[] = [
  { label: "Explore (Daftar Bahan)", icon: "compass-outline", href: "/explore" },
  { label: "Test API & Promise", icon: "code-slash-outline", href: "/api-test" },
  { label: "Pengingat Lokal (Notifikasi)", icon: "notifications-outline", href: "/reminder" },
  { label: "Token Push", icon: "key-outline", href: "/push-token" },
  {
    label: "Pengujian Push Jarak Jauh",
    icon: "paper-plane-outline",
    href: "/remote-push-test",
  },
  { 
    label: "Test Supabase & SecureStore",
    icon: "server-outline",
    href: "/supabase-test",
  },
  { label: "Autentikasi", icon: "lock-closed-outline", href: "/auth-test" },
];

export default function Profile() {
  const router = useRouter();
  const { user } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const email = user?.email ?? "-";
  const initials = (user?.email ?? "?").slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await supabase.auth.signOut();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Profil</Text>

        {/* Info akun */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.email} numberOfLines={1}>
              {email}
            </Text>
            <Text style={styles.sessionText}>Sesi aktif</Text>
          </View>
        </View>

        {/* Developer tools */}
        <Text style={styles.sectionLabel}>Developer tools</Text>
        <View style={styles.list}>
          {DEV_TOOLS.map((item, index) => (
            <TouchableOpacity
              key={item.href}
              style={[
                styles.listItem,
                index < DEV_TOOLS.length - 1 && styles.listItemDivider,
              ]}
              onPress={() => router.push(item.href as never)}
              activeOpacity={0.7}
            >
              <Ionicons name={item.icon} size={20} color={colors.primary} />
              <Text style={styles.listText}>{item.label}</Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.placeholder}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Keluar */}
        <TouchableOpacity
          style={[styles.logoutButton, loggingOut && { opacity: 0.7 }]}
          onPress={handleLogout}
          disabled={loggingOut}
          activeOpacity={0.8}
        >
          {loggingOut ? (
            <ActivityIndicator size="small" color={colors.primaryDark} />
          ) : (
            <Ionicons
              name="log-out-outline"
              size={18}
              color={colors.primaryDark}
            />
          )}
          <Text style={styles.logoutText}>
            {loggingOut ? "Keluar..." : "Keluar"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav active="profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 20,
    gap: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 18,
    padding: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 15,
  },
  email: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  sessionText: {
    fontSize: 12,
    color: colors.primary,
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 6,
  },
  list: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 18,
    overflow: "hidden",
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  listItemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.primarySoft,
  },
  listText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFE4EA",
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 6,
  },
  logoutText: {
    color: colors.primaryDark,
    fontWeight: "700",
    fontSize: 15,
  },
});