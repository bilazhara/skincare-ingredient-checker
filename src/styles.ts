import { Platform, StyleSheet } from "react-native";

import { colors } from "./theme";

// Nama key sengaja dibiarkan sama seperti sebelumnya, supaya layar lain
// yang memakai `styles` ini (explore, scan, dll.) otomatis ikut berubah jadi pink.
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  scrollContainer: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 1,
  },

  cardContainer: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 24,
    padding: 20,
    shadowColor: colors.primary,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },

  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
    textAlign: "left",
  },

  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 16,
    textAlign: "left",
  },

  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "ios" ? 10 : 4,
    marginBottom: 16,
    backgroundColor: colors.card,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },

  selectedSection: {
    marginBottom: 16,
    gap: 6,
    padding: 12,
    backgroundColor: colors.primarySoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },

  selectedText: {
    fontSize: 14,
    color: colors.textMuted,
  },

  boldText: {
    fontWeight: "700",
    color: colors.text,
  },

  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },

  tag: {
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
  },

  tagSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  tagText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: "600",
  },

  tagTextSelected: {
    color: "#ffffff",
    fontWeight: "700",
  },

  checkButton: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    marginBottom: 8,
  },

  checkButtonDisabled: {
    backgroundColor: colors.primarySoft,
  },

  checkButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  checkButtonTextDisabled: {
    color: colors.placeholder,
  },

  resultCard: {
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    borderLeftWidth: 8,
    borderRadius: 14,
    padding: 16,
    marginTop: 8,
  },

  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },

  resultIcon: {
    fontSize: 18,
  },

  resultLabel: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.5,
  },

  resultIngredients: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8,
  },

  resultNote: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
  },
});

export default styles;
