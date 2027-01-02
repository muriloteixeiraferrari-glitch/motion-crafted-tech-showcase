import { useSyncExternalStore } from "react";

/** Mesma condição do bloco de celular em styles.css. */
const query = "(hover: none), (max-width: 767px)";

function subscribe(notify: () => void) {
  const media = window.matchMedia?.(query);
  media?.addEventListener?.("change", notify);
  return () => media?.removeEventListener?.("change", notify);
}

/** Celular ou toque: troca os efeitos ligados à rolagem por versões leves. No servidor vale a versão completa. */
export function useLite(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query)?.matches ?? false, () => false);
}
