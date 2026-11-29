import { Ionicons } from "@expo/vector-icons";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";

import { colors } from "../theme";

interface AuthInputProps extends TextInputProps {
  icon: keyof typeof Ionicons.glyphMap;
  error?: string;
  isPassword?: boolean;
  visible?: boolean;
  onToggleVisible?: () => void;
}

export default function AuthInput({
  icon,
  error,
  isPassword,
  visible,
  onToggleVisible,
  ...rest
}: AuthInputProps) {
  return (
    <View>
      <View style={[styles.wrap, error ? styles.wrapError : null]}>
        <Ionicons
          name={icon}
          size={18}
          color={error ? colors.danger : colors.placeholder}
        />
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={isPassword && !visible}
          {...rest}
        />
        {isPassword && (
          <TouchableOpacity
            onPress={onToggleVisible}
            disabled={rest.editable === false}
            hitSlop={8}
          >
            <Ionicons
              name={visible ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={colors.placeholder}
            />
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={styles.errorText}>⚠️ {error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: 14,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 13 : 4,
  },
  wrapError: {
    borderColor: colors.danger,
    backgroundColor: "#FFF8F8",
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: Platform.OS === "ios" ? 0 : 8,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 4,
    marginLeft: 4,
  },
});