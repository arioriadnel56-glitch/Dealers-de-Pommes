"use client";
import { startTransition, useActionState } from "react";

/**
 * Comme useActionState, mais SANS la remise à zéro automatique du formulaire de React 19 :
 * en cas d'erreur de validation, rien de ce que l'utilisateur a saisi (ni ses photos) n'est perdu.
 */
export function useForm<S>(action: (prev: S | undefined, fd: FormData) => Promise<S | undefined>) {
  const [state, run, pending] = useActionState<S | undefined, FormData>(action, undefined);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => run(fd));
  };
  return [state, onSubmit, pending] as const;
}
