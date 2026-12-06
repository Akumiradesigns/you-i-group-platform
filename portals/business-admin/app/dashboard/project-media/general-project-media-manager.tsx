"use client";

import { useEffect, useState, type CSSProperties } from "react";

type Attachment = {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: string;
  category: "image" | "video";
  createdAt: string;
  downloadUrl?: string;
};

const panel: CSSProperties = {
  background: "#fff",
  border: "1px solid #e5e5e0",
  borderRadius: 14,
  padding: 18,
};

const action: CSSProperties = {
  background: "#171717",
  color: "#fff",
  border: 0,
  borderRadius: 8,
  padding: "10px 14px",
  fontWeight: 700,
  cursor: "pointer",
};

const prettySize = (value: number) =>
  value >= 1024 * 1024
    ? (value / 1024 / 1024).toFixed(1) + " MB"
    : (value / 1024).toFixed(0) + " KB";

export default function GeneralProjectMediaManager({ businessSlug }: { businessSlug: string }) {
  const [items, setItems] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch(
      "/api/attachments?business=" + encodeURIComponent(businessSlug) + "&unlinkedOnly=true",
      { cache: "no-store" },
    );
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load project media.");

    const media = (result.attachments || []).filter(
      (item: Attachment) =>
        (item.category === "image" && item.contentType.startsWith("image/")) ||
        (item.category === "video" && item.contentType.startsWith("video/")),
    ) as Attachment[];

    const hydrated = await Promise.all(
      media.map(async (item) => {
        const signedResponse = await fetch(
          "/api/attachments?business=" + encodeURIComponent(businessSlug) + "&id=" + encodeURIComponent(item.id),
          { cache: "no-store" },
        );
        const signed = await signedResponse.json();
        return signedResponse.ok
          ? { ...item, downloadUrl: signed.attachment?.downloadUrl }
          : item;
      }),
    );
    setItems(hydrated);
  }

  useEffect(() => {
    load().catch((reason) =>
      setError(reason instanceof Error ? reason.message : "Unable to load project media."),
    );
  }, [businessSlug]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      for (const file of Array.from(files)) {
        const payload = {
          fileName: file.name,
          contentType: file.type,
          sizeBytes: file.size,
        };
        const prepared = await fetch("/api/attachments?business=" + encodeURIComponent(businessSlug), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, action: "prepare" }),
        });
        const signed = await prepared.json();
        if (!prepared.ok) throw new Error(signed.error || "Unable to prepare " + file.name + ".");

        const uploaded = await fetch(signed.uploadUrl, {
          method: "PUT",
          headers: signed.headers,
          body: file,
        });
        if (!uploaded.ok) throw new Error("Upload failed for " + file.name + ".");

        const completed = await fetch("/api/attachments?business=" + encodeURIComponent(businessSlug), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            action: "complete",
            storageKey: signed.storageKey,
            category: signed.category,
          }),
        });
        const saved = await completed.json();
        if (!completed.ok) throw new Error(saved.error || "Unable to save " + file.name + ".");
      }
      await load();
      setNotice("Project media uploaded and saved privately. It has not been published to the customer website.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The upload could not be completed.");
      await load().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: Attachment) {
    if (!window.confirm("Permanently delete " + item.fileName + " from this business media library?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        "/api/attachments?business=" + encodeURIComponent(businessSlug) + "&id=" + encodeURIComponent(item.id),
        { method: "DELETE" },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to delete this file.");
      await load();
      setNotice("File deleted.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete this file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section style={panel}>
        <h2 style={{ margin: "0 0 7px", fontSize: 19 }}>Upload project photos &amp; videos</h2>
        <p style={{ margin: "0 0 14px", color: "#666", fontSize: 13, lineHeight: 1.55 }}>
          Select multiple images and videos at once. No customer, enquiry, product or project record is required.
          Uploads are private by default and remain separate from customer-facing galleries.
        </p>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 9, ...action, opacity: busy ? 0.65 : 1 }}>
          {busy ? "Uploading / saving…" : "＋ Select photos & videos"}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm"
            disabled={busy}
            onChange={(event) => {
              void upload(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
            style={{ display: "none" }}
          />
        </label>
        <p style={{ margin: "12px 0 0", color: "#777", fontSize: 12, lineHeight: 1.5 }}>
          Supported images: JPEG, PNG, WebP and AVIF (up to 15 MB each). Supported videos: MP4, MOV and WebM (up to 200 MB each).
        </p>
      </section>

      {error && <p role="alert" style={{ margin: 0, padding: 12, borderRadius: 8, background: "#fff1ef", color: "#922" }}>{error}</p>}
      {notice && <p role="status" style={{ margin: 0, padding: 12, borderRadius: 8, background: "#edf8f0", color: "#176b37" }}>{notice}</p>}

      <section style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: 19 }}>Private media library</h2>
            <p style={{ margin: 0, color: "#777", fontSize: 12 }}>{items.length} image/video file{items.length === 1 ? "" : "s"} · Not visible to customers</p>
          </div>
          <button type="button" onClick={() => load().catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to refresh."))} disabled={busy} style={{ ...action, background: "#f1f1ed", color: "#222", border: "1px solid #ddd" }}>Refresh</button>
        </div>

        {items.length === 0 ? (
          <div style={{ ...panel, color: "#777", fontSize: 13 }}>No general project photos or videos have been uploaded for this business yet.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 14 }}>
            {items.map((item) => (
              <article key={item.id} style={{ ...panel, padding: 10, display: "grid", gap: 8 }}>
                {item.downloadUrl && item.contentType.startsWith("image/") ? (
                  <img src={item.downloadUrl} alt={item.fileName} style={{ width: "100%", height: 145, objectFit: "cover", borderRadius: 8 }} />
                ) : item.downloadUrl && item.contentType.startsWith("video/") ? (
                  <video src={item.downloadUrl} controls preload="metadata" style={{ width: "100%", height: 145, objectFit: "cover", borderRadius: 8 }} />
                ) : (
                  <div style={{ height: 145, display: "grid", placeItems: "center", background: "#f3f3ef", borderRadius: 8, color: "#777" }}>Preview unavailable</div>
                )}
                <strong style={{ fontSize: 12, overflowWrap: "anywhere" }}>{item.fileName}</strong>
                <span style={{ fontSize: 11, color: "#777" }}>{prettySize(Number(item.sizeBytes))} · {item.category} · Private</span>
                <button type="button" disabled={busy} onClick={() => void remove(item)} style={{ ...action, background: "#fff", color: "#9b2424", border: "1px solid #e1caca", padding: "8px 10px" }}>Delete file</button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
