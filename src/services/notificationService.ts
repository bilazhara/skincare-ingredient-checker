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
      channelId: CHANNEL_ID,
      data: { screen: "/reminder" },
    },
    trigger: null,
  });
}

export async function scheduleDelayedReminder(seconds = 10) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Pengingat Skincare Malam 🌙",
      body: "Jangan lupa rutinitas malam: cleansing, treatment, moisturizer.",
      sound: true,
      channelId: CHANNEL_ID,
      data: { screen: "/reminder" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      repeats: false,
    },
  });
}

export async function scheduleNightReminder(hour = 20, minute = 0) {
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Waktunya Skincare Malam 🌙",
      body: "Sudah malam! Saatnya bersihkan wajah dan pakai skincare rutinmu.",
      sound: true,
      channelId: CHANNEL_ID,
      data: { screen: "/reminder" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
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