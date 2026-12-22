import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="rounded-md border border-dashed border-border p-10 text-center">
      <h1 className="font-display text-2xl">This page didn't load</h1>
      <p className="mt-2 text-sm text-muted-foreground">The records could not be read. Check your connection and try again.</p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="rounded-md border border-dashed border-border p-10 text-center">
      <h1 className="font-display text-2xl">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">It may have been moved, or you may not have access to it.</p>
      <Button asChild variant="outline" className="mt-6">
        <Link to="/">Go to the start</Link>
      </Button>
    </div>
  );
}
