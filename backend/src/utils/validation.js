function validationMessage(result) {
  return result.error.issues[0]?.message ?? "Invalid request";
}

export { validationMessage };
