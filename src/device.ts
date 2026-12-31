// Keep a local fallback for blocked cookies or an unavailable profile service.
function request(body: object, pass = "") {
  return fetch("/api/device", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Flux-Device": "1",
      "X-Session": pass,
    },
    body: JSON.stringify(body),
    keepalive: true,
  });
}
export function remember(
  body: { name?: string; visit?: string; remove?: string[] },
  pass?: string,
) {
  void request(body, pass).catch(() => {});
}
export async function restoreDevice() {
  if (localStorage.fluxName && localStorage.fluxRooms) return;
  try {
    const response = await request({});
    if (!response.ok) return;
    const data = await response.json();
    if (!localStorage.fluxName && data.name) localStorage.fluxName = data.name;
    if (!localStorage.fluxRooms && data.boards?.length)
      localStorage.fluxRooms = JSON.stringify(data.boards);
  } catch {
    /* Existing browser history remains available. */
  }
}
