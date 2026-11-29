// 1.1 IMPORTS SECTION
import type { CameraType } from "expo-camera";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { Stack } from "expo-router";
import { useRef, useState } from "react";
import {
    Alert,
    Image,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MONO = Platform.OS === "ios" ? "Courier" : "monospace";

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
            <Text style={styles.buttonText}>[ IZINKAN KAMERA ]</Text>
          </Pressable>
          <Pressable
            style={[styles.button, styles.buttonOutline]}
            onPress={() => setShowCamera(false)}
          >
            <Text style={[styles.buttonText, styles.buttonOutlineText]}>
              [ BATAL ]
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
            <Text style={[styles.buttonText, { color: "#2E7D32" }]}>
              [ BATAL ]
            </Text>
          </Pressable>

          <Pressable
            style={[styles.cameraBtn, styles.cameraBtnLight]}
            onPress={toggleFacing}
          >
            <Text style={[styles.buttonText, { color: "#2E7D32" }]}>
              [ GANTI ]
            </Text>
          </Pressable>

          <Pressable style={styles.cameraBtn} onPress={takePhoto}>
            <Text style={styles.buttonText}>[ AMBIL ]</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // 2.4 MAIN RENDER SECTION
  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: "Scan Label",
          headerStyle: { backgroundColor: "#F1F8F1" },
          headerTintColor: "#2E7D32",
        }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Scan Label Skincare</Text>
          <Text style={styles.subtitle}>
            Foto label komposisi produk, atau pilih dari galeri
          </Text>

          <Pressable style={styles.button} onPress={() => setShowCamera(true)}>
            <Text style={styles.buttonText}>[ FOTO LANGSUNG ]</Text>
          </Pressable>

          <Pressable style={styles.button} onPress={pickFromGallery}>
            <Text style={styles.buttonText}>[ PILIH DARI GALERI ]</Text>
          </Pressable>

          {photoUri && (
            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>HASIL FOTO</Text>

              <View>
                <Image source={{ uri: photoUri }} style={styles.preview} />

                {/* Tanda silang: hapus foto */}
                <Pressable style={styles.closeBtn} onPress={removePhoto}>
                  <Text style={styles.closeText}>✕</Text>
                </Pressable>
              </View>

              <Pressable style={styles.button} onPress={retakePhoto}>
                <Text style={styles.buttonText}>[ FOTO ULANG ]</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// 1.3 STYLESHEET SECTION
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F1F8F1" },
  container: { padding: 16 },
  center: { justifyContent: "center", alignItems: "center", padding: 16 },

  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#2E7D32",
    borderRadius: 10,
    padding: 16,
  },
  title: {
    fontFamily: MONO,
    fontSize: 20,
    fontWeight: "bold",
    color: "#2E7D32",
    textAlign: "center",
  },
  subtitle: {
    fontFamily: MONO,
    fontSize: 12,
    color: "#388E3C",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 16,
  },
  message: {
    fontFamily: MONO,
    fontSize: 14,
    color: "#2E7D32",
    textAlign: "center",
    marginBottom: 12,
  },

  button: {
    backgroundColor: "#E8F5E9",
    borderWidth: 1.5,
    borderColor: "#2E7D32",
    borderRadius: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginTop: 10,
    alignSelf: "stretch",
  },
  buttonText: {
    fontFamily: MONO,
    fontSize: 13,
    fontWeight: "bold",
    color: "#2E7D32",
    textAlign: "center",
  },
  buttonOutline: { backgroundColor: "#FFFFFF" },
  buttonOutlineText: { color: "#388E3C" },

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
    backgroundColor: "#E8F5E9",
    borderWidth: 1.5,
    borderColor: "#2E7D32",
    borderRadius: 6,
    paddingVertical: 14,
  },
  cameraBtnLight: { backgroundColor: "#FFFFFF" },

  previewBox: {
    marginTop: 16,
    backgroundColor: "#F1F8F1",
    borderWidth: 1,
    borderColor: "#81C784",
    borderRadius: 6,
    padding: 10,
  },
  previewLabel: {
    fontFamily: MONO,
    fontSize: 11,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 8,
  },
  preview: { width: "100%", height: 300, borderRadius: 6 },
  closeBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFEBEE",
    borderWidth: 1.5,
    borderColor: "#D32F2F",
    justifyContent: "center",
    alignItems: "center",
  },
  closeText: {
    color: "#D32F2F",
    fontSize: 16,
    fontWeight: "bold",
    lineHeight: 18,
  },
});
