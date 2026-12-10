"use client";

import { useState } from "react";
import { Lock, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface PinModalProps {
  open: boolean;
  reason?: string;
  errorText?: string | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmitPin: (pin: string) => void | Promise<void>;
}

function PinModalForm({
  reason,
  errorText,
  submitting,
  onClose,
  onSubmitPin,
}: Omit<PinModalProps, "open">) {
  const [pinValue, setPinValue] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinValue.trim();
    if (!cleaned || submitting) return;
    void onSubmitPin(cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full rounded-t-2xl border border-border bg-card p-5 shadow-xl sm:max-w-sm sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-foreground">
              <Lock className="size-4 text-(--editorial)" />
            </div>
            <div>
              <h2
                id="pin-modal-title"
                className="text-sm font-semibold text-foreground"
              >
                Modo Dueño requerido
              </h2>
              <p className="text-xs text-muted-foreground">
                {reason ||
                  "Ingresa el PIN del estudio para editar o marcar publicaciones."}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Cerrar modal de PIN"
          >
            <X className="size-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="dashboard-pin-input"
              className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
            >
              PIN del Panel (DASHBOARD_PIN)
            </label>
            <Input
              id="dashboard-pin-input"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={pinValue}
              onChange={(e) => setPinValue(e.target.value)}
              placeholder="Ingresa tu PIN…"
              className="h-10 font-mono tracking-widest"
            />
          </div>

          {errorText && (
            <p className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {errorText}
            </p>
          )}

          <p className="text-[11px] text-muted-foreground">
            Se guarda solo en esta sesión (
            <code className="font-mono">sessionStorage</code>) y también
            desbloquea las rutas locales.
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-10 px-3 sm:h-9"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={!pinValue.trim() || submitting}
              className="h-10 gap-1.5 bg-(--editorial) px-4 text-(--editorial-foreground) hover:opacity-90 sm:h-9"
            >
              <ShieldCheck className="size-4" />
              {submitting ? "Verificando…" : "Desbloquear"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PinModal({ open, ...rest }: PinModalProps) {
  if (!open) return null;
  return <PinModalForm {...rest} />;
}
