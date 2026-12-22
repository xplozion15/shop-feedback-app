import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { AuthScreen } from "../../components/auth/AuthScreen";
import { AuthTextInput } from "../../components/auth/AuthTextInput";
import { useAuth } from "../../context/AuthContext";
import { registrationSchema } from "../../lib/validation/auth";

export default function RegisterPage() {
  const { signUp } = useAuth();
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  function updateValue(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }
  function validateField(field) {
    const result = registrationSchema.safeParse(values);
    const issue = result.error?.issues.find((item) => item.path[0] === field);
    setErrors((current) => ({ ...current, [field]: issue?.message }));
  }
  async function submit() {
    const result = registrationSchema.safeParse(values);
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
      await signUp(result.data);
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <AuthScreen
      title="Create account"
      subtitle="Create your Shop Feedback App staff account."
      footerLabel="Already have an account?"
      footerAction="Sign in"
      onFooterPress={() => router.replace("/login")}
    >
      <View className="gap-5">
        <AuthTextInput
          label="Name"
          value={values.name}
          error={errors.name}
          onChangeText={(value) => updateValue("name", value)}
          onBlur={() => validateField("name")}
          autoComplete="name"
          placeholder="Your name"
        />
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
          autoComplete="new-password"
          secureTextEntry
          placeholder="At least 8 characters"
        />
        <AuthTextInput
          label="Confirm password"
          value={values.confirmPassword}
          error={errors.confirmPassword}
          onChangeText={(value) => updateValue("confirmPassword", value)}
          onBlur={() => validateField("confirmPassword")}
          autoCapitalize="none"
          autoComplete="new-password"
          secureTextEntry
          placeholder="Re-enter your password"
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
            {submitting ? "Creating account…" : "Create account"}
          </Text>
        </Pressable>
      </View>
    </AuthScreen>
  );
}
