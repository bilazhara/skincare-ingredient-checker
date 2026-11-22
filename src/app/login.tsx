import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { supabase } from "../lib/supabase";

type AuthMode = "login" | "register";

interface ValidationErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

interface FeedbackState {
  type: "success" | "error" | "info";
  message: string;
}

export default function LoginScreen() {
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  // Helper validasi input
  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};
    const trimmedEmail = email.trim();

    // 1. Validasi Email
    if (!trimmedEmail) {
      newErrors.email = "Email wajib diisi.";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        newErrors.email = "Format email tidak valid (contoh: user@gmail.com).";
      }
    }

    // 2. Validasi Kata Sandi
    if (!password) {
      newErrors.password = "Kata sandi wajib diisi.";
    } else if (password.length < 6) {
      newErrors.password = "Kata sandi minimal 6 karakter.";
    }

    // 3. Validasi Konfirmasi Kata Sandi (khusus Register)
    if (mode === "register") {
      if (!confirmPassword) {
        newErrors.confirmPassword = "Konfirmasi kata sandi wajib diisi.";
      } else if (password !== confirmPassword) {
        newErrors.confirmPassword = "Konfirmasi kata sandi tidak cocok.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Bersihkan error per field saat pengguna mengetik
  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (errors.password) {
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
  };

  const handleConfirmPasswordChange = (text: string) => {
    setConfirmPassword(text);
    if (errors.confirmPassword) {
      setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
    }
  };

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setErrors({});
    setFeedback(null);
    setPassword("");
    setConfirmPassword("");
  };

  // 1. Aksi Login
  const handleLogin = async () => {
    if (!validateForm()) {
      setFeedback({
        type: "error",
        message: "Silakan perbaiki kesalahan input pada formulir.",
      });
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        let msg = error.message;
        if (msg.includes("Invalid login credentials")) {
          msg = "Email atau kata sandi salah. Silakan periksa kembali.";
        } else if (msg.includes("Email not confirmed")) {
          msg = "Email belum dikonfirmasi. Periksa kotak masuk email Anda.";
        }
        setFeedback({ type: "error", message: `❌ Login gagal: ${msg}` });
        return;
      }

      setFeedback({
        type: "success",
        message: `✅ Berhasil masuk! Mengarahkan ke beranda...`,
      });
      setPassword("");
      setConfirmPassword("");
      // Arahkan ke Beranda
      router.replace("/");
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Terjadi kesalahan tidak terduga.";
      setFeedback({ type: "error", message: `❌ Error: ${errorMsg}` });
    } finally {
      setLoading(false);
    }
  };

  // 2. Aksi Register
  const handleRegister = async () => {
    if (!validateForm()) {
      setFeedback({
        type: "error",
        message: "Silakan perbaiki kesalahan input pada formulir.",
      });
      return;
    }

    setLoading(true);
    setFeedback(null);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        let msg = error.message;
        if (msg.includes("already registered")) {
          msg = "Email ini sudah terdaftar. Silakan login atau gunakan email lain.";
        }
        setFeedback({ type: "error", message: `❌ Registrasi gagal: ${msg}` });
        return;
      }

      if (data.session) {
        setFeedback({
          type: "success",
          message: "✅ Pendaftaran berhasil! Mengarahkan ke beranda...",
        });
        setPassword("");
        setConfirmPassword("");
        // Arahkan ke Beranda
        router.replace("/");
      } else {
        setFeedback({
          type: "info",
          message:
            "✅ Pendaftaran berhasil! Silakan periksa email untuk verifikasi atau silakan masuk.",
        });
        switchMode("login");
      }
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Terjadi kesalahan tidak terduga.";
      setFeedback({ type: "error", message: `❌ Error: ${errorMsg}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          {/* Header & Logo Section */}
          <View style={styles.headerBox}>
            <Text style={styles.logoBadge}>🧴 SKINCARE CHECKER</Text>
            <Text style={styles.title}>
              {mode === "login" ? "Masuk ke Akun Anda" : "Daftar Akun Baru"}
            </Text>
            <Text style={styles.subtitle}>
              Silakan {mode === "login" ? "masuk" : "daftar"} terlebih dahulu sebelum mengakses halaman beranda.
            </Text>
          </View>

          {/* Feedback Message Banner */}
          {feedback && (
            <View
              style={[
                styles.feedbackBox,
                feedback.type === "success" && styles.feedbackSuccess,
                feedback.type === "error" && styles.feedbackError,
                feedback.type === "info" && styles.feedbackInfo,
              ]}
            >
              <Text
                style={[
                  styles.feedbackText,
                  feedback.type === "success" && styles.feedbackTextSuccess,
                  feedback.type === "error" && styles.feedbackTextError,
                  feedback.type === "info" && styles.feedbackTextInfo,
                ]}
              >
                {feedback.message}
              </Text>
            </View>
          )}

          {/* Tab Switcher: Login vs Register */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tabButton,
                mode === "login" && styles.tabButtonActive,
              ]}
              onPress={() => switchMode("login")}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabText,
                  mode === "login" && styles.tabTextActive,
                ]}
              >
                MASUK (LOGIN)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabButton,
                mode === "register" && styles.tabButtonActive,
              ]}
              onPress={() => switchMode("register")}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.tabText,
                  mode === "register" && styles.tabTextActive,
                ]}
              >
                DAFTAR (REGISTER)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form Inputs */}
          <View style={styles.formSection}>
            {/* Field Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Alamat Email <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  errors.email ? styles.inputError : null,
                ]}
                placeholder="contoh: pengguna@gmail.com"
                placeholderTextColor="#888"
                value={email}
                onChangeText={handleEmailChange}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
              {errors.email ? (
                <Text style={styles.errorText}>⚠️ {errors.email}</Text>
              ) : null}
            </View>

            {/* Field Kata Sandi */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>
                  Kata Sandi <Text style={styles.required}>*</Text>
                </Text>
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  <Text style={styles.toggleText}>
                    {showPassword ? "Sembunyikan" : "Tampilkan"}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[
                  styles.input,
                  errors.password ? styles.inputError : null,
                ]}
                placeholder="Minimal 6 karakter"
                placeholderTextColor="#888"
                value={password}
                onChangeText={handlePasswordChange}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
              {errors.password ? (
                <Text style={styles.errorText}>⚠️ {errors.password}</Text>
              ) : null}
            </View>

            {/* Field Konfirmasi Kata Sandi (khusus Register) */}
            {mode === "register" && (
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.inputLabel}>
                    Konfirmasi Kata Sandi <Text style={styles.required}>*</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={loading}
                  >
                    <Text style={styles.toggleText}>
                      {showConfirmPassword ? "Sembunyikan" : "Tampilkan"}
                    </Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={[
                    styles.input,
                    errors.confirmPassword ? styles.inputError : null,
                  ]}
                  placeholder="Ulangi kata sandi Anda"
                  placeholderTextColor="#888"
                  value={confirmPassword}
                  onChangeText={handleConfirmPasswordChange}
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
                {errors.confirmPassword ? (
                  <Text style={styles.errorText}>
                    ⚠️ {errors.confirmPassword}
                  </Text>
                ) : null}
              </View>
            )}

            {/* Tombol Aksi Submit */}
            <TouchableOpacity
              style={[
                styles.button,
                styles.submitButton,
                loading && styles.buttonDisabled,
              ]}
              onPress={mode === "login" ? handleLogin : handleRegister}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.submitButtonText}>
                    {mode === "login"
                      ? "Sedang Masuk..."
                      : "Sedang Mendaftar..."}
                  </Text>
                </View>
              ) : (
                <Text style={styles.submitButtonText}>
                  {mode === "login" ? "[ MASUK ]" : "[ DAFTAR AKUN BARU ]"}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Footer Info */}
          <View style={styles.footerInfo}>
            <Text style={styles.footerText}>
              🔒 Keamanan didukung oleh Supabase Auth & SecureStore
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: "#F4F8F4",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "100%",
    maxWidth: 440,
    padding: 24,
    borderWidth: 2,
    borderColor: "#2E7D32",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    shadowColor: "#2E7D32",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  headerBox: {
    alignItems: "center",
    marginBottom: 20,
  },
  logoBadge: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 12,
    fontWeight: "bold",
    color: "#2E7D32",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#C8E6C9",
  },
  title: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 20,
    fontWeight: "bold",
    color: "#1B5E20",
    textAlign: "center",
  },
  subtitle: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 13,
    color: "#4A7C59",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  tabContainer: {
    flexDirection: "row",
    borderWidth: 1.5,
    borderColor: "#2E7D32",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#F4F8F4",
  },
  tabButtonActive: {
    backgroundColor: "#2E7D32",
  },
  tabText: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 12,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  formSection: {
    gap: 14,
  },
  inputGroup: {
    gap: 4,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  inputLabel: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 13,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  required: {
    color: "#D32F2F",
  },
  toggleText: {
    fontSize: 12,
    color: "#2E7D32",
    fontWeight: "600",
  },
  input: {
    borderWidth: 1.5,
    borderColor: "#2E7D32",
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "ios" ? 10 : 8,
    fontSize: 14,
    color: "#333333",
    backgroundColor: "#FAFAFA",
  },
  inputError: {
    borderColor: "#D32F2F",
    backgroundColor: "#FFF8F8",
  },
  errorText: {
    fontSize: 12,
    color: "#D32F2F",
    marginTop: 2,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButton: {
    backgroundColor: "#2E7D32",
    marginTop: 6,
  },
  submitButtonText: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  feedbackBox: {
    padding: 12,
    borderRadius: 6,
    marginBottom: 16,
    borderWidth: 1,
  },
  feedbackSuccess: {
    backgroundColor: "#E8F5E9",
    borderColor: "#81C784",
  },
  feedbackError: {
    backgroundColor: "#FFEBEE",
    borderColor: "#E57373",
  },
  feedbackInfo: {
    backgroundColor: "#FFF8E1",
    borderColor: "#FFE082",
  },
  feedbackText: {
    fontSize: 13,
    lineHeight: 18,
  },
  feedbackTextSuccess: {
    color: "#2E7D32",
    fontWeight: "bold",
  },
  feedbackTextError: {
    color: "#C62828",
    fontWeight: "bold",
  },
  feedbackTextInfo: {
    color: "#F57F17",
    fontWeight: "bold",
  },
  footerInfo: {
    marginTop: 20,
    alignItems: "center",
  },
  footerText: {
    fontSize: 11,
    color: "#777777",
    textAlign: "center",
  },
});
