const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou senha incorretos.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail.",
  PASSWORD_TOO_SHORT: "A senha precisa de pelo menos 10 caracteres.",
  PASSWORD_TOO_LONG: "A senha pode ter no máximo 128 caracteres.",
  INVALID_EMAIL: "Digite um e-mail válido.",
  INVALID_PASSWORD: "Senha incorreta.",
  INVALID_TOKEN: "Este link expirou. Peça um novo.",
  SESSION_EXPIRED: "Por segurança, saia e entre de novo antes de continuar.",
};

export function authErrorMessage(error: { code?: string; status?: number }) {
  if (error.status === 429) return "Muitas tentativas. Aguarde um instante e tente de novo.";
  return (error.code && messages[error.code]) || "Não foi possível concluir. Tente novamente.";
}
