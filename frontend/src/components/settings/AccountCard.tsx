"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Loader2, LogOut, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useAuth } from "@/hooks/useAuth";
import { processAvatarFile } from "@/lib/avatar";

/**
 * Structured Profile section supporting profile photo upload/removal,
 * display name editing, identity inspection, and sign-out.
 */
export function AccountCard() {
  const router = useRouter();
  const { user, logout, updateProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [draftName, setDraftName] = useState<string | null>(null);
  const [isSavingName, setIsSavingName] = useState(false);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  if (!user) return null;

  const displayNameInput = draftName ?? user.name;
  const trimmedDraft = displayNameInput.trim();
  const isNameChanged = trimmedDraft.length > 0 && trimmedDraft !== user.name;

  async function handleSaveName(event: React.FormEvent) {
    event.preventDefault();
    if (!trimmedDraft || trimmedDraft === user?.name) return;

    setIsSavingName(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await updateProfile({ name: trimmedDraft });
      setDraftName(null);
      setStatusMessage("Name updated");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update name."
      );
    } finally {
      setIsSavingName(false);
    }
  }

  async function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsSavingAvatar(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const processedDataUrl = await processAvatarFile(file);
      await updateProfile({ avatar_url: processedDataUrl });
      setStatusMessage("Profile photo updated");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not upload profile photo."
      );
    } finally {
      setIsSavingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setIsSavingAvatar(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await updateProfile({ avatar_url: null });
      setStatusMessage("Profile photo removed");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not remove profile photo."
      );
    } finally {
      setIsSavingAvatar(false);
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await logout();
      router.replace("/login");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="space-y-7">
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              Profile Details
            </h2>
            <p className="text-xs text-muted-foreground">
              Customize how your name and photo appear across the workspace.
            </p>
          </div>
          <Badge
            variant="outline"
            className="rounded-full border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
          >
            Authenticated
          </Badge>
        </div>

        {(statusMessage || errorMessage) && (
          <div
            role={errorMessage ? "alert" : "status"}
            className={
              errorMessage
                ? "rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300"
                : "flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300"
            }
          >
            {!errorMessage && <Check className="size-3.5 shrink-0" />}
            <span>{errorMessage ?? statusMessage}</span>
          </div>
        )}

        <div className="divide-y divide-border/70 rounded-xl border border-border bg-card/55 text-xs">
          {/* Profile picture uploader */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
            <div className="flex items-center gap-3.5">
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatar_url}
                size="lg"
                className="size-12 border border-border"
                fallbackClassName="text-sm"
              />
              <div className="space-y-0.5">
                <h3 className="text-[13px] font-medium text-foreground">
                  Profile Picture
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  PNG, JPG, WebP, or GIF. Automatically cropped to a square.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                aria-label="Upload profile picture file"
                onChange={(e) => void handleAvatarChange(e)}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSavingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 rounded-md border-border bg-card px-3 text-xs hover:bg-secondary"
              >
                {isSavingAvatar ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : (
                  <Camera className="mr-1.5 size-3.5" />
                )}
                {user.avatar_url ? "Change photo" : "Upload photo"}
              </Button>

              {user.avatar_url && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSavingAvatar}
                  onClick={() => void handleRemoveAvatar()}
                  aria-label="Remove profile picture"
                  className="h-8 rounded-md px-2.5 text-xs text-muted-foreground hover:bg-red-500/10 hover:text-red-500"
                >
                  <Trash2 className="mr-1 size-3.5" />
                  Remove
                </Button>
              )}
            </div>
          </div>

          {/* Editable display name */}
          <form
            onSubmit={(e) => void handleSaveName(e)}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
          >
            <div>
              <label
                htmlFor="profile-display-name"
                className="text-[13px] font-medium text-foreground"
              >
                Display Name
              </label>
              <p className="text-[11px] text-muted-foreground">
                Shown in your sidebar and account menu
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Input
                id="profile-display-name"
                value={displayNameInput}
                maxLength={255}
                disabled={isSavingName}
                onChange={(e) => {
                  setDraftName(e.target.value);
                  setStatusMessage(null);
                  setErrorMessage(null);
                }}
                placeholder="Your name"
                className="h-8 w-52 rounded-md border-border bg-background px-2.5 text-xs"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!isNameChanged || isSavingName}
                className="h-8 rounded-md px-3 text-xs"
              >
                {isSavingName ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : null}
                Save
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
            <div>
              <h3 className="text-[13px] font-medium text-foreground">
                Email Address
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Used to sign in to Spur
              </p>
            </div>
            <span className="font-mono text-foreground">{user.email}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
            <div>
              <h3 className="text-[13px] font-medium text-foreground">User ID</h3>
              <p className="text-[11px] text-muted-foreground">
                Local workspace identifier
              </p>
            </div>
            <code className="font-mono text-[11px] text-muted-foreground">
              {user.id}
            </code>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">Session</h2>
          <p className="text-xs text-muted-foreground">
            Sign out of this browser session on your local device.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card/55 px-4 py-3.5">
          <div className="space-y-0.5">
            <h3 className="text-[13px] font-medium text-foreground">Log out</h3>
            <p className="text-xs text-muted-foreground">
              Clears your local authentication cookie and returns to sign in.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
            className="h-8 shrink-0 rounded-md border-border bg-card px-3 text-xs text-red-600 hover:bg-red-500/10 hover:text-red-500 dark:text-red-400"
          >
            <LogOut className="mr-1.5 size-3.5" />
            {isSigningOut ? "Logging out..." : "Log out"}
          </Button>
        </div>
      </section>
    </div>
  );
}
