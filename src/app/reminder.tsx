import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "../theme";
import {
  cancelReminder,
  ensurePermissionAsync,
  scheduleDelayedReminder,
  scheduleNightReminder,
  sendInstantReminder,
} from "../services/notificationService";

export default function ReminderScreen() {
  const [lastId, setLastId] = useState<string | null>(null);

  const run = async (label: string, action: () => Promise<string>) => {
    try {
      const ok = await ensurePermissionAsync();
      if (!ok) return Alert.alert("Izin ditolak", "Notifikasi tidak diizinkan.");
      const id = await action();
      setLastId(id);
      Alert.alert("Berhasil", `${label} dijadwalkan.\nID: ${id}`);
    } catch (e) {
      Alert.alert("Gagal", String(e));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Pengingat Skincare Malam</Text>
        <Text style={styles.subtitle}>
          Notifikasi lokal (tanpa internet) — pengingat rutinitas skincare malam.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => run("Notifikasi skincare malam", sendInstantReminder)}
        >
          <Text style={styles.buttonText}>Kirim Pengingat Skincare Malam</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            run("Pengingat skincare malam 10 detik", () =>
              scheduleDelayedReminder(10)
            )
          }
        >
          <Text style={styles.buttonText}>Jadwalkan 10 Detik Lagi</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            run("Pengingat skincare malam harian (20:00)", () =>
              scheduleNightReminder(20, 26)
            )
          }
        >
          <Text style={styles.buttonText}>Jadwalkan Pengingat Malam (20:00)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          disabled={!lastId}
          onPress={async () => {
            await cancelReminder(lastId);
            setLastId(null);
            Alert.alert("Dibatalkan", "Pengingat terakhir berhasil dibatalkan.");
          }}
        >
          <Text style={[styles.buttonText, { color: colors.primaryDark }]}>
            Batalkan Pengingat Terakhir
          </Text>
        </TouchableOpacity>

        {lastId && <Text style={styles.idText}>ID terakhir: {lastId}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 8 },
  button: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  idText: { fontSize: 12, color: colors.textMuted, textAlign: "center" },
});