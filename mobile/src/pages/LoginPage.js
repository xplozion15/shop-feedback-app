import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";

import { AuthScreen } from "../../components/auth/AuthScreen";
import { AuthTextInput } from "../../components/auth/AuthTextInput";
import { useAuth } from "../../context/AuthContext";
import { loginSchema } from "../../lib/validation/auth";

export default function LoginPage() {
  const { signIn } = useAuth();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function updateValue(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }
  function validateField(field) {
    const result = loginSchema.safeParse(values);
    const issue = result.error?.issues.find((item) => item.path[0] === field);
    setErrors((current) => ({ ...current, [field]: issue?.message }));
  }
  async function submit() {
    const result = loginSchema.safeParse(values);
    if (!result.success) {
      const nextErrors = {};
      result.error.issues.forEach((issue) => {
        nextErrors[issue.path[0]] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }
    setSubmitting(true);
    setServerError("");
    try {
      await signIn(result.data);
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <AuthScreen
      title="Welcome!"
      subtitle="Sign in to Shop Feedback App."
      footerLabel="New here?"
      footerAction="Create account"
      onFooterPress={() => router.push("/register")}
    >
      <View className="gap-5">
        <AuthTextInput
          label="Email"
          value={values.email}
          error={errors.email}
          onChangeText={(value) => updateValue("email", value)}
          onBlur={() => validateField("email")}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          placeholder="you@shop.com"
        />
        <AuthTextInput
          label="Password"
          value={values.password}
          error={errors.password}
          onChangeText={(value) => updateValue("password", value)}
          onBlur={() => validateField("password")}
          autoCapitalize="none"
          autoComplete="password"
          secureTextEntry
          placeholder="Enter your password"
        />
        {serverError ? (
          <Text className="text-sm text-red-600">{serverError}</Text>
        ) : null}
        <Pressable
          className="h-12 items-center justify-center rounded-xl bg-sky-600"
          style={submitting ? { opacity: 0.6 } : undefined}
          disabled={submitting}
          onPress={submit}
        >
          <Text className="text-base font-semibold text-white">
            {submitting ? "Signing in…" : "Sign in"}
          </Text>
        </Pressable>
      </View>
    </AuthScreen>
  );
}
