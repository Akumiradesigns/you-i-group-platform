"use client";

import { useEffect, useState } from "react";

const services = [
  { id: "interior-design", name: "Interior Design" },
  { id: "interior-decoration", name: "Interior Decoration" },
  { id: "space-planning", name: "Space Planning" },
  { id: "renovation", name: "Renovation" },
  { id: "3d-visualisation", name: "3D Visualisation" },
];
type Attachment = { id: string; fileName: string; contentType: string; category: string; isPublic: boolean; createdAt: string; downloadUrl?: string };

export default function CreationMediaManager() {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [files, setFiles] = useState<Record<string, Attachment[]>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [deleting, setDeleting] = useState<string | null>(null);

  async function refresh(serviceId: string) {
    const query = new URLSearchParams({ business: "creation", relatedEntityType: "CreationService", relatedEntityId: serviceId });
    const response = await fetch("/api/attachments?" + query.toString(), { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load this service's media.");
    const attachments = await Promise.all((result.attachments || []).map(async (file: Attachment) => {
      const linkQuery = new URLSearchParams({ business: "creation", id: file.id });
      const linkResponse = await fetch("/api/attachments?" + linkQuery.toString(), { cache: "no-store" });
      const linkResult = await linkResponse.json();
      return { ...file, downloadUrl: linkResponse.ok ? linkResult.attachment?.downloadUrl : undefined };
    }));
    setFiles(old => ({ ...old, [serviceId]: attachments }));
  }

  useEffect(() => {
    if (expanded) refresh(expanded).catch(error => setErrors(old => ({ ...old, [expanded]: error instanceof Error ? error.message : "Unable to load media." })));
  }, [expanded]);

  async function upload(service: { id: string; name: string }, selected: FileList | null) {
    if (!selected?.length) return;
    setBusy(service.id);
    setErrors(old => ({ ...old, [service.id]: "" }));
    setMessages(old => ({ ...old, [service.id]: "" }));
    try {
      let count = 0;
      for (const file of Array.from(selected)) {
        const payload = { fileName: file.name, contentType: file.type, sizeBytes: file.size, relatedEntityType: "CreationService", relatedEntityId: service.id };
        const prepare = await fetch("/api/attachments?business=creation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, action: "prepare" }) });
        const signed = await prepare.json();
        if (!prepare.ok) throw new Error(signed.error || "Unable to prepare upload.");
        const put = await fetch(signed.uploadUrl, { method: "PUT", headers: signed.headers, body: file });
        if (!put.ok) throw new Error("Upload failed for " + file.name + ".");
        const complete = await fetch("/api/attachments?business=creation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, action: "complete", storageKey: signed.storageKey, category: signed.category }) });
        const saved = await complete.json();
        if (!complete.ok) throw new Error(saved.error || "The uploaded file could not be saved.");
        count++;
      }
      await refresh(service.id);
      setMessages(old => ({ ...old, [service.id]: count + " file(s) added to " + service.name + "." }));
    } catch (error) {
      setErrors(old => ({ ...old, [service.id]: error instanceof Error ? error.message : "Unable to upload files." }));
      await refresh(service.id).catch(() => undefined);
    } finally { setBusy(null); }
  }

  async function setPublished(file: Attachment, serviceId: string, isPublic: boolean) {
    setErrors(old => ({ ...old, [serviceId]: "" }));
    try {
      const response = await fetch("/api/attachments?business=creation", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish", id: file.id, isPublic })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update website visibility.");
      await refresh(serviceId);
      setMessages(old => ({ ...old, [serviceId]: isPublic ? "Published on the customer website." : "Removed from the customer website." }));
    } catch (error) {
      setErrors(old => ({ ...old, [serviceId]: error instanceof Error ? error.message : "Unable to update website visibility." }));
    }
  }

  async function remove(file: Attachment, serviceId: string) {
    if (!window.confirm("Delete " + file.fileName + " from this service?")) return;
    setDeleting(file.id);
    try {
      const response = await fetch("/api/attachments?business=creation&id=" + encodeURIComponent(file.id), { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to delete file.");
      await refresh(serviceId);
    } catch (error) {
      setErrors(old => ({ ...old, [serviceId]: error instanceof Error ? error.message : "Unable to delete file." }));
    } finally { setDeleting(null); }
  }

  return <div style={{ display: "grid", gap: 14 }}>
    <h2 style={{ margin: 0, fontSize: 18 }}>Upload by service</h2>
    <p style={{ color: "#666", margin: "0 0 4px", lineHeight: 1.5 }}>Choose the relevant service, then upload its photos and videos. Each service has its own media collection.</p>
    {services.map(service => {
      const items = files[service.id] || [];
      const open = expanded === service.id;
      return <article key={service.id} style={{ border: "1px solid #e4e4df", borderRadius: 12, padding: 16, background: "#fff", display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}><strong>{service.name}</strong><span style={{ color: "#777", fontSize: 12 }}>{items.length} files</span></div>
        <button type="button" onClick={() => setExpanded(open ? null : service.id)} style={{ justifySelf: "start", border: "1px solid #ccc", background: "#f8f8f6", borderRadius: 8, padding: "9px 12px", fontWeight: 650, cursor: "pointer" }}>{open ? "Close" : "Open " + service.name + " media"}</button>
        {open && <div style={{ display: "grid", gap: 9 }}>
          <label style={{ display: "grid", gap: 6, fontSize: 13, color: "#555" }}><strong>Upload {service.name} photos & videos</strong><input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm" disabled={busy === service.id} onChange={event => { upload(service, event.target.files); event.currentTarget.value = ""; }} /><span>Images up to 15 MB and videos up to 200 MB each. Multiple files can be selected.</span></label>
          {busy === service.id && <span>Uploading… keep this page open.</span>}
          {errors[service.id] && <span role="alert" style={{ color: "#a32121", fontSize: 12 }}>{errors[service.id]}</span>}
          {messages[service.id] && <span role="status" style={{ color: "#176b3a", fontSize: 12 }}>{messages[service.id]}</span>}
          {items.length ? <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{items.map(file => <div key={file.id} style={{ width: 120, display: "grid", gap: 4 }}>
            {file.contentType.startsWith("image/") && file.downloadUrl ? <img src={file.downloadUrl} alt={file.fileName} style={{ width: 116, height: 88, objectFit: "cover", borderRadius: 6, border: "1px solid #ddd" }} /> : <div style={{ width: 116, height: 88, display: "grid", placeItems: "center", background: "#f3f3f0", border: "1px solid #ddd", borderRadius: 6 }}>VIDEO</div>}
            {file.downloadUrl ? <a href={file.downloadUrl} target="_blank" rel="noreferrer" style={{ fontSize: 11, overflowWrap: "anywhere" }}>{file.fileName}</a> : <span style={{ fontSize: 11 }}>{file.fileName}</span>}
            <span style={{ fontSize: 11, color: file.isPublic ? "#176b3a" : "#777" }}>{file.isPublic ? "Visible on website" : "Admin only"}</span>
            <button type="button" onClick={() => setPublished(file, service.id, !file.isPublic)} style={{ fontSize: 11, color: file.isPublic ? "#8a4b00" : "#176b3a" }}>{file.isPublic ? "Unpublish" : "Publish to website"}</button>
            <button type="button" disabled={deleting === file.id} onClick={() => remove(file, service.id)} style={{ fontSize: 11, color: "#a32121" }}>{deleting === file.id ? "Deleting…" : "Delete file"}</button>
          </div>)}</div> : <p style={{ margin: 0, color: "#777", fontSize: 12 }}>No photos or videos uploaded for this service yet.</p>}
        </div>}
      </article>;
    })}
  </div>;
}
