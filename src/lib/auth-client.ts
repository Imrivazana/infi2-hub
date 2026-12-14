"use client";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

export function signInWithGoogle(callbackURL = "/") {
  return authClient.signIn.social({ provider: "google", callbackURL, errorCallbackURL: "/signin" });
}
