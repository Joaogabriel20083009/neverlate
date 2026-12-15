import "server-only";
import { envSchema } from "./env-schema";

export const env = envSchema.parse(process.env);

export const features = {
  google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
  email: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
};
