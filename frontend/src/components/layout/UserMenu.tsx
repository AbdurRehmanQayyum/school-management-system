"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut, UserRound, LoaderCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials } from "@/lib/utils";

export function UserMenu({ username }: { username: string }) {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open account menu"
        className="flex min-h-11 min-w-0 max-w-[200px] items-center gap-3 rounded-lg p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-10 items-center justify-center rounded-full border border-border bg-secondary text-sm font-semibold text-primary">
          {initials(username)}
        </span>
        <span className="hidden min-w-0 text-left md:block">
          <span
            className="block truncate text-sm font-semibold"
            title={username}
          >
            {username}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            Principal
          </span>
        </span>
        <ChevronDown className="hidden size-4 text-muted-foreground md:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="flex items-center gap-2">
          <UserRound className="size-4" />
          {username}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          aria-busy={pending}
          onSelect={async (event) => {
            event.preventDefault();
            setPending(true);
            await client.cancelQueries();
            client.clear();
            await signOut({ redirectTo: "/login" });
          }}
        >
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <LogOut className="size-4" />
          )}
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
