import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "../theme";

export type TabKey = "home" | "scan" | "search" | "profile";

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: {
  key: TabKey;
  label: string;
  href: string;
  icon: IconName;
  activeIcon: IconName;
}[] = [
  {
    key: "home",
    label: "Beranda",
    href: "/",
    icon: "flask-outline",
    activeIcon: "flask",
  },
  {
    key: "scan",
    label: "Scan",
    href: "/scan",
    icon: "scan-outline",
    activeIcon: "scan",
  },
  {
    key: "search",
    label: "Cari",
    href: "/ingredient-search",
    icon: "search-outline",
    activeIcon: "search",
  },
  {
    key: "profile",
    label: "Profil",
    href: "/profile",
    icon: "person-outline",
    activeIcon: "person",
  },
];

export default function BottomNav({ active }: { active: TabKey }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handlePress = (tab: (typeof TABS)[number]) => {
    if (tab.key === active) return;
    // Scan di-push supaya tombol kembali di halaman scan tetap berfungsi
    if (tab.key === "scan") {
      router.push(tab.href as never);
    } else {
      router.replace(tab.href as never);
    }
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.item}
            onPress={() => handlePress(tab)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isActive ? tab.activeIcon : tab.icon}
              size={22}
              color={isActive ? colors.primary : colors.textMuted}
            />
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.primaryBorder,
    paddingTop: 8,
  },
  item: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  label: {
    fontSize: 11,
    color: colors.textMuted,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: "700",
  },
});
