import { useQueryClient } from "@tanstack/react-query";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { persistQueryClient, removeOldestQuery } from "@tanstack/react-query-persist-client";
import { useEffect } from "react";

// Guarda no navegador o que muda pouco (início, listas, aparência, detalhes das obras). Ao voltar ao site,
// a página aparece na hora com isso e o catálogo é atualizado por trás, sem esperar 1-2 s pela API.
const KEEP = new Set(["home", "site-config", "lancamentos", "list", "anime"]);
const DAY = 24 * 60 * 60 * 1000;

export function CachePersist() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let storage: Storage | undefined;
    try {
      storage = window.localStorage;
    } catch {
      return;
    }
    // Se o navegador ficar sem espaço, apaga as obras mais antigas do cache em vez de parar de salvar.
    const persister = createSyncStoragePersister({ storage, key: "ba-cache-v1", throttleTime: 2000, retry: removeOldestQuery });
    const [unsubscribe, restored] = persistQueryClient({
      queryClient,
      persister,
      maxAge: DAY,
      buster: "1",
      dehydrateOptions: {
        shouldDehydrateQuery: (q) => q.state.status === "success" && KEEP.has(String(q.queryKey[0])),
      },
    });
    // Depois de restaurar, o que estiver velho é buscado de novo em segundo plano.
    restored.then(() => queryClient.invalidateQueries({ predicate: (q) => q.isStale() })).catch(() => {});
    return unsubscribe;
  }, [queryClient]);
  return null;
}
