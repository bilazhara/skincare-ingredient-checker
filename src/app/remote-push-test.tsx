import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  ExpoPushReceipt,
  ExpoPushTicket,
  getRemotePushReceiptAsync,
  registerForPushNotificationsAsync,
  sendRemotePushNotificationAsync,
} from "../services/notificationService";
import { colors } from "../theme";

const TARGET_ROUTES = [
  { label: "Pengingat", value: "/reminder" },
  { label: "Cari Bahan", value: "/ingredient-search" },
  { label: "Beranda", value: "/" },
  { label: "Daftar Bahan", value: "/explore" },
];

const PRESET_MESSAGES = [
  {
    label: "Skincare Malam",
    title: "Waktunya Skincare Malam 🌙",
    body: "Jangan lupa cleansing, hydrating toner, dan moisturizer malam ini.",
    screen: "/reminder",
  },
  {
    label: "Peringatan Kombinasi",
    title: "Tips Kombinasi Bahan ⚠️",
    body: "Retinol sebaiknya tidak dipakai bersamaan dengan Glycolic Acid.",
    screen: "/",
  },
  {
    label: "Cek Kandungan",
    title: "Info Bahan Baru ✨",
    body: "Telusuri fungsi Niacinamide & Ceramide di menu Pencarian Bahan.",
    screen: "/ingredient-search",
  },
];

