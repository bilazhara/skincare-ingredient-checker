import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

type NotificationRoute = "/" | "/reminder" | "/ingredient-search" | "/explore";

// Validasi tujuan routing dari payload
function resolveNotificationRoute(screen: unknown): NotificationRoute {
  switch (screen) {
    case "/reminder":
    case "/ingredient-search":
    case "/explore":
    case "/":
      return screen;

    default:
      return "/";
  }
}

export function useNotificationRouting() {
  const [pendingRoute, setPendingRoute] = useState<NotificationRoute | null>(
    null,
  );

  const lastResponseKey = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === "web") return;

    let active = true;
    let receivedLiveResponse = false;

    function handleResponse(response: Notifications.NotificationResponse) {
      if (!active) return;

      if (
        response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER
      ) {
        return;
      }

      const notification = response.notification;
      const key = `${notification.request.identifier}-${notification.date}`;

      // Mencegah routing ganda
      if (lastResponseKey.current === key) return;

      lastResponseKey.current = key;

      const screen = notification.request.content.data?.screen;
      const route = resolveNotificationRoute(screen);

      console.log("[Notification Tapped]", screen);
      console.log("[Notification Routing]", route);

      setPendingRoute(route);
    }

    // Foreground: menerima notifikasi
    const receivedListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log(
          "[Notification Received]",
          notification.request.content.title,
        );

        console.log(
          "[Notification Payload]",
          notification.request.content.data,
        );
      },
    );

    // Menangani notifikasi yang diketuk pengguna
    const responseListener =
      Notifications.addNotificationResponseReceivedListener((response) => {
        receivedLiveResponse = true;
        handleResponse(response);
      });

    // Cold start: aplikasi dibuka melalui notifikasi
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response && active && !receivedLiveResponse) {
          console.log("[Notification Cold Start]");
          handleResponse(response);
        }
      })
      .catch((error) => {
        console.warn("[Notification Error]", error);
      });

    // Cleanup listener
    return () => {
      active = false;
      receivedListener.remove();
      responseListener.remove();
    };
  }, []);

  const consumePendingRoute = useCallback(() => {
    setPendingRoute(null);

    Notifications.clearLastNotificationResponseAsync().catch((error) => {
      console.warn("[Clear Notification Error]", error);
    });
  }, []);

  return {
    pendingRoute,
    consumePendingRoute,
  };
}
