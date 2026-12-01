"use client";

import { useEffect, useRef } from "react";
import { toast } from "react-toastify";

export type ToastActionState = {
  error?: string;
  message?: string;
  success?: string;
  ok?: boolean;
} | null;

export function ActionToast({
  state,
  successFallback,
}: {
  state: ToastActionState;
  successFallback?: string;
}) {
  useEffect(() => {
    if (!state) return;
    if (state.error) {
      toast.error(state.error);
      return;
    }
    const successMessage = state.success ?? state.message;
    if (successMessage) {
      toast.success(successMessage);
    } else if (state.ok && successFallback) {
      toast.success(successFallback);
    }
  }, [state, successFallback]);

  return null;
}

export function ToastNotice({
  error,
  success,
  clearQuery,
}: {
  error?: string;
  success?: string;
  clearQuery?: string;
}) {
  const lastNotice = useRef<string | null>(null);

  useEffect(() => {
    const signature = `${clearQuery ?? ""}\u0000${error ?? ""}\u0000${success ?? ""}`;
    if (lastNotice.current === signature) return;
    lastNotice.current = signature;

    if (error) toast.error(error);
    if (success) toast.success(success);
    if ((error || success) && clearQuery) {
      const url = new URL(window.location.href);
      url.searchParams.delete(clearQuery);
      window.history.replaceState(null, "", url);
    }
  }, [error, success, clearQuery]);

  return null;
}
