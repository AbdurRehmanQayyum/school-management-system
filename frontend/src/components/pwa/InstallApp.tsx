"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Download, Share2, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type InstallState = {
  available: boolean;
  ios: boolean;
  pending: boolean;
  install: () => Promise<void>;
};
const InstallContext = createContext<InstallState>({
  available: false,
  ios: false,
  pending: false,
  install: async () => {},
});
export function InstallProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null),
    [installed, setInstalled] = useState(false),
    [ios, setIos] = useState(false),
    [pending, setPending] = useState(false),
    [instructions, setInstructions] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const standalone = window.matchMedia("(display-mode: standalone)");
    setInstalled(standalone.matches || nav.standalone === true);
    setIos(
      /iPad|iPhone|iPod/.test(nav.userAgent) ||
        (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1),
    );
    const before = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallEvent);
    };
    const done = () => {
      setInstalled(true);
      setPrompt(null);
      setInstructions(false);
    };
    const mode = () =>
      setInstalled(standalone.matches || nav.standalone === true);
    window.addEventListener("beforeinstallprompt", before);
    window.addEventListener("appinstalled", done);
    standalone.addEventListener("change", mode);
    if ("serviceWorker" in navigator)
      void navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => undefined);
    return () => {
      window.removeEventListener("beforeinstallprompt", before);
      window.removeEventListener("appinstalled", done);
      standalone.removeEventListener("change", mode);
    };
  }, []);
  async function install() {
    if (installed || pending) return;
    if (ios && !prompt) {
      setInstructions(true);
      return;
    }
    if (!prompt) return;
    setPending(true);
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result.outcome === "accepted") setInstalled(true);
      setPrompt(null);
    } catch {
      setPrompt(null);
    } finally {
      setPending(false);
    }
  }
  return (
    <InstallContext.Provider
      value={{
        available: !installed && (!!prompt || ios),
        ios,
        pending,
        install,
      }}
    >
      {children}
      <Dialog open={instructions} onOpenChange={setInstructions}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Install SchoolDesk</DialogTitle>
            <DialogDescription>
              Add SchoolDesk to your Home Screen for quick access.
            </DialogDescription>
          </DialogHeader>
          <ol className="space-y-4 py-3">
            <li className="flex items-center gap-3 rounded-xl border p-4">
              <Share2 className="size-5 text-primary" />
              <span>
                <strong>1. Share</strong>
                <span className="mt-1 block text-sm text-muted-foreground">
                  Tap Share in Safari.
                </span>
              </span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border p-4">
              <SquarePlus className="size-5 text-primary" />
              <span>
                <strong>2. Add to Home Screen</strong>
                <span className="mt-1 block text-sm text-muted-foreground">
                  Choose Add to Home Screen, then Add.
                </span>
              </span>
            </li>
          </ol>
          <Button onClick={() => setInstructions(false)}>Got it</Button>
        </DialogContent>
      </Dialog>
    </InstallContext.Provider>
  );
}
export function InstallButton({ compact = false }: { compact?: boolean }) {
  const state = useContext(InstallContext);
  if (!state.available) return null;
  return (
    <Button
      variant="ghost"
      size={compact ? "icon" : "sm"}
      aria-label="Install App"
      title={compact ? "Install App" : undefined}
      loading={state.pending}
      onClick={() => void state.install()}
      className={
        compact
          ? "text-muted-foreground"
          : "justify-start text-xs text-muted-foreground"
      }
    >
      <Download className="size-4" />
      {!compact && <span>Install App</span>}
    </Button>
  );
}
