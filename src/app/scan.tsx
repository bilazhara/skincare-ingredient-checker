// 1.1 IMPORTS SECTION
import type { CameraType } from "expo-camera";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useRef, useState } from "react";
import {
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import BottomNav from "../components/BottomNav";
import { colors } from "../theme";

// 1.2 EXPORT DEFAULT FUNCTION
export default function ScanScreen() {
  // 2.1 STATE SECTION
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [facing, setFacing] = useState<CameraType>("back");
  const cameraRef = useRef<CameraView>(null);

  // 2.2 FUNCTION SECTION
  // Poin 1: ambil foto langsung (expo-camera)
  async function takePhoto() {
    const photo = await cameraRef.current?.takePictureAsync();
    if (photo) {
      setPhotoUri(photo.uri);
      setShowCamera(false);
    }
  }

  // Hapus foto yang salah supaya bisa diulang
  function removePhoto() {
    setPhotoUri(null);
  }

  // Foto ulang: hapus foto lama lalu buka kamera lagi
  function retakePhoto() {
    setPhotoUri(null);
    setShowCamera(true);
  }

  function toggleFacing() {
    setFacing((prev) => (prev === "back" ? "front" : "back"));
  }

  // Poin 2: pilih dari galeri (expo-image-picker)
  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Izin galeri ditolak");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
    });

    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  // 2.3 CONDITIONAL RENDERING
  if (showCamera) {
    if (!permission) {
      return <View style={styles.screen} />;
    }

    if (!permission.granted) {
      return (
        <View style={[styles.screen, styles.center]}>
          <Text style={styles.message}>Aplikasi membutuhkan akses kamera</Text>
          <Pressable style={styles.button} onPress={requestPermission}>
            <Text style={styles.buttonText}>Izinkan kamera</Text>
          </Pressable>
          <Pressable
            style={[styles.button, styles.buttonOutline]}
            onPress={() => setShowCamera(false)}
          >
            <Text style={[styles.buttonText, styles.buttonOutlineText]}>
              Batal
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        <CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing} />

        {/* Tombol melayang di atas kamera, dinaikkan sesuai tinggi navigation bar */}
        <View
          style={[styles.cameraActions, { paddingBottom: insets.bottom + 16 }]}
        >
          <Pressable
            style={[styles.cameraBtn, styles.cameraBtnLight]}
            onPress={() => setShowCamera(false)}
          >
            <Text style={[styles.buttonText, { color: colors.primary }]}>
              Batal
            </Text>
          </Pressable>

          <Pressable
            style={[styles.cameraBtn, styles.cameraBtnLight]}
            onPress={toggleFacing}
          >
            <Text style={[styles.buttonText, { color: colors.primary }]}>
              Ganti
            </Text>
          </Pressable>

          <Pressable style={styles.cameraBtn} onPress={takePhoto}>
            <Text style={styles.buttonText}>Ambil</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // 2.4 MAIN RENDER SECTION
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Scan label</Text>
          <Text style={styles.subtitle}>
            Foto komposisi produk, atau pilih dari galeri
          </Text>

          <Pressable style={styles.button} onPress={() => setShowCamera(true)}>
            <Text style={styles.buttonText}>Foto langsung</Text>
          </Pressable>

          <Pressable
            style={[styles.button, styles.buttonOutline]}
            onPress={pickFromGallery}
          >
            <Text style={[styles.buttonText, styles.buttonOutlineText]}>
              Pilih dari galeri
            </Text>
          </Pressable>

          {photoUri && (
            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>Hasil foto</Text>

              <View>
                <Image source={{ uri: photoUri }} style={styles.preview} />

                {/* Tanda silang: hapus foto */}
                <Pressable style={styles.closeBtn} onPress={removePhoto}>
                  <Text style={styles.closeText}>✕</Text>
                </Pressable>
              </View>

              <Pressable style={styles.button} onPress={retakePhoto}>
                <Text style={styles.buttonText}>Foto ulang</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      <BottomNav active="scan" />
    </View>
  );
}

// 1.3 STYLESHEET SECTION
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16, paddingBottom: 24 },
  center: { justifyContent: "center", alignItems: "center", padding: 16 },

  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 24,
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 12,
  },
  message: {
    fontSize: 14,
    color: colors.text,
    textAlign: "center",
    marginBottom: 12,
  },

  button: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 10,
    alignSelf: "stretch",
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
    textAlign: "center",
  },
  buttonOutline: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
  },
  buttonOutlineText: { color: colors.primary },

  cameraActions: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 12,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  cameraBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
  },
  cameraBtnLight: { backgroundColor: "#FFFFFF" },

  previewBox: {
    marginTop: 16,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    padding: 10,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: colors.primary,
    marginBottom: 8,
  },
  preview: { width: "100%", height: 300, borderRadius: 10 },
  closeBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.dangerBg,
    borderWidth: 1.5,
    borderColor: colors.danger,
    justifyContent: "center",
    alignItems: "center",
  },
  closeText: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: "bold",
    lineHeight: 18,
  },
});