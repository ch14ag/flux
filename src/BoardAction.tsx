import { remember } from "./device";
import React, { useState } from "react";
import { Button } from "glisse";
import { accessHeaders } from "./Files";

export function forget(keys: string[], id?: string) {
  remember({ remove: keys });
  for (const field of ["fluxRooms", "fluxActivity"]) {
    localStorage[field] = JSON.stringify(
      JSON.parse(localStorage[field] || "[]").filter(
        (x: any) => !keys.includes(x.key),
      ),
    );
  }
  const prefs = JSON.parse(localStorage.fluxPrefs || "{}");
  for (const k of keys) {
    delete prefs[k];
    sessionStorage.removeItem("pass:" + k);
    if (localStorage.fluxLast === k) localStorage.removeItem("fluxLast");
  }
  for (const k of Object.keys(sessionStorage)) {
    if (k.startsWith("room:") && keys.includes(sessionStorage[k]))
      sessionStorage.removeItem(k);
  }
  if (id) localStorage.removeItem("bg:" + id);
  localStorage.fluxPrefs = JSON.stringify(prefs);
  return prefs;
}
export function BoardAction({
  token,
  name,
  action,
  cancel,
  done,
}: {
  token: string;
  name: string;
  action: "delete" | "remove" | "end";
  cancel: () => void;
  done: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [missing, setMissing] = useState(false);
  async function confirm() {
    setBusy(true);
    try {
      if (action === "remove") forget([token]);
      else {
        const res = await fetch("/api/board/" + action, {
          method: "POST",
          headers: accessHeaders(token),
        });
        if (action === "delete" && [403, 410].includes(res.status)) {
          setMissing(true);
          setError(
            "This board is unavailable. You can remove it from Recents on this device.",
          );
          return;
        }
        if (!res.ok) throw Error();
        const { links, id } = await res.json();
        if (action === "delete") forget([token, ...links], id);
        else forget(links);
      }
      done();
    } catch {
      setError("Could not reach Flux or complete the action. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <strong style={{ overflowWrap: "anywhere" }}>{name}</strong>
      <p>
        {action === "end"
          ? "Everyone will disconnect and old invite links will stop working. Reopen the board from Recents and share a fresh link to continue. Any expiry timer stays active."
          : action === "delete"
            ? "Permanently delete this board and its uploaded files for everyone? All participants will disconnect. This cannot be undone."
            : "Remove this board from Recents on this device? Others will still have access."}
      </p>
      {error && <small role="alert">{error}</small>}
      <div className="row">
        <Button disabled={busy} onClick={cancel}>
          Cancel
        </Button>
        {missing ? (
          <Button
            onClick={() => {
              forget([token]);
              done();
            }}
          >
            Remove from Recents
          </Button>
        ) : (
          <Button
            disabled={busy}
            style={{ "--lg-fill": "#ba354e" } as React.CSSProperties}
            variant="filled"
            onClick={confirm}
          >
            {busy
              ? "Working…"
              : action === "delete"
                ? "Delete permanently"
                : action === "end"
                  ? "End for everyone"
                  : "Remove from Recents"}
          </Button>
        )}
      </div>
    </>
  );
}
