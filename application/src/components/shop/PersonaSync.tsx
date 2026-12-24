"use client";

import { useEffect } from "react";

const STORAGE_KEY = "solene:persona:v1";

interface PersonaSyncProps {
  /** ID of the customer currently being viewed on the account page. */
  customerId: string;
}

/**
 * Tiny effect — when the account page renders with a given customer (default
 * or via ?as=), we mirror that to localStorage so the landing's warm-context
 * rail picks it up next visit.
 */
export default function PersonaSync({ customerId }: PersonaSyncProps) {
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, customerId);
    } catch {
      // ignore
    }
  }, [customerId]);
  return null;
}
