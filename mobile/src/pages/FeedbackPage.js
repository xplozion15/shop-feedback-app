import { useCallback, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Star } from "lucide-react-native";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import {
  customerDetailsSchema,
  feedbackTextSchema,
  phoneSchema,
} from "../../lib/validation/feedback";

const Button = ({ label, onPress, disabled }) => (
  <Pressable
    disabled={disabled}
    onPress={onPress}
    className={`h-12 items-center justify-center rounded-xl ${disabled ? "bg-neutral-400" : "bg-sky-600"}`}
  >
    <Text className="font-semibold text-white">{label}</Text>
  </Pressable>
);

export default function FeedbackPage() {
  const { token } = useAuth();
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [details, setDetails] = useState({ name: "", email: "" });
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setStep("phone");
      setPhone("");
      setPhoneTouched(false);
      setCustomer(null);
      setDetails({ name: "", email: "" });
      setQuestions([]);
      setIndex(0);
      setAnswers({});
      setError("");
      setLoading(false);
    }, []),
  );
  function validatePhone() {
    setPhoneTouched(true);
    const result = phoneSchema.safeParse(phone);
    if (!result.success) {
      setError(result.error.issues[0].message);
      return false;
    }
    setError("");
    return true;
  }
  async function lookup() {
    if (!validatePhone()) return;
    setLoading(true);
    try {
      await apiRequest(`/customers?phone=${phone}`, { token });
      setError("Feedback has already been submitted for this customer.");
    } catch (e) {
      if (e.status === 404) {
        setError("");
        setStep("details");
      } else setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  async function createCustomer() {
    const detailsResult = customerDetailsSchema.safeParse(details);
    if (!detailsResult.success) {
      return setError(detailsResult.error.issues[0].message);
    }
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/customers", {
        method: "POST",
        token,
        body: {
          name: detailsResult.data.name,
          email: detailsResult.data.email,
          phone,
        },
      });
      setCustomer(result.customer);
      const form = await apiRequest("/questions", { token });
      setQuestions(form.questions);
      setStep("survey");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  async function submit() {
    for (const question of questions) {
      if (question.type !== "TEXT") continue;

      const textResult = feedbackTextSchema.safeParse(answers[question.id]);
      if (!textResult.success) {
        setError(textResult.error.issues[0].message);
        return;
      }
    }

    setLoading(true);
    try {
      await apiRequest("/feedback-submissions", {
        method: "POST",
        token,
        body: {
          customerId: customer.id,
          answers: questions.map((q) => ({
            questionId: q.id,
            ...(q.type === "RATING"
              ? { rating: answers[q.id] }
              : q.type === "TEXT"
                ? { text: answers[q.id]?.trim() }
                : { selectedOptionId: answers[q.id] }),
          })),
        },
      });
      setStep("thanks");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  const question = questions[index];
  const canContinue =
    question &&
    (question.type === "TEXT"
      ? answers[question.id]?.trim().length > 0
      : Boolean(answers[question.id]));
  return (
    <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {step === "survey" && question ? (
          <ScrollView
            className="flex-1"
            contentContainerClassName="flex-grow px-6 pb-6"
            keyboardShouldPersistTaps="handled"
          >
            <Text className="mt-6 text-sm text-neutral-500">
              Question {index + 1} of {questions.length}
            </Text>
            <Text className="mt-4 text-2xl font-bold text-ink">
              {question.text}
            </Text>
            <View className="mt-10 gap-3">
              {question.type === "RATING" ? (
                <View className="flex-row justify-between">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      onPress={() =>
                        setAnswers({ ...answers, [question.id]: star })
                      }
                    >
                      <Star
                        size={42}
                        color="#111827"
                        fill={
                          answers[question.id] >= star
                            ? "#111827"
                            : "transparent"
                        }
                      />
                    </Pressable>
                  ))}
                </View>
              ) : question.type === "TEXT" ? (
                <TextInput
                  className="min-h-32 rounded-xl border border-neutral-300 px-4 py-3 text-base text-ink"
                  multiline
                  textAlignVertical="top"
                  value={answers[question.id] || ""}
                  onChangeText={(text) =>
                    setAnswers({ ...answers, [question.id]: text })
                  }
                  placeholder="Write your response"
                  placeholderTextColor="#737373"
                  maxLength={1000}
                />
              ) : (
                question.options.map((option) => (
                  <Pressable
                    key={option.id}
                    onPress={() =>
                      setAnswers({ ...answers, [question.id]: option.id })
                    }
                    className={`rounded-lg border p-4 ${answers[question.id] === option.id ? "border-sky-600 bg-sky-50" : "border-neutral-300"}`}
                  >
                    <Text>{option.text}</Text>
                  </Pressable>
                ))
              )}
            </View>
            <Text className="mt-3 text-red-600">{error}</Text>
            <View className="mt-auto flex-row gap-3 pt-8">
              {index > 0 && (
                <Pressable
                  className="h-12 flex-1 items-center justify-center rounded-lg border border-sky-600"
                  onPress={() => setIndex(index - 1)}
                >
                  <Text className="text-sky-700">Back</Text>
                </Pressable>
              )}
              <View className="flex-1">
                <Button
                  label={
                    index === questions.length - 1
                      ? loading
                        ? "Sending…"
                        : "Send feedback"
                      : "Next"
                  }
                  disabled={!canContinue || loading}
                  onPress={() =>
                    index === questions.length - 1
                      ? submit()
                      : setIndex(index + 1)
                  }
                />
              </View>
            </View>
          </ScrollView>
        ) : (
          <View className="flex-1 px-6">
            {step === "phone" && (
              <View className="flex-1 justify-center">
                <Text className="text-2xl font-bold text-ink">
                  Feedback form
                </Text>
                <Text className="mt-2 text-neutral-600">
                  Enter the customer’s phone number.
                </Text>
                <TextInput
                  className="mt-8 h-12 rounded-lg border border-neutral-300 px-4 text-base"
                  value={phone}
                  onChangeText={(value) => {
                    setPhone(value.replace(/\D/g, ""));
                    if (phoneTouched) setError("");
                  }}
                  onBlur={validatePhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                  placeholder="10-digit phone number"
                />
                <Text className="mt-2 text-red-600">{error}</Text>
                <View className="mt-5">
                  <Button
                    label={loading ? "Checking…" : "Continue"}
                    onPress={lookup}
                    disabled={loading}
                  />
                </View>
              </View>
            )}
            {step === "details" && (
              <ScrollView
                contentContainerClassName="flex-grow justify-center py-6"
                keyboardShouldPersistTaps="handled"
              >
                <Text className="text-2xl font-bold text-ink">
                  New customer
                </Text>
                <Text className="mt-2 text-neutral-600">
                  Enter details before handing over the phone.
                </Text>
                <TextInput
                  className="mt-8 h-12 rounded-lg border border-neutral-300 px-4"
                  placeholder="Name"
                  value={details.name}
                  onChangeText={(name) => setDetails({ ...details, name })}
                />
                <TextInput
                  className="mt-4 h-12 rounded-lg border border-neutral-300 px-4"
                  placeholder="Email"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={details.email}
                  onChangeText={(email) => setDetails({ ...details, email })}
                />
                <Text className="mt-2 text-red-600">{error}</Text>
                <View className="mt-5">
                  <Button
                    label={loading ? "Starting…" : "Start feedback"}
                    onPress={createCustomer}
                    disabled={loading}
                  />
                </View>
              </ScrollView>
            )}
            {step === "thanks" && (
              <View className="flex-1 items-center justify-center">
                <Text className="text-3xl font-bold text-ink">Thank you!</Text>
                <Text className="mt-3 text-center text-neutral-600">
                  Your feedback has been submitted.
                </Text>
                <View className="mt-8 w-full">
                  <Button label="Done" onPress={() => router.replace("/")} />
                </View>
              </View>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
