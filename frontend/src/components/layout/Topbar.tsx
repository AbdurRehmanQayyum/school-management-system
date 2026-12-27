"use client";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CampusSwitcher } from "./CampusSwitcher";
import { SessionBadge } from "./SessionBadge";
import { UserMenu } from "./UserMenu";

export function Topbar({
  username,
  onMenu,
}: {
  username: string;
  onMenu: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-3 border-b bg-white/95 px-4 backdrop-blur-sm sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation"
          className="lg:hidden"
          onClick={onMenu}
        >
          <Menu className="size-5" />
        </Button>
        <CampusSwitcher />
      </div>
      <div className="flex items-center gap-3 sm:gap-5">
        <SessionBadge />
        <span className="hidden h-9 w-px bg-border sm:block" />
        <UserMenu username={username} />
      </div>
    </header>
  );
}
