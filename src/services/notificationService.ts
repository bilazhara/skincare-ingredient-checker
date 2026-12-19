import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL_ID = "skincare-malam";

// Banner + suara tetap muncul saat aplikasi sedang dibuka (foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureAndroidChannelAsync() {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Pengingat Skincare Malam",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#C8386A",
    });
  } catch (e) {
    // Bug Expo Go Android SDK 58: setNotificationChannelAsync melempar NullPointerException.
    // Di Expo Go dilewati; di development build channel dibuat normal.
    console.warn("Lewati pembuatan channel notifikasi:", e);
  }
}

export async function ensurePermissionAsync(): Promise<boolean> {
  await ensureAndroidChannelAsync();
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

// ===== BAGIAN 1: NOTIFIKASI LOKAL & TERJADWAL =====

export async function sendInstantReminder() {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Waktunya Skincare Malam 🌙",
      body: "Yuk bersihkan wajah dan pakai skincare rutin malammu sebelum tidur.",
      sound: true,
      data: { screen: "/reminder" },
    },
    trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
  });
}

export async function scheduleDelayedReminder(seconds = 10) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat Skincare Malam 🌙",
      body: "Jangan lupa rutinitas malam: cleansing, treatment, moisturizer.",
      sound: true,
      data: { screen: "/reminder" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
      channelId: CHANNEL_ID,
    },
  });
}

export async function scheduleNightReminder(hour = 20, minute = 0) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Waktunya Skincare Malam 🌙",
      body: "Sudah malam! Saatnya bersihkan wajah dan pakai skincare rutinmu.",
      sound: true,
      data: { screen: "/reminder" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: CHANNEL_ID,
    },
  });
}

export async function cancelReminder(notificationId?: string | null) {
  if (!notificationId) return;
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

// ===== BAGIAN 2: PENDAFTARAN TOKEN PUSH =====

export async function registerForPushNotificationsAsync(): Promise<string> {
  await ensureAndroidChannelAsync();

  if (!Device.isDevice) {
    throw new Error("Token push hanya berfungsi di HP fisik, bukan emulator.");
  }

  const granted = await ensurePermissionAsync();
  if (!granted) {
    throw new Error("Izin notifikasi ditolak.");
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    (Constants.easConfig as { projectId?: string } | undefined)?.projectId;

  if (!projectId) {
    throw new Error("projectId EAS belum diatur di app.json.");
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  return token;
}

// ===== BAGIAN 3: PENGUJIAN PEMBERITAHUAN PUSH JARAK JAUH =====

const EXPO_PUSH_SEND_URL = "https://exp.host/--/api/v2/push/send";
const EXPO_PUSH_RECEIPTS_URL = "https://exp.host/--/api/v2/push/getReceipts";

export interface RemotePushPayload {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: {
    error?: string;
  };
}

export interface ExpoPushReceipt {
  status: "ok" | "error";
  message?: string;
  details?: {
    error?: string;
  };
}

export function isValidExpoPushToken(token: string): boolean {
  const trimmed = token.trim();
  return /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(trimmed);
}

export async function sendRemotePushNotificationAsync(
  payload: RemotePushPayload
): Promise<ExpoPushTicket> {
  const to = payload.to.trim();
  const title = payload.title.trim();
  const body = payload.body.trim();

  if (!to) {
    throw new Error("Token push tujuan wajib diisi.");
  }

  if (!isValidExpoPushToken(to)) {
    throw new Error(
      "Format token tidak valid. Gunakan format ExponentPushToken[...] atau ExpoPushToken[...]."
    );
  }

  if (!title) {
    throw new Error("Judul notifikasi wajib diisi.");
  }

  if (!body) {
    throw new Error("Isi pesan notifikasi wajib diisi.");
  }

  const response = await fetch(EXPO_PUSH_SEND_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to,
      sound: "default",
      title,
      body,
      channelId: CHANNEL_ID,
      priority: "high",
      data: payload.data ?? {
        screen: "/reminder",
        source: "remote-push-test",
      },
    }),
  });

  const json = (await response.json()) as {
    data?: ExpoPushTicket | ExpoPushTicket[];
    errors?: { code?: string; message?: string }[];
  };

  if (!response.ok) {
    const apiError = json.errors?.[0]?.message;
    throw new Error(
      apiError || `Gagal mengirim push notification (HTTP ${response.status}).`
    );
  }

  if (json.errors && json.errors.length > 0) {
    throw new Error(
      json.errors[0].message || "Expo Push Service menolak permintaan."
    );
  }

  const ticket = Array.isArray(json.data) ? json.data[0] : json.data;
  if (!ticket) {
    throw new Error("Respons ticket dari Expo Push Service tidak ditemukan.");
  }

  if (ticket.status === "error") {
    const detail = ticket.details?.error ? ` (${ticket.details.error})` : "";
    throw new Error(`${ticket.message || "Pengiriman push gagal"}${detail}`);
  }

  return ticket;
}

export async function getRemotePushReceiptAsync(
  ticketId: string
): Promise<ExpoPushReceipt | null> {
  const id = ticketId.trim();
  if (!id) {
    throw new Error("Ticket ID tidak boleh kosong.");
  }

  const response = await fetch(EXPO_PUSH_RECEIPTS_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ids: [id] }),
  });

  const json = (await response.json()) as {
    data?: Record<string, ExpoPushReceipt>;
    errors?: { message?: string }[];
  };

  if (!response.ok) {
    const apiError = json.errors?.[0]?.message;
    throw new Error(
      apiError || `Gagal mengecek receipt push (HTTP ${response.status}).`
    );
  }

  return json.data?.[id] ?? null;
}