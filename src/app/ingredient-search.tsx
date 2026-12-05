import * as Clipboard from "expo-clipboard";

import { useLocalSearchParams, useRouter } from "expo-router";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import BottomNav from "../components/BottomNav";

import {
  getSearchHistory,
  saveSearchHistory,
  searchIngredientsWithRetry,
} from "../services/ingredientAsync";

import { extractIngredients } from "../services/ingredientExtractor";

import { colors } from "../theme";

import type { Ingredient } from "../types/ingredient";

type ValidationStatus = "unchecked" | "found" | "review" | "error";

interface ValidationResult {
  status: ValidationStatus;
  matches: Ingredient[];
}

export default function IngredientSearch() {
  const router = useRouter();

  const { scannedText } = useLocalSearchParams<{
    scannedText?: string;
  }>();

  // SEARCH STATE
  const [search, setSearch] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  // OCR STATE
  const [rawText, setRawText] = useState("");
  const [showRawText, setShowRawText] = useState(false);
  const [showAll, setShowAll] = useState(false);

  // VALIDATION STATE
  const [validating, setValidating] = useState(false);
  const [progress, setProgress] = useState(0);

  const [validationResults, setValidationResults] = useState<
    Record<string, ValidationResult>
  >({});

  const operationRef = useRef(0);

  const busy = loading || validating;

  // EXTRACT INGREDIENTS
  const detectedIngredients = useMemo(
    () => extractIngredients(rawText),
    [rawText],
  );

  const visibleIngredients = showAll
    ? detectedIngredients
    : detectedIngredients.slice(0, 6);

  const foundCount = detectedIngredients.filter(
    (item) => validationResults[item]?.status === "found",
  ).length;

  const reviewCount = detectedIngredients.filter(
    (item) => validationResults[item]?.status === "review",
  ).length;

  const errorCount = detectedIngredients.filter(
    (item) => validationResults[item]?.status === "error",
  ).length;

  // LOAD SEARCH HISTORY
  useEffect(() => {
    async function loadHistory() {
      setHistory(await getSearchHistory());
    }

    loadHistory();

    return () => {
      operationRef.current++;
    };
  }, []);

  // RESET VALIDATION
  function resetValidation() {
    setValidationResults({});
    setProgress(0);
    setShowAll(false);
  }

  function updateRawText(text: string) {
    setRawText(text);
    resetValidation();
  }

  // RECEIVE OCR DATA
  useEffect(() => {
    if (typeof scannedText === "string") {
      operationRef.current++;

      setRawText(scannedText);
      setShowRawText(false);
      setShowAll(false);
      setSearch("");
      setIngredients([]);
      setHasSearched(false);
      setError("");
      setValidationResults({});
      setProgress(0);
      setLoading(false);
      setValidating(false);
    }
  }, [scannedText]);

  // MANUAL SEARCH
  async function handleSearch(value?: string) {
    if (busy) return;

    const keyword = (value ?? search).trim();

    if (!keyword) {
      setError("Masukkan nama ingredient terlebih dahulu.");
      setIngredients([]);
      setHasSearched(false);
      return;
    }

    const operation = ++operationRef.current;

    setSearch(keyword);
    setLoading(true);
    setError("");
    setIngredients([]);
    setHasSearched(true);

    try {
      const cached = validationResults[keyword];

      const data =
        cached?.status === "found"
          ? cached.matches
          : await searchIngredientsWithRetry(keyword);

      if (operation !== operationRef.current) {
        return;
      }

      const exactMatches = data.filter(
        (item) => item.inci_name.trim().toLowerCase() === keyword.toLowerCase(),
      );

      setIngredients(exactMatches.length > 0 ? exactMatches : data);

      await saveSearchHistory(keyword);

      const savedHistory = await getSearchHistory();

      if (operation === operationRef.current) {
        setHistory(savedHistory);
      }
    } catch (err) {
      if (operation === operationRef.current) {
        setError(
          err instanceof Error ? err.message : "Gagal mengambil data dari API.",
        );
      }
    } finally {
      if (operation === operationRef.current) {
        setLoading(false);
      }
    }
  }

  // VALIDATE INGREDIENTS THROUGH API
  async function validateIngredients() {
    if (detectedIngredients.length === 0 || busy) {
      return;
    }

    const operation = ++operationRef.current;

    setValidating(true);
    setProgress(0);
    setValidationResults({});

    try {
      for (let index = 0; index < detectedIngredients.length; index++) {
        if (operation !== operationRef.current) {
          return;
        }

        const candidate = detectedIngredients[index];

        let result: ValidationResult;

        try {
          const data = await searchIngredientsWithRetry(candidate, 1);

          const exactMatches = data.filter(
            (item) =>
              item.inci_name.trim().toLowerCase() ===
              candidate.trim().toLowerCase(),
          );

          result = {
            status: exactMatches.length > 0 ? "found" : "review",
            matches: exactMatches,
          };
        } catch {
          result = {
            status: "error",
            matches: [],
          };
        }

        if (operation !== operationRef.current) {
          return;
        }

        setValidationResults((previous) => ({
          ...previous,
          [candidate]: result,
        }));

        setProgress(index + 1);

        // Jeda antarrequest agar tidak dikirim
        // secara bersamaan dalam jumlah besar.
        if (index < detectedIngredients.length - 1) {
          await new Promise<void>((resolve) => {
            setTimeout(resolve, 500);
          });
        }
      }
    } finally {
      if (operation === operationRef.current) {
        setValidating(false);
      }
    }
  }

  // GET VALIDATION STATUS
  function getStatus(name: string) {
    const status = validationResults[name]?.status ?? "unchecked";

    switch (status) {
      case "found":
        return {
          label: "Ditemukan",
          color: colors.success,
          bg: colors.successBg,
        };

      case "review":
        return {
          label: "Perlu diperiksa",
          color: colors.warning,
          bg: colors.warningBg,
        };

      case "error":
        return {
          label: "API gagal",
          color: colors.danger,
          bg: colors.dangerBg,
        };

      default:
        return {
          label: "Belum divalidasi",
          color: colors.textMuted,
          bg: colors.neutralBg,
        };
    }
  }

  // CLIPBOARD: PASTE KEYWORD
  async function pasteSearch() {
    try {
      const text = await Clipboard.getStringAsync();

      if (!text.trim()) {
        Alert.alert("Informasi", "Clipboard masih kosong.");
        return;
      }

      setSearch(text.trim());
      setError("");
    } catch {
      Alert.alert("Error", "Gagal membaca clipboard.");
    }
  }

  // CLIPBOARD: PASTE INGREDIENT LIST
  async function pasteIngredients() {
    try {
      const text = await Clipboard.getStringAsync();

      if (!text.trim()) {
        Alert.alert("Informasi", "Clipboard masih kosong.");
        return;
      }

      updateRawText(text);
      setShowRawText(true);
      setError("");
    } catch {
      Alert.alert("Error", "Gagal membaca clipboard.");
    }
  }

  // CLIPBOARD: COPY INGREDIENT LIST
  async function copyDetectedIngredients() {
    if (detectedIngredients.length === 0) {
      return;
    }

    try {
      await Clipboard.setStringAsync(detectedIngredients.join(", "));

      Alert.alert("Berhasil", "Daftar ingredients berhasil disalin.");
    } catch {
      Alert.alert("Error", "Gagal menyalin ingredients.");
    }
  }

  // CLEAR SCAN
  function clearDetectedIngredients() {
    setRawText("");
    setShowRawText(false);
    resetValidation();
  }

  // RENDER API RESULT
  function renderIngredient({ item }: { item: Ingredient }) {
    return (
      <View style={styles.card}>
        <Text style={styles.ingredientName}>{item.inci_name}</Text>

        <Text style={styles.label}>Function:</Text>

        <Text style={styles.value}>
          {Array.isArray(item.functions) && item.functions.length > 0
            ? item.functions.join(", ")
            : (item.function ?? "Tidak tersedia")}
        </Text>

        <Text style={styles.label}>CAS Number:</Text>

        <Text style={styles.value}>{item.cas_number ?? "Tidak tersedia"}</Text>

        <Text style={styles.label}>Description:</Text>

        <Text style={styles.value}>{item.description ?? "Tidak tersedia"}</Text>

        <Text style={styles.label}>Restriction:</Text>

        <Text style={styles.value}>
          {item.restriction ?? "Tidak ada informasi pembatasan"}
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        style={styles.flatList}
        data={ingredients}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderIngredient}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <>
            {/* HEADER */}
            <View style={styles.header}>
              <TouchableOpacity
                onPress={() => router.replace("/")}
                style={styles.backButton}
              >
                <Text style={styles.backText}>← Kembali</Text>
              </TouchableOpacity>

              <Text style={styles.title}>Ingredient Information</Text>

              <Text style={styles.subtitle}>
                Cari informasi bahan skincare dari External API.
              </Text>

              <Text style={styles.source}>Data Source: CosIng Checker API</Text>
            </View>

            {/* SCAN RESULT */}
            {!!rawText && (
              <View style={styles.detectedCard}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.detectedTitle}>
                    Hasil scan ingredients
                  </Text>

                  <TouchableOpacity
                    disabled={busy}
                    onPress={clearDetectedIngredients}
                  >
                    <Text style={styles.clearText}>Hapus</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.detectedSubtitle}>
                  Pilih bahan untuk melihat informasi atau validasi seluruh
                  kandidat melalui API.
                </Text>

                <Text style={styles.detectedCount}>
                  {detectedIngredients.length} kandidat ingredients
                </Text>

                {/* VALIDATION SUMMARY */}
                {progress > 0 && (
                  <View style={styles.summaryRow}>
                    <View
                      style={[
                        styles.summaryBox,
                        {
                          backgroundColor: colors.successBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.summaryNumber,
                          { color: colors.success },
                        ]}
                      >
                        {foundCount}
                      </Text>

                      <Text style={styles.summaryLabel}>Ditemukan</Text>
                    </View>

                    <View
                      style={[
                        styles.summaryBox,
                        {
                          backgroundColor: colors.warningBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.summaryNumber,
                          { color: colors.warning },
                        ]}
                      >
                        {reviewCount}
                      </Text>

                      <Text style={styles.summaryLabel}>Review</Text>
                    </View>

                    <View
                      style={[
                        styles.summaryBox,
                        {
                          backgroundColor: colors.dangerBg,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.summaryNumber, { color: colors.danger }]}
                      >
                        {errorCount}
                      </Text>

                      <Text style={styles.summaryLabel}>API gagal</Text>
                    </View>
                  </View>
                )}

                {/* INGREDIENT LIST */}
                {visibleIngredients.map((item, index) => {
                  const status = getStatus(item);

                  return (
                    <TouchableOpacity
                      key={`${item}-${index}`}
                      disabled={busy}
                      style={[
                        styles.ingredientRow,
                        search === item && styles.ingredientRowActive,
                      ]}
                      onPress={() => handleSearch(item)}
                    >
                      <View style={styles.rowContent}>
                        <Text style={styles.rowName}>{item}</Text>

                        <View
                          style={[
                            styles.statusBadge,
                            {
                              backgroundColor: status.bg,
                            },
                          ]}
                        >
                          <Text
                            style={[styles.statusText, { color: status.color }]}
                          >
                            {status.label}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.arrow}>›</Text>
                    </TouchableOpacity>
                  );
                })}

                {/* EMPTY RESULT */}
                {detectedIngredients.length === 0 && (
                  <Text style={styles.warningText}>
                    Belum ditemukan daftar bahan. Periksa atau edit hasil OCR.
                  </Text>
                )}

                {/* SHOW ALL */}
                {detectedIngredients.length > 6 && (
                  <TouchableOpacity
                    style={styles.outlineButton}
                    onPress={() => setShowAll((prev) => !prev)}
                  >
                    <Text style={styles.outlineButtonText}>
                      {showAll
                        ? "Sembunyikan daftar"
                        : `Lihat semua (${detectedIngredients.length})`}
                    </Text>
                  </TouchableOpacity>
                )}

                {/* VALIDATION PROGRESS */}
                {validating && (
                  <View style={styles.progressSection}>
                    <Text style={styles.progressText}>
                      Memvalidasi {progress} dari {detectedIngredients.length}{" "}
                      bahan
                    </Text>

                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${
                              (progress / detectedIngredients.length) * 100
                            }%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                )}

                {/* VALIDATE BUTTON */}
                {detectedIngredients.length > 0 && (
                  <TouchableOpacity
                    disabled={busy}
                    style={[
                      styles.searchButton,
                      styles.topSpacing,
                      busy && styles.disabledButton,
                    ]}
                    onPress={validateIngredients}
                  >
                    {validating ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.buttonText}>
                        {progress > 0
                          ? "Validasi ulang"
                          : "Validasi ingredients"}
                      </Text>
                    )}
                  </TouchableOpacity>
                )}

                {/* EDIT OCR */}
                <TouchableOpacity
                  disabled={busy}
                  style={styles.outlineButton}
                  onPress={() => setShowRawText((prev) => !prev)}
                >
                  <Text style={styles.outlineButtonText}>
                    {showRawText ? "Tutup hasil OCR" : "Lihat / edit hasil OCR"}
                  </Text>
                </TouchableOpacity>

                {showRawText && (
                  <TextInput
                    style={styles.rawTextInput}
                    multiline
                    value={rawText}
                    editable={!busy}
                    onChangeText={updateRawText}
                    textAlignVertical="top"
                    placeholder="Daftar ingredients..."
                    placeholderTextColor={colors.placeholder}
                  />
                )}

                {/* COPY */}
                {detectedIngredients.length > 0 && (
                  <TouchableOpacity
                    style={styles.outlineButton}
                    onPress={copyDetectedIngredients}
                  >
                    <Text style={styles.outlineButtonText}>
                      Salin daftar ingredients
                    </Text>
                  </TouchableOpacity>
                )}

                <Text style={styles.validationNote}>
                  Status ditemukan berarti nama bahan cocok dengan data API,
                  bukan jaminan keamanan produk.
                </Text>
              </View>
            )}

            {/* MANUAL SEARCH */}
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Niacinamide"
                placeholderTextColor={colors.placeholder}
                value={search}
                editable={!busy}
                onChangeText={setSearch}
                onSubmitEditing={() => handleSearch()}
                returnKeyType="search"
                autoCapitalize="none"
              />

              <View style={styles.clipboardRow}>
                <TouchableOpacity
                  disabled={busy}
                  style={[styles.outlineButton, styles.flexButton]}
                  onPress={pasteSearch}
                >
                  <Text style={styles.outlineButtonText}>Tempel keyword</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={busy}
                  style={[styles.outlineButton, styles.flexButton]}
                  onPress={pasteIngredients}
                >
                  <Text style={styles.outlineButtonText}>Tempel daftar</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                disabled={busy}
                style={[styles.searchButton, busy && styles.disabledButton]}
                onPress={() => handleSearch()}
              >
                <Text style={styles.buttonText}>Cari ingredient</Text>
              </TouchableOpacity>
            </View>

            {/* SEARCH HISTORY */}
            {history.length > 0 && (
              <View style={styles.historyContainer}>
                <Text style={styles.historyTitle}>Riwayat pencarian:</Text>

                <View style={styles.historyRow}>
                  {history.map((item) => (
                    <TouchableOpacity
                      key={item}
                      disabled={busy}
                      style={styles.historyChip}
                      onPress={() => setSearch(item)}
                    >
                      <Text style={styles.historyText}>{item}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* LOADING */}
            {loading && (
              <View style={styles.messageContainer}>
                <ActivityIndicator size="large" color={colors.primary} />

                <Text style={styles.infoText}>Mengambil data dari API...</Text>
              </View>
            )}

            {!!error && <Text style={styles.errorText}>{error}</Text>}

            {!loading && !error && hasSearched && (
              <Text style={styles.resultCount}>
                Ditemukan {ingredients.length} ingredient
                {ingredients.length !== 1 ? "s" : ""}.
              </Text>
            )}

            {!loading && !error && hasSearched && ingredients.length === 0 && (
              <Text style={styles.infoText}>
                Tidak ada bahan yang cocok dengan pencarian.
              </Text>
            )}
          </>
        }
        ListFooterComponent={
          <Text style={styles.footer}>
            Informasi ingredient bukan merupakan diagnosis medis atau jaminan
            keamanan penggunaan produk. Periksa kembali hasil OCR dengan label
            asli.
          </Text>
        }
      />

      <BottomNav active="search" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  flatList: {
    flex: 1,
  },

  list: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    gap: 12,
    flexGrow: 1,
  },

  header: {
    padding: 20,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderColor: colors.primaryBorder,
    marginHorizontal: -20,
  },

  backButton: {
    marginBottom: 18,
    alignSelf: "flex-start",
  },

  backText: {
    color: colors.primary,
    fontWeight: "bold",
    fontSize: 13,
  },

  title: {
    fontSize: 23,
    fontWeight: "bold",
    color: colors.text,
  },

  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 8,
  },

  source: {
    fontSize: 12,
    color: colors.primary,
    marginTop: 8,
  },

  detectedCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 18,
    padding: 16,
    marginTop: 20,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  detectedTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: colors.text,
    flex: 1,
  },

  detectedSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 8,
    lineHeight: 19,
  },

  detectedCount: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "bold",
    marginVertical: 12,
  },

  clearText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: "bold",
  },

  ingredientRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },

  ingredientRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },

  rowContent: {
    flex: 1,
    gap: 6,
  },

  rowName: {
    fontSize: 13,
    color: colors.text,
    fontWeight: "600",
  },

  statusBadge: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },

  statusText: {
    fontSize: 10,
    fontWeight: "600",
  },

  arrow: {
    fontSize: 24,
    color: colors.primary,
    marginLeft: 10,
  },

  summaryRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },

  summaryBox: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
    gap: 4,
  },

  summaryNumber: {
    fontSize: 22,
    fontWeight: "bold",
  },

  summaryLabel: {
    color: colors.textMuted,
    fontSize: 10,
    textAlign: "center",
  },

  warningText: {
    backgroundColor: colors.warningBg,
    color: colors.textMuted,
    padding: 12,
    borderRadius: 10,
    fontSize: 13,
    lineHeight: 19,
  },

  outlineButton: {
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    alignItems: "center",
  },

  outlineButtonText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },

  rawTextInput: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 12,
    minHeight: 140,
    padding: 12,
    marginTop: 12,
    color: colors.text,
    fontSize: 13,
    lineHeight: 20,
  },

  searchContainer: {
    paddingVertical: 20,
    gap: 12,
  },

  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    padding: 12,
    color: colors.text,
    fontSize: 15,
  },

  searchButton: {
    padding: 14,
    backgroundColor: colors.primary,
    borderRadius: 14,
    alignItems: "center",
  },

  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },

  disabledButton: {
    opacity: 0.6,
  },

  topSpacing: {
    marginTop: 12,
  },

  clipboardRow: {
    flexDirection: "row",
    gap: 10,
  },

  flexButton: {
    flex: 1,
    marginTop: 0,
  },

  progressSection: {
    marginTop: 16,
    gap: 8,
  },

  progressText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: "600",
  },

  progressTrack: {
    height: 8,
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 8,
  },

  validationNote: {
    marginTop: 12,
    color: colors.neutralText,
    fontSize: 11,
    lineHeight: 17,
  },

  historyContainer: {
    paddingBottom: 16,
  },

  historyTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: colors.primary,
    marginBottom: 6,
  },

  historyRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  historyChip: {
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  historyText: {
    fontSize: 12,
    color: colors.primaryDark,
  },

  messageContainer: {
    padding: 20,
    alignItems: "center",
    gap: 10,
  },

  infoText: {
    color: colors.textMuted,
    textAlign: "center",
    padding: 12,
  },

  errorText: {
    color: colors.danger,
    textAlign: "center",
    padding: 14,
  },

  resultCount: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "bold",
    paddingBottom: 10,
  },

  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 16,
    padding: 16,
    gap: 5,
  },

  ingredientName: {
    fontWeight: "bold",
    fontSize: 16,
    color: colors.text,
    marginBottom: 10,
  },

  label: {
    fontSize: 13,
    fontWeight: "bold",
    color: colors.primary,
    marginTop: 6,
  },

  value: {
    fontSize: 13,
    color: "#5A4650",
    lineHeight: 20,
  },

  footer: {
    fontSize: 11,
    color: colors.neutralText,
    textAlign: "center",
    marginTop: 15,
    lineHeight: 17,
  },
});
