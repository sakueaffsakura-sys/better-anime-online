import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GooglePlayBadge } from "./Footer";

const KEY = "ba_app_modal_v1";

function seen() {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
}

function markSeen() {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // Sem armazenamento local: o aviso pode aparecer de novo.
  }
}

// Aviso "Novidade!" do app na Play Store: aparece uma vez por navegador.
export function AppModal() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!seen()) setOpen(true);
  }, []);
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) markSeen();
      }}
    >
      <DialogContent className="max-w-sm text-center">
        <DialogHeader>
          <DialogTitle>Novidade!</DialogTitle>
          <DialogDescription>O Better Anime está na Play Store! Baixe já nosso app.</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center py-2">
          <GooglePlayBadge />
        </div>
        <DialogFooter className="sm:justify-center">
          <p className="text-sm text-muted-foreground">Better Anime facilitando a sua vida ❤️</p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
