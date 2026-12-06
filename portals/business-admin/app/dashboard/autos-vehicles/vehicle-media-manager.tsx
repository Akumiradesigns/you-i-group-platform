"use client";

import { useEffect, useState } from "react";

type Attachment = { id: string; fileName: string; contentType: string; sizeBytes: string; category: string; createdAt: string; downloadUrl?: string };
type Mode = "all" | "image" | "video";
const panel: React.CSSProperties = { background: "#fff", border: "1px solid #e5e5e0", borderRadius: 12, padding: 16, marginTop: 14 };
const action: React.CSSProperties = { background: "#171717", color: "#fff", border: 0, borderRadius: 8, padding: "9px 12px", fontWeight: 700, cursor: "pointer" };
const prettySize = (value: number) => value >= 1024 * 1024 ? (value / 1024 / 1024).toFixed(1) + " MB" : (value / 1024).toFixed(0) + " KB";

export default function VehicleMediaManager({ vehicleId, vehicleLabel, onClose, mode = "all" }: { vehicleId: string; vehicleLabel: string; onClose: () => void; mode?: Mode }) {
  const [items, setItems] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const query = "?business=autos&relatedEntityType=Vehicle&relatedEntityId=" + encodeURIComponent(vehicleId);
    const response = await fetch("/api/attachments" + query, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load vehicle media.");
    const selected = (data.attachments || []).filter((item: Attachment) =>
      mode === "all" || (mode === "image" ? item.contentType.startsWith("image/") : item.contentType.startsWith("video/"))
    );
    const signed = await Promise.all(selected.map(async (item: Attachment) => {
      const fileResponse = await fetch("/api/attachments?business=autos&id=" + encodeURIComponent(item.id), { cache: "no-store" });
      const fileData = await fileResponse.json();
      return fileResponse.ok ? { ...item, downloadUrl: fileData.attachment?.downloadUrl } : item;
    }));
    setItems(signed);
  }

  useEffect(() => {
    load().catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load vehicle media."));
  }, [vehicleId, mode]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      for (const file of Array.from(files)) {
        if (mode === "image" && !file.type.startsWith("image/")) throw new Error("This section accepts photos only.");
        if (mode === "video" && !file.type.startsWith("video/")) throw new Error("This section accepts videos only.");
        const prepared = await fetch("/api/attachments?business=autos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "prepare", fileName: file.name, contentType: file.type, sizeBytes: file.size, relatedEntityType: "Vehicle", relatedEntityId: vehicleId }),
        });
        const preparation = await prepared.json();
        if (!prepared.ok) throw new Error(preparation.error || "Could not prepare upload.");
        const put = await fetch(preparation.uploadUrl, { method: "PUT", headers: preparation.headers, body: file });
        if (!put.ok) throw new Error("Upload failed for " + file.name + ".");
        const completed = await fetch("/api/attachments?business=autos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "complete", storageKey: preparation.storageKey, fileName: file.name, contentType: file.type, sizeBytes: file.size, category: preparation.category, relatedEntityType: "Vehicle", relatedEntityId: vehicleId }),
        });
        const result = await completed.json();
        if (!completed.ok) throw new Error(result.error || "Could not finish upload for " + file.name + ".");
      }
      await load();
      setNotice("Media uploaded to this vehicle listing. Photos appear in its public vehicle gallery; videos appear in Auto Film Collection.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Upload could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: Attachment) {
    if (!window.confirm("Delete " + item.fileName + " from this vehicle listing and its public collection?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/attachments?business=autos&id=" + encodeURIComponent(item.id), { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Media file could not be deleted.");
      await load();
      setNotice("Media file deleted from this vehicle listing.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Media file could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  const accept = mode === "image" ? "image/jpeg,image/png,image/webp,image/avif" : mode === "video" ? "video/mp4,video/quicktime,video/webm" : "image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm";

  return (
    <section style={panel}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: "0 0 4px" }}>Vehicle photos &amp; videos</h3>
          <p style={{ margin: 0, color: "#777", fontSize: 12 }}>{vehicleLabel} · Upload the media belonging to this vehicle listing.</p>
        </div>
        <button type="button" onClick={onClose} style={{ ...action, background: "#eee", color: "#222" }}>Close</button>
      </div>
      {error && <p role="alert" style={{ background: "#fff1ef", color: "#922", padding: 10, borderRadius: 8 }}>{error}</p>}
      {notice && <p role="status" style={{ background: "#edf8f0", color: "#176b37", padding: 10, borderRadius: 8 }}>{notice}</p>}
      <label style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 14, background: "#171717", color: "#fff", padding: "10px 13px", borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: busy ? "wait" : "pointer", opacity: busy ? .6 : 1 }}>
        {busy ? "Processing…" : "＋ Upload photos or videos"}
        <input type="file" accept={accept} multiple disabled={busy} onChange={(event) => { void upload(event.target.files); event.currentTarget.value = ""; }} style={{ display: "none" }} />
      </label>
      <p style={{ fontSize: 12, color: "#777", lineHeight: 1.5 }}>Photos: JPEG, PNG, WebP or AVIF up to 15 MB each. Videos: MP4, MOV or WebM up to 200 MB each. Ownership documents are not accepted here.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 12, marginTop: 14 }}>
        {items.map((item) => (
          <article key={item.id} style={{ border: "1px solid #e7e7e2", borderRadius: 9, overflow: "hidden", minWidth: 0 }}>
            {item.downloadUrl && item.contentType.startsWith("image/") ? <img src={item.downloadUrl} alt={item.fileName} style={{ width: "100%", height: 140, objectFit: "cover", display: "block" }} />
              : item.downloadUrl && item.contentType.startsWith("video/") ? <video src={item.downloadUrl} controls playsInline preload="metadata" style={{ width: "100%", height: 140, objectFit: "cover", display: "block" }} />
              : <div style={{ height: 140, display: "grid", placeItems: "center", background: "#f4f4f1", color: "#777" }}>Media preview unavailable</div>}
            <div style={{ padding: 9 }}>
              <strong style={{ display: "block", fontSize: 12, overflowWrap: "anywhere" }}>{item.fileName}</strong>
              <span style={{ fontSize: 11, color: "#777" }}>{prettySize(Number(item.sizeBytes))} · {item.category}</span>
              <button type="button" disabled={busy} onClick={() => void remove(item)} style={{ display: "block", marginTop: 8, padding: 0, border: 0, background: "transparent", color: "#a11", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Delete media</button>
            </div>
          </article>
        ))}
      </div>
      {!items.length && <p style={{ fontSize: 13, color: "#777", marginTop: 12 }}>No photos or videos have been uploaded for this vehicle yet.</p>}
    </section>
  );
}
