import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import AuthInput from "../components/AuthInput";
import { supabase } from "../lib/supabase";
import { colors } from "../theme";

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

  const isLogin = mode === "login";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          {/* Header & Logo Section */}
          <View style={styles.headerBox}>
            <View style={styles.iconBox}>
              <Ionicons name="water-outline" size={30} color={colors.primary} />
            </View>
            <Text style={styles.title}>
              {isLogin ? "Selamat datang" : "Buat akun"}
            </Text>
            <Text style={styles.subtitle}>
              {isLogin
                ? "Masuk untuk mengecek bahan skincare kamu"
                : "Simpan hasil cek bahan kamu dengan aman"}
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

          {/* Form Inputs */}
          <View style={styles.formSection}>
            <AuthInput
              icon="mail-outline"
              placeholder="nama@email.com"
              value={email}
              onChangeText={handleEmailChange}
              keyboardType="email-address"
              editable={!loading}
              error={errors.email}
            />

            <AuthInput
              icon="lock-closed-outline"
              placeholder="Kata sandi"
              value={password}
              onChangeText={handlePasswordChange}
              isPassword
              visible={showPassword}
              onToggleVisible={() => setShowPassword(!showPassword)}
              editable={!loading}
              error={errors.password}
            />

            {/* Konfirmasi Kata Sandi (khusus Register) */}
            {mode === "register" && (
              <AuthInput
                icon="lock-closed-outline"
                placeholder="Ulangi kata sandi"
                value={confirmPassword}
                onChangeText={handleConfirmPasswordChange}
                isPassword
                visible={showConfirmPassword}
                onToggleVisible={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                editable={!loading}
                error={errors.confirmPassword}
              />
            )}

            {/* Tombol Aksi Submit */}
            <TouchableOpacity
              style={[styles.submitButton, loading && styles.buttonDisabled]}
              onPress={isLogin ? handleLogin : handleRegister}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.submitButtonText}>
                    {isLogin ? "Sedang Masuk..." : "Sedang Mendaftar..."}
                  </Text>
                </View>
              ) : (
                <Text style={styles.submitButtonText}>
                  {isLogin ? "Masuk" : "Daftar"}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Pindah antara Masuk dan Daftar */}
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>
              {isLogin ? "Belum punya akun? " : "Sudah punya akun? "}
            </Text>
            <TouchableOpacity
              onPress={() => switchMode(isLogin ? "register" : "login")}
              disabled={loading}
            >
              <Text style={styles.switchLink}>
                {isLogin ? "Daftar" : "Masuk"}
              </Text>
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
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "100%",
    maxWidth: 440,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 24,
    backgroundColor: colors.card,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  headerBox: {
    alignItems: "center",
    marginBottom: 22,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  formSection: {
    gap: 12,
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
  },
  switchText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  switchLink: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: "700",
  },
  feedbackBox: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  feedbackSuccess: {
    backgroundColor: colors.successBg,
    borderColor: colors.successBorder,
  },
  feedbackError: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
  },
  feedbackInfo: {
    backgroundColor: colors.infoBg,
    borderColor: colors.infoBorder,
  },
  feedbackText: {
    fontSize: 13,
    lineHeight: 18,
  },
  feedbackTextSuccess: {
    color: colors.success,
    fontWeight: "bold",
  },
  feedbackTextError: {
    color: "#C62828",
    fontWeight: "bold",
  },
  feedbackTextInfo: {
    color: colors.info,
    fontWeight: "bold",
  },
  footerInfo: {
    marginTop: 16,
    alignItems: "center",
  },
  footerText: {
    fontSize: 11,
    color: colors.neutralText,
    textAlign: "center",
  },
});