import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { colors } from "../theme";

import type { Ingredient } from "../types/ingredient";

export default function IngredientSearch() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    const loadHistory = async () => {
      const saved = await getSearchHistory();
      setHistory(saved);
    };
    loadHistory();
  }, []);

  const handleSearch = async () => {
    const keyword = search.trim();

    if (!keyword) {
      setError("Masukkan nama ingredient terlebih dahulu.");
      setIngredients([]);
      return;
    }

    setLoading(true);
    setError("");
    setIngredients([]);
    setHasSearched(true);

    try {
      const data = await searchIngredientsWithRetry(keyword);
      setIngredients(data);
      await saveSearchHistory(keyword);
      setHistory(await getSearchHistory());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengambil data dari API.",
      );
    } finally {
      setLoading(false);
    }
  };

  const renderIngredient = ({ item }: { item: Ingredient }) => (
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

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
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

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Niacinamide"
          placeholderTextColor={colors.placeholder}
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
          autoCapitalize="none"
        />

        <TouchableOpacity
          style={[styles.searchButton, loading && styles.disabledButton]}
          onPress={handleSearch}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Cari ingredient</Text>
        </TouchableOpacity>
      </View>

      {history.length > 0 && (
        <View style={styles.historyContainer}>
          <Text style={styles.historyTitle}>Riwayat pencarian:</Text>
          <View style={styles.historyRow}>
            {history.map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.historyChip}
                onPress={() => setSearch(item)}
              >
                <Text style={styles.historyText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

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

      <FlatList
        style={styles.flatList}
        data={ingredients}
        keyExtractor={(item, index) => (item.id ? `${item.id}-${index}` : index.toString())}
        renderItem={renderIngredient}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListFooterComponent={
          <Text style={styles.footer}>
            Informasi ingredient bukan merupakan diagnosis medis atau jaminan
            keamanan penggunaan produk.
          </Text>
        }
      />

      <BottomNav active="search" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  historyContainer: {
    paddingHorizontal: 20,
    paddingBottom: 10,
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
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    padding: 20,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderColor: colors.primaryBorder,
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
  searchContainer: {
    padding: 20,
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
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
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
    paddingHorizontal: 20,
    paddingBottom: 10,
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
  },
});