export default function RemotePushTestScreen() {
  const params = useLocalSearchParams<{ token?: string }>();
  const initialToken = typeof params.token === "string" ? params.token : "";

  const [token, setToken] = useState(initialToken);
  const [title, setTitle] = useState(PRESET_MESSAGES[0].title);
  const [body, setBody] = useState(PRESET_MESSAGES[0].body);
  const [targetScreen, setTargetScreen] = useState(PRESET_MESSAGES[0].screen);

  const [fetchingToken, setFetchingToken] = useState(false);
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [checkingReceipt, setCheckingReceipt] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<ExpoPushTicket | null>(null);
  const [receipt, setReceipt] = useState<ExpoPushReceipt | null>(null);
  const [sentAt, setSentAt] = useState<string | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const clearScheduledCountdown = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setCountdown(null);
  };

  const handleFetchToken = async () => {
    setFetchingToken(true);
    setError(null);
    try {
      const pushToken = await registerForPushNotificationsAsync();
      setToken(pushToken);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setFetchingToken(false);
    }
  };

  const handlePasteToken = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (!text.trim()) {
        Alert.alert("Info", "Clipboard masih kosong.");
        return;
      }
      setToken(text.trim());
      setError(null);
    } catch {
      Alert.alert("Gagal", "Tidak dapat membaca clipboard.");
    }
  };

  const executeSend = async () => {
    setSending(true);
    setError(null);
    setTicket(null);
    setReceipt(null);

    try {
      const result = await sendRemotePushNotificationAsync({
        to: token,
        title,
        body,
        data: {
          screen: targetScreen,
          source: "remote-push-test",
          sentAt: new Date().toISOString(),
        },
      });
      if (!isMountedRef.current) return;
      setTicket(result);
      setSentAt(new Date().toLocaleTimeString("id-ID"));
    } catch (e) {
      if (!isMountedRef.current) return;
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (isMountedRef.current) {
        setSending(false);
      }
    }
  };

  const handleDelayedSend = () => {
    if (sending || countdown !== null) return;
    setError(null);
    setTicket(null);
    setReceipt(null);

    let remaining = 5;
    setCountdown(remaining);

    intervalRef.current = setInterval(() => {
      remaining -= 1;
      if (!isMountedRef.current) {
        clearScheduledCountdown();
        return;
      }

      if (remaining <= 0) {
        clearScheduledCountdown();
        void executeSend();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const handleCheckReceipt = async () => {
    if (!ticket?.id || checkingReceipt) return;
    setCheckingReceipt(true);
    setError(null);
    try {
      const result = await getRemotePushReceiptAsync(ticket.id);
      if (!result) {
        Alert.alert(
          "Belum Tersedia",
          "Receipt pengiriman belum tersedia di server Expo. Coba cek lagi beberapa detik lagi."
        );
      } else {
        setReceipt(result);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setCheckingReceipt(false);
    }
  };

  const handleCopyPayload = async () => {
    const payload = {
      to: token.trim() || "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
      sound: "default",
      title: title.trim(),
      body: body.trim(),
      data: { screen: targetScreen, source: "expo-push-tool" },
    };
    await Clipboard.setStringAsync(JSON.stringify(payload, null, 2));
    Alert.alert(
      "Disalin",
      "Payload JSON berhasil disalin. Anda dapat menempelkannya di https://expo.dev/notifications."
    );
  };

  const busy = sending || fetchingToken || countdown !== null;

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Pengujian Push Jarak Jauh</Text>
        <Text style={styles.subtitle}>
          Kirim notifikasi jarak jauh melalui Expo Push Service
          (exp.host/--/api/v2/push/send) ke token perangkat fisik.
        </Text>

        {/* Langkah 1: Token Push */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. Token Push Tujuan</Text>
          <TextInput
            style={styles.input}
            value={token}
            onChangeText={setToken}
            placeholder="ExponentPushToken[...]"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!busy}
          />

          <View style={styles.rowButtons}>
            <TouchableOpacity
              style={[styles.secondaryBtn, busy && styles.disabled]}
              onPress={handleFetchToken}
              disabled={busy}
            >
              {fetchingToken ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="key-outline" size={16} color={colors.primary} />
              )}
              <Text style={styles.secondaryBtnText}>Ambil Token HP</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryBtn, busy && styles.disabled]}
              onPress={handlePasteToken}
              disabled={busy}
            >
              <Ionicons
                name="clipboard-outline"
                size={16}
                color={colors.primary}
              />
              <Text style={styles.secondaryBtnText}>Tempel Token</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Langkah 2: Konten & Data Payload */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>2. Konten & Data Notifikasi</Text>

          <Text style={styles.fieldLabel}>Preset Cepat</Text>
          <View style={styles.chipsWrap}>
            {PRESET_MESSAGES.map((preset) => (
              <TouchableOpacity
                key={preset.label}
                style={styles.chip}
                onPress={() => {
                  setTitle(preset.title);
                  setBody(preset.body);
                  setTargetScreen(preset.screen);
                }}
                disabled={busy}
              >
                <Text style={styles.chipText}>{preset.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Judul Notifikasi</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Judul notifikasi"
            placeholderTextColor={colors.placeholder}
            editable={!busy}
          />

          <Text style={styles.fieldLabel}>Isi Pesan</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={body}
            onChangeText={setBody}
            placeholder="Isi pesan push notification"
            placeholderTextColor={colors.placeholder}
            multiline
            textAlignVertical="top"
            editable={!busy}
          />

          <Text style={styles.fieldLabel}>Target Data Rute (data.screen)</Text>
          <View style={styles.chipsWrap}>
            {TARGET_ROUTES.map((route) => {
              const active = targetScreen === route.value;
              return (
                <TouchableOpacity
                  key={route.value}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setTargetScreen(route.value)}
                  disabled={busy}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                  >
                    {route.label} ({route.value})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Langkah 3: Kirim */}
        <TouchableOpacity
          style={[styles.primaryBtn, busy && styles.disabled]}
          onPress={executeSend}
          disabled={busy}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
          )}
          <Text style={styles.primaryBtnText}>
            {sending ? "Mengirim Push..." : "Kirim Push Sekarang"}
          </Text>
        </TouchableOpacity>

        {countdown === null ? (
          <TouchableOpacity
            style={[styles.secondaryBtnFull, busy && styles.disabled]}
            onPress={handleDelayedSend}
            disabled={busy}
          >
            <Ionicons name="timer-outline" size={18} color={colors.primary} />
            <Text style={styles.secondaryBtnText}>
              Kirim Jeda 5 Detik (Uji Background / Killed)
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={clearScheduledCountdown}
          >
            <Text style={styles.cancelBtnText}>
              Mengirim dalam {countdown} detik... (Ketuk untuk Batal)
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.outlineBtn, busy && styles.disabled]}
          onPress={handleCopyPayload}
          disabled={busy}
        >
          <Ionicons name="code-working-outline" size={16} color={colors.text} />
          <Text style={styles.outlineBtnText}>
            Salin Payload JSON (expo.dev/notifications)
          </Text>
        </TouchableOpacity>

        {/* Error Box */}
        {!!error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Gagal Mengirim Push</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Hasil Ticket Push */}
        {ticket && (
          <View style={styles.successBox}>
            <Text style={styles.successTitle}>
              Push Terkirim ke Expo Server
            </Text>
            <Text style={styles.resultLine}>Status Ticket: {ticket.status}</Text>
            {ticket.id ? (
              <Text selectable style={styles.resultLine}>
                Ticket ID: {ticket.id}
              </Text>
            ) : null}
            {sentAt ? (
              <Text style={styles.resultLine}>Waktu Kirim: {sentAt}</Text>
            ) : null}

            {ticket.id ? (
              <TouchableOpacity
                style={[styles.receiptBtn, checkingReceipt && styles.disabled]}
                onPress={handleCheckReceipt}
                disabled={checkingReceipt}
              >
                {checkingReceipt ? (
                  <ActivityIndicator size="small" color={colors.success} />
                ) : (
                  <Ionicons
                    name="checkmark-done-outline"
                    size={16}
                    color={colors.success}
                  />
                )}
                <Text style={styles.receiptBtnText}>
                  Cek Receipt Pengiriman (FCM/APNs)
                </Text>
              </TouchableOpacity>
            ) : null}

            {receipt ? (
              <View style={styles.receiptBox}>
                <Text style={styles.resultLine}>
                  Status Receipt: {receipt.status}
                </Text>
                {receipt.message ? (
                  <Text style={styles.resultLine}>Pesan: {receipt.message}</Text>
                ) : null}
                {receipt.details?.error ? (
                  <Text style={styles.resultLine}>
                    Detail: {receipt.details.error}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        )}

        {/* Panduan Uji */}
        <View style={styles.guideBox}>
          <Text style={styles.guideTitle}>Checklist Uji Push Jarak Jauh</Text>
          <Text style={styles.guideText}>
            1. Gunakan HP fisik & Development Build (Expo Go SDK 58 tidak
            mendukung remote push Android).
          </Text>
          <Text style={styles.guideText}>
            2. Foreground: tekan tombol Kirim Push Sekarang saat aplikasi
            terbuka.
          </Text>
          <Text style={styles.guideText}>
            3. Background/Killed: tekan tombol Kirim Jeda 5 Detik, lalu segera
            keluar ke Home atau tutup aplikasi sebelum hitungan berakhir.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 12, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.text,
  },
  multilineInput: {
    minHeight: 72,
  },
  rowButtons: {
    flexDirection: "row",
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnFull: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#FFFFFF",
  },
  primaryBtn: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
  cancelBtn: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  cancelBtnText: {
    color: colors.warning,
    fontWeight: "700",
    fontSize: 13,
  },
  outlineBtn: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    padding: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  disabled: {
    opacity: 0.55,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.danger,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
    lineHeight: 18,
  },
  successBox: {
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: colors.successBorder,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  successTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.success,
  },
  resultLine: {
    fontSize: 12,
    color: colors.text,
    lineHeight: 18,
  },
  receiptBtn: {
    marginTop: 6,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colors.successBorder,
    borderRadius: 10,
    paddingVertical: 10,
  },
  receiptBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.success,
  },
  receiptBox: {
    marginTop: 6,
    padding: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    gap: 2,
  },
  guideBox: {
    backgroundColor: colors.infoBg,
    borderWidth: 1,
    borderColor: colors.infoBorder,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  guideTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.info,
    marginBottom: 2,
  },
  guideText: {
    fontSize: 12,
    color: colors.text,
    lineHeight: 18,
  },
});
