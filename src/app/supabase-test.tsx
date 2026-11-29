import { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import * as SecureStore from "expo-secure-store";
import { supabase } from "../lib/supabase";
import { colors } from "../theme";

const TOKEN_KEY = "skincare_test_token";
const TEST_TOKEN = "SKINCARE_TEST_123";

export default function SupabaseTest() {
  const [status, setStatus] = useState("Belum dilakukan pengujian");

  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);

  // Testing koneksi Supabase
  const testConnection = async () => {
    setLoading(true);

    try {
      const url = process.env.EXPO_PUBLIC_SUPABASE_URL;

      const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

      const response = await fetch(`${url}/auth/v1/settings`, {
        headers: {
          apikey: key!,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const { error } = await supabase.auth.getSession();

      if (error) throw error;

      setStatus("✅ Berhasil terhubung ke Supabase!");
    } catch (error) {
      setStatus("❌ " + String(error));
    } finally {
      setLoading(false);
    }
  };

  // Menjalankan operasi SecureStore
  const runSecureStore = async (action: () => Promise<void>) => {
    if (Platform.OS === "web") {
      setStatus("⚠️ SecureStore harus diuji di Android/iOS.");
      return;
    }

    try {
      await action();
    } catch (error) {
      setStatus("❌ " + String(error));
    }
  };

  // Menyimpan token
  const saveToken = () =>
    runSecureStore(async () => {
      await SecureStore.setItemAsync(TOKEN_KEY, TEST_TOKEN);

      setStatus("✅ Token berhasil disimpan");
    });

  // Mengambil token
  const loadToken = () =>
    runSecureStore(async () => {
      const savedToken = await SecureStore.getItemAsync(TOKEN_KEY);

      setToken(savedToken ?? "");

      setStatus(
        savedToken
          ? "✅ Token berhasil diambil"
          : "⚠️ Tidak ada token tersimpan",
      );
    });

  // Menghapus token
  const deleteToken = () =>
    runSecureStore(async () => {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      setToken("");
      setStatus("✅ Token berhasil dihapus");
    });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Supabase & SecureStore Test</Text>

        <Text style={styles.subtitle}>Skincare Ingredient Checker</Text>

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.7 }]}
          onPress={testConnection}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Connecting..." : "Test connection"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={saveToken}>
          <Text style={styles.buttonText}>Save token</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={loadToken}>
          <Text style={styles.buttonText}>Load token</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={deleteToken}>
          <Text style={styles.buttonText}>Delete token</Text>
        </TouchableOpacity>

        <View style={styles.result}>
          <Text style={styles.status}>{status}</Text>

          <Text style={styles.token}>Token: {token || "(kosong)"}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.bg,
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 24,
    backgroundColor: colors.card,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    textAlign: "center",
    color: colors.textMuted,
    marginVertical: 12,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    padding: 14,
    marginVertical: 6,
  },
  buttonText: {
    textAlign: "center",
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  result: {
    marginTop: 20,
    padding: 15,
    backgroundColor: colors.primarySoft,
    borderRadius: 14,
  },
  status: {
    color: colors.primaryDark,
    fontWeight: "bold",
  },
  token: {
    marginTop: 10,
    color: colors.text,
  },
});
