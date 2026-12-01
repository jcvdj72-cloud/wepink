"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { entrar, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(entrar, initialState);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <label className="block text-sm font-medium text-foreground">
        Correo
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="tu@correo.com"
          className="field mt-1.5"
        />
      </label>

      <label className="block text-sm font-medium text-foreground">
        Clave
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Tu clave"
          className="field mt-1.5"
        />
      </label>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl bg-rose/50 px-3.5 py-2.5 text-sm leading-snug text-[#8a2f4b]"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-foreground text-base font-semibold text-white transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Entrando…
          </>
        ) : (
          <>
            Entrar
            <ArrowRight className="h-4 w-4" aria-hidden />
          </>
        )}
      </button>
    </form>
  );
}
