import type { CameraType } from "expo-camera";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import BottomNav from "../components/BottomNav";
import { scanIngredients } from "../services/ocrService";
import { colors } from "../theme";

// MAIN COMPONENT
export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // CAMERA STATE
  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [facing, setFacing] = useState<CameraType>("back");

  const cameraRef = useRef<CameraView>(null);

  // OCR STATE
  const [ocrText, setOcrText] = useState("");
  const [loading, setLoading] = useState(false);
  const [ocrError, setOcrError] = useState("");

  // RESET OCR
  function resetOcr() {
    setOcrText("");
    setOcrError("");
  }

  // CAMERA
  async function takePhoto() {
    try {
      const photo = await cameraRef.current?.takePictureAsync();

      if (photo) {
        resetOcr();
        setPhotoUri(photo.uri);
        setShowCamera(false);
      }
    } catch {
      Alert.alert("Error", "Gagal mengambil foto.");
    }
  }

  function removePhoto() {
    setPhotoUri(null);
    resetOcr();
  }

  function retakePhoto() {
    setPhotoUri(null);
    resetOcr();
    setShowCamera(true);
  }

  function toggleFacing() {
    setFacing((prev) => (prev === "back" ? "front" : "back"));
  }

  // IMAGE PICKER
  async function pickFromGallery() {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert("Izin galeri ditolak");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 1,
      });

      if (!result.canceled) {
        resetOcr();
        setPhotoUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert("Error", "Gagal membuka galeri.");
    }
  }

  // OCR PROCESSING
  async function handleScan() {
    if (!photoUri || loading) return;

    setLoading(true);
    setOcrError("");
    setOcrText("");

    try {
      const result = await scanIngredients(photoUri);
      setOcrText(result);
    } catch (error) {
      setOcrError(
        error instanceof Error
          ? error.message
          : "Gagal membaca komposisi skincare.",
      );
    } finally {
      setLoading(false);
    }
  }

  // EXPO CLIPBOARD: COPY
  async function copyIngredients() {
    if (!ocrText.trim()) {
      Alert.alert("Informasi", "Belum ada teks untuk disalin.");
      return;
    }

    try {
      await Clipboard.setStringAsync(ocrText);

      Alert.alert("Berhasil", "Komposisi skincare disalin ke clipboard.");
    } catch {
      Alert.alert("Error", "Gagal menyalin teks.");
    }
  }

  // EXPO CLIPBOARD: PASTE
  async function pasteIngredients() {
    try {
      const text = await Clipboard.getStringAsync();

      if (!text.trim()) {
        Alert.alert("Informasi", "Clipboard masih kosong.");
        return;
      }

      setOcrText(text);
      setOcrError("");
    } catch {
      Alert.alert("Error", "Gagal membaca clipboard.");
    }
  }

  // NAVIGATE TO INGREDIENT SEARCH
  function handleAnalyze() {
    if (!ocrText.trim()) {
      Alert.alert("Informasi", "Scan atau masukkan komposisi terlebih dahulu.");
      return;
    }

    router.push({
      pathname: "/ingredient-search",
      params: {
        scannedText: ocrText.trim(),
      },
    });
  }

  // CAMERA RENDER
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

  // MAIN RENDER
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.title}>Scan label</Text>

          <Text style={styles.subtitle}>
            Foto komposisi produk, atau pilih dari galeri
          </Text>

          <Pressable
            style={[styles.button, loading && styles.disabledButton]}
            disabled={loading}
            onPress={() => setShowCamera(true)}
          >
            <Text style={styles.buttonText}>Foto langsung</Text>
          </Pressable>

          <Pressable
            style={[
              styles.button,
              styles.buttonOutline,
              loading && styles.disabledButton,
            ]}
            disabled={loading}
            onPress={pickFromGallery}
          >
            <Text style={[styles.buttonText, styles.buttonOutlineText]}>
              Pilih dari galeri
            </Text>
          </Pressable>

          {/* PHOTO PREVIEW */}
          {photoUri && (
            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>Hasil foto</Text>

              <View>
                <Image
                  source={{ uri: photoUri }}
                  style={styles.preview}
                  resizeMode="contain"
                />

                <Pressable
                  style={styles.closeBtn}
                  disabled={loading}
                  onPress={removePhoto}
                >
                  <Text style={styles.closeText}>✕</Text>
                </Pressable>
              </View>

              <Pressable
                style={[
                  styles.button,
                  styles.buttonOutline,
                  loading && styles.disabledButton,
                ]}
                disabled={loading}
                onPress={retakePhoto}
              >
                <Text style={[styles.buttonText, styles.buttonOutlineText]}>
                  Foto ulang
                </Text>
              </Pressable>

              <Text style={styles.helperText}>
                Foto akan dikirim ke layanan OCR untuk membaca tulisan pada
                label.
              </Text>

              {/* OCR BUTTON */}
              <Pressable
                style={[styles.button, loading && styles.disabledButton]}
                disabled={loading}
                onPress={handleScan}
              >
                {loading ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color="#FFFFFF" />

                    <Text style={styles.buttonText}>Membaca komposisi...</Text>
                  </View>
                ) : (
                  <Text style={styles.buttonText}>Baca komposisi</Text>
                )}
              </Pressable>
            </View>
          )}

          {/* OCR ERROR */}
          {!!ocrError && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{ocrError}</Text>
            </View>
          )}

          {/* OCR RESULT */}
          <View style={styles.resultSection}>
            <Text style={styles.resultTitle}>Hasil scan ingredients</Text>

            <Text style={styles.helperText}>
              Periksa dan koreksi tulisan hasil scan sebelum mencari informasi
              ingredients.
            </Text>

            <TextInput
              style={styles.ocrInput}
              multiline
              editable={!loading}
              value={ocrText}
              onChangeText={setOcrText}
              placeholder="Hasil pembacaan komposisi akan muncul di sini..."
              placeholderTextColor={colors.placeholder}
              textAlignVertical="top"
            />

            {/* CLIPBOARD ACTIONS */}
            <View style={styles.clipboardRow}>
              <Pressable
                style={[
                  styles.button,
                  styles.buttonOutline,
                  styles.clipboardButton,
                  loading && styles.disabledButton,
                ]}
                disabled={loading}
                onPress={copyIngredients}
              >
                <Text style={[styles.buttonText, styles.buttonOutlineText]}>
                  Salin teks
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.button,
                  styles.buttonOutline,
                  styles.clipboardButton,
                  loading && styles.disabledButton,
                ]}
                disabled={loading}
                onPress={pasteIngredients}
              >
                <Text style={[styles.buttonText, styles.buttonOutlineText]}>
                  Tempel teks
                </Text>
              </Pressable>
            </View>

            {/* ANALYZE BUTTON */}
            <Pressable
              style={[
                styles.button,
                (!ocrText.trim() || loading) && styles.disabledButton,
              ]}
              disabled={!ocrText.trim() || loading}
              onPress={handleAnalyze}
            >
              <Text style={styles.buttonText}>Cek ingredients</Text>
            </Pressable>

            <Text style={styles.disclaimer}>
              Hasil OCR mungkin mengandung kesalahan pembacaan. Pastikan
              komposisi sesuai dengan label asli produk.
            </Text>
          </View>
        </View>
      </ScrollView>

      <BottomNav active="scan" />
    </View>
  );
}

// STYLESHEET
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  container: {
    padding: 16,
    paddingBottom: 24,
  },

  center: {
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },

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

  buttonOutlineText: {
    color: colors.primary,
  },

  disabledButton: {
    opacity: 0.5,
  },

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

  cameraBtnLight: {
    backgroundColor: "#FFFFFF",
  },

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

  preview: {
    width: "100%",
    height: 300,
    borderRadius: 10,
    backgroundColor: colors.card,
  },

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

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  resultSection: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.primaryBorder,
  },

  resultTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 6,
  },

  helperText: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
    marginVertical: 8,
  },

  ocrInput: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    minHeight: 150,
    padding: 14,
    fontSize: 14,
    lineHeight: 21,
    color: colors.text,
  },

  clipboardRow: {
    flexDirection: "row",
    gap: 10,
  },

  clipboardButton: {
    flex: 1,
  },

  errorBox: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },

  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 19,
  },

  disclaimer: {
    marginTop: 14,
    fontSize: 11,
    lineHeight: 17,
    color: colors.neutralText,
    textAlign: "center",
  },
});

