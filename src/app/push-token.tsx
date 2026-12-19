import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "../theme";
import { registerForPushNotificationsAsync } from "../services/notificationService";

export default function PushTokenScreen() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setToken(await registerForPushNotificationsAsync());
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    handleRegister();
  }, [handleRegister]);

  const handleCopy = async () => {
    if (!token) return;
    await Clipboard.setStringAsync(token);
    Alert.alert("Disalin", "Token push berhasil disalin.");
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Token Push Expo</Text>
        <Text style={styles.subtitle}>
          Tempel token ini di https://expo.dev/notifications untuk menguji push.
        </Text>

        <View style={styles.card}>
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : error ? (
            <Text style={styles.error}>{error}</Text>
          ) : (
            <Text selectable style={styles.token}>
              {token ?? "Token belum tersedia."}
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={[styles.button, (!token || loading) && { opacity: 0.5 }]}
          disabled={!token || loading}
          onPress={handleCopy}
        >
          <Ionicons name="copy-outline" size={18} color="#fff" />
          <Text style={styles.buttonText}>Salin Token</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={handleRegister}>
          <Text style={[styles.buttonText, { color: colors.primary }]}>
            Ambil Ulang Token
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() =>
            router.push({
              pathname: "/remote-push-test",
              params: token ? { token } : undefined,
            } as never)
          }
        >
          <Text style={[styles.buttonText, { color: colors.primary }]}>
            Uji Kirim Push Jarak Jauh
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 18,
    padding: 16,
    minHeight: 80,
    justifyContent: "center",
  },
  token: { fontSize: 13, color: colors.text, textAlign: "center" },
  error: { fontSize: 13, color: colors.danger },
  button: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButton: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});