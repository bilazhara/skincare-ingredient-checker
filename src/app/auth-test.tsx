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
import { useAuth } from "../context/AuthContext";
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

export default function AuthTest() {
  const router = useRouter();
  const { user, session, isLoading: isAuthLoading } = useAuth();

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
        newErrors.email = "Format email tidak valid (contoh: nama@domain.com).";
      }
    }

    // 2. Validasi Password
    if (!password) {
      newErrors.password = "Kata sandi wajib diisi.";
    } else if (password.length < 6) {
      newErrors.password = "Kata sandi minimal 6 karakter.";
    }

    // 3. Validasi Konfirmasi Password (hanya saat Register)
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

  // Bersihkan error per field saat user mengetik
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

  // 1. Fitur Register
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
          message: "✅ Pendaftaran berhasil! Akun langsung aktif dan berhasil login.",
        });
        setPassword("");
        setConfirmPassword("");
        router.replace("/");
      } else {
        setFeedback({
          type: "info",
          message:
            "✅ Pendaftaran berhasil! Silakan periksa email Anda untuk verifikasi atau coba login.",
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

  // 2. Fitur Login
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
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        let msg = error.message;
        if (msg.includes("Invalid login credentials")) {
          msg = "Email atau kata sandi salah. Silakan periksa kembali data Anda.";
        } else if (msg.includes("Email not confirmed")) {
          msg = "Email belum dikonfirmasi. Periksa kotak masuk email Anda.";
        }
        setFeedback({ type: "error", message: `❌ Login gagal: ${msg}` });
        return;
      }

      setFeedback({
        type: "success",
        message: `✅ Login berhasil! Selamat datang, ${data.user.email ?? "Pengguna"}.`,
      });
      setPassword("");
      setConfirmPassword("");
      router.replace("/");
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Terjadi kesalahan tidak terduga.";
      setFeedback({ type: "error", message: `❌ Error: ${errorMsg}` });
    } finally {
      setLoading(false);
    }
  };

  // 3. Fitur Logout
  const handleLogout = async () => {
    setLoading(true);
    setFeedback(null);

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setFeedback({ type: "error", message: `❌ Logout gagal: ${error.message}` });
        return;
      }
      setFeedback({
        type: "success",
        message: "✅ Anda telah berhasil logout dari aplikasi.",
      });
      setEmail("");
      setPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "Terjadi kesalahan tidak terduga.";
      setFeedback({ type: "error", message: `❌ Error: ${errorMsg}` });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {user && (
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Text style={styles.backButtonText}>← Kembali ke beranda</Text>
          </TouchableOpacity>
        )}

        <View style={styles.card}>
          <Text style={styles.title}>Modul 4: Fitur Authentication</Text>
          <Text style={styles.subtitle}>
            Register, Login, Logout, Validasi Input, dan Loading State dengan Supabase
          </Text>

          {/* Status Session & AuthContext */}
          <View style={styles.statusBox}>
            <View style={styles.statusHeader}>
              <Text style={styles.statusTitle}>STATUS AUTENTIKASI</Text>
              <View
                style={[
                  styles.badge,
                  user ? styles.badgeActive : styles.badgeInactive,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    user ? styles.badgeTextActive : styles.badgeTextInactive,
                  ]}
                >
                  {isAuthLoading
                    ? "MEMERIKSA..."
                    : user
                    ? "AKTIF (LOGGED IN)"
                    : "BELUM MASUK"}
                </Text>
              </View>
            </View>

            <Text style={styles.statusText}>
              <Text style={styles.bold}>User: </Text>
              {user?.email ?? "(belum ada sesi aktif)"}
            </Text>
            {user?.id ? (
              <Text style={styles.statusSubText}>
                <Text style={styles.bold}>UID: </Text>
                {user.id}
              </Text>
            ) : null}
            <Text style={styles.statusSubText}>
              <Text style={styles.bold}>Penyimpanan Token: </Text>
              {session ? "SecureStore (Tersimpan)" : "Kosong"}
            </Text>
          </View>

          {/* Feedback Message */}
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

          {/* Jika User Sudah Login */}
          {user ? (
            <View style={styles.loggedInSection}>
              <View style={styles.userInfoCard}>
                <Text style={styles.welcomeText}>
                  Selamat datang, <Text style={styles.bold}>{user.email}</Text>!
                </Text>
                <Text style={styles.userInfoDetail}>
                  Sesi login Anda tersimpan secara aman di perangkat via SecureStore.
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.button, styles.logoutButton]}
                onPress={handleLogout}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={colors.primaryDark} />
                    <Text style={styles.logoutButtonText}>Sedang Keluar...</Text>
                  </View>
                ) : (
                  <Text style={styles.logoutButtonText}>Logout / Keluar</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            /* Jika User Belum Login -> Formulir Auth */
            <View style={styles.formSection}>
              {/* Tab Switcher: Login vs Register */}
              <View style={styles.tabContainer}>
                <TouchableOpacity
                  style={[
                    styles.tabButton,
                    mode === "login" && styles.tabButtonActive,
                  ]}
                  onPress={() => switchMode("login")}
                  disabled={loading}
                >
                  <Text
                    style={[
                      styles.tabText,
                      mode === "login" && styles.tabTextActive,
                    ]}
                  >
                    Masuk (Login)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.tabButton,
                    mode === "register" && styles.tabButtonActive,
                  ]}
                  onPress={() => switchMode("register")}
                  disabled={loading}
                >
                  <Text
                    style={[
                      styles.tabText,
                      mode === "register" && styles.tabTextActive,
                    ]}
                  >
                    Daftar (Register)
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Field Email */}
              <AuthInput
                icon="mail-outline"
                placeholder="contoh: user@gmail.com"
                value={email}
                onChangeText={handleEmailChange}
                keyboardType="email-address"
                editable={!loading}
                error={errors.email}
              />

              {/* Field Password */}
              <AuthInput
                icon="lock-closed-outline"
                placeholder="Kata sandi (minimal 6 karakter)"
                value={password}
                onChangeText={handlePasswordChange}
                isPassword
                visible={showPassword}
                onToggleVisible={() => setShowPassword(!showPassword)}
                editable={!loading}
                error={errors.password}
              />

              {/* Field Confirm Password (Hanya saat Register) */}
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

              {/* Submit Button dengan Loading Indicator */}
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
                    {mode === "login" ? "Masuk" : "Daftar akun baru"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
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
  },
  backButton: {
    alignSelf: "flex-start",
    marginBottom: 12,
  },
  backButtonText: {
    color: colors.primary,
    fontWeight: "bold",
    fontSize: 14,
  },
  card: {
    width: "100%",
    maxWidth: 460,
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
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 18,
  },
  statusBox: {
    padding: 14,
    backgroundColor: colors.primarySoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    marginBottom: 16,
  },
  statusHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  statusTitle: {
    fontWeight: "bold",
    fontSize: 13,
    color: colors.primary,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeActive: {
    backgroundColor: colors.successBg,
  },
  badgeInactive: {
    backgroundColor: "#EEEEEE",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  badgeTextActive: {
    color: colors.success,
  },
  badgeTextInactive: {
    color: "#757575",
  },
  statusText: {
    fontSize: 13,
    color: colors.text,
    marginTop: 4,
  },
  statusSubText: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  bold: {
    fontWeight: "bold",
    color: colors.primaryDark,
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
  loggedInSection: {
    marginTop: 10,
    gap: 16,
  },
  userInfoCard: {
    backgroundColor: "#FFFAFB",
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    padding: 16,
  },
  welcomeText: {
    fontSize: 15,
    color: colors.text,
    marginBottom: 6,
  },
  userInfoDetail: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
  },
  formSection: {
    gap: 12,
  },
  tabContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: colors.bg,
  },
  tabButtonActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: "bold",
    color: colors.primary,
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButton: {
    backgroundColor: colors.primary,
    marginTop: 4,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  logoutButton: {
    backgroundColor: "#FFE4EA",
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  logoutButtonText: {
    color: colors.primaryDark,
    fontWeight: "bold",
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
});