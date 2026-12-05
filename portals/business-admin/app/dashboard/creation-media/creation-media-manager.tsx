"use client";

import { useEffect, useState } from "react";

type Attachment = { id: string; fileName: string; contentType: string; category: string; createdAt: string; downloadUrl?: string };
type ServiceRecord = { id: string; reference: string; serviceName: string; status: string; createdAt: string };

export default function CreationMediaManager({ records }: { records: ServiceRecord[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [files, setFiles] = useState<Record<string, Attachment[]>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [deletingFile, setDeletingFile] = useState<string | null>(null);


  async function deleteFile(file: Attachment, recordId?: string) {
    if (!window.confirm(`Delete “${file.fileName}” permanently from Creation media?`)) return;
    setDeletingFile(file.id);
    try {
      const response = await fetch("/api/attachments?business=creation&id=" + encodeURIComponent(file.id), { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to delete this file.");
      if (recordId) await refresh(recordId);
      else await refreshGeneral();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to delete this file.";
      if (recordId) setErrors(current => ({ ...current, [recordId]: message }));
      else setGeneralError(message);
    } finally { setDeletingFile(null); }
  }

  async function refresh(recordId: string) {
    const query = new URLSearchParams({ business: "creation", relatedEntityType: "ServiceRequest", relatedEntityId: recordId });
    const response = await fetch("/api/attachments?" + query.toString(), { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load project media.");
    const attachments = await Promise.all((result.attachments || []).map(async (file: Attachment) => {
      const linkQuery = new URLSearchParams({ business: "creation", id: file.id });
      const linkResponse = await fetch("/api/attachments?" + linkQuery.toString(), { cache: "no-store" });
      const linkResult = await linkResponse.json();
      return { ...file, downloadUrl: linkResponse.ok ? linkResult.attachment?.downloadUrl : undefined };
    }));
    setFiles(current => ({ ...current, [recordId]: attachments }));
  }

  useEffect(() => {
    if (!expanded) return;
    refresh(expanded).catch(error => setErrors(current => ({ ...current, [expanded]: error instanceof Error ? error.message : "Unable to load media." })));
  }, [expanded]);

  async function upload(record: ServiceRecord, selected: FileList | null) {
    if (!selected?.length) return;
    setBusy(record.id);
    setErrors(current => ({ ...current, [record.id]: "" }));
    setMessages(current => ({ ...current, [record.id]: "" }));
    try {
      let uploaded = 0;
      for (const file of Array.from(selected)) {
        const prepare = await fetch("/api/attachments?business=creation", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "prepare", fileName: file.name, contentType: file.type, sizeBytes: file.size, relatedEntityType: "ServiceRequest", relatedEntityId: record.id })
        });
        const signed = await prepare.json();
        if (!prepare.ok) throw new Error(signed.error || "Unable to prepare the upload.");
        const put = await fetch(signed.uploadUrl, { method: "PUT", headers: signed.headers, body: file });
        if (!put.ok) throw new Error("Upload failed for " + file.name + ". Check the private storage setup.");
        const complete = await fetch("/api/attachments?business=creation", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "complete", storageKey: signed.storageKey, fileName: file.name, contentType: file.type, sizeBytes: file.size, category: signed.category, relatedEntityType: "ServiceRequest", relatedEntityId: record.id })
        });
        const saved = await complete.json();
        if (!complete.ok) throw new Error(saved.error || "The uploaded file could not be registered.");
        uploaded++;
      }
      await refresh(record.id);
      setMessages(current => ({ ...current, [record.id]: uploaded + " file(s) added to " + record.reference + "." }));
    } catch (error) {
      setErrors(current => ({ ...current, [record.id]: error instanceof Error ? error.message : "Unable to upload files." }));
      await refresh(record.id).catch(() => undefined);
    } finally { setBusy(null); }
  }

  const [generalFiles, setGeneralFiles] = useState<Attachment[]>([]);
  const [generalBusy, setGeneralBusy] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [generalMessage, setGeneralMessage] = useState("");
  async function refreshGeneral() {
    const response = await fetch("/api/attachments?business=creation", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load Creation project media.");
    const attachments = await Promise.all((result.attachments || []).filter((file: Attachment & { relatedEntityId?: string | null }) => !file.relatedEntityId).map(async (file: Attachment) => {
      const linkResponse = await fetch("/api/attachments?business=creation&id=" + encodeURIComponent(file.id), { cache: "no-store" });
      const linkResult = await linkResponse.json();
      return { ...file, downloadUrl: linkResponse.ok ? linkResult.attachment?.downloadUrl : undefined };
    }));
    setGeneralFiles(attachments);
  }
  useEffect(() => { refreshGeneral().catch(error => setGeneralError(error instanceof Error ? error.message : "Unable to load general project media.")); }, []);
  async function uploadGeneral(selected: FileList | null) {
    if (!selected?.length) return;
    if (selected.length > 10) { setGeneralError("Select no more than 10 files at a time."); return; }
    setGeneralBusy(true); setGeneralError(""); setGeneralMessage("");
    try {
      let uploaded = 0;
      for (const file of Array.from(selected)) {
        const prepare = await fetch("/api/attachments?business=creation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "prepare", fileName: file.name, contentType: file.type, sizeBytes: file.size }) });
        const signed = await prepare.json();
        if (!prepare.ok) throw new Error(signed.error || "Unable to prepare the upload.");
        const put = await fetch(signed.uploadUrl, { method: "PUT", headers: signed.headers, body: file });
        if (!put.ok) throw new Error("Upload failed for " + file.name + ". Check the private storage connection.");
        const complete = await fetch("/api/attachments?business=creation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "complete", storageKey: signed.storageKey, fileName: file.name, contentType: file.type, sizeBytes: file.size, category: signed.category }) });
        const saved = await complete.json();
        if (!complete.ok) throw new Error(saved.error || "The uploaded file could not be registered.");
        uploaded++;
      }
      await refreshGeneral();
      setGeneralMessage(uploaded + " file(s) uploaded to Creation project media. They are not displayed on the public website.");
    } catch (error) {
      setGeneralError(error instanceof Error ? error.message : "Unable to upload project media.");
      await refreshGeneral().catch(() => undefined);
    } finally { setGeneralBusy(false); }
  }

  return <div style={{ display: "grid", gap: 14 }}>
    <section style={{ border: "1px solid #e4e4df", borderRadius: 12, padding: 16, background: "#fff", display: "grid", gap: 10 }}>
      <div><strong style={{ fontSize: 16 }}>General project media</strong><p style={{ color: "#666", fontSize: 13, lineHeight: 1.5, margin: "6px 0 0" }}>Upload photos and videos for your Creation portfolio or projects even when there is no customer enquiry yet. These files are private and are not displayed on the public website.</p></div>
      <label style={{ display: "grid", gap: 7, fontSize: 13, fontWeight: 650 }}><span>Select photos or videos</span><input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm" disabled={generalBusy} onChange={event => { uploadGeneral(event.target.files); event.currentTarget.value = ""; }} /></label>
      <span style={{ color: "#777", fontSize: 12 }}>Select up to 10 files at a time. Images up to 15 MB and videos up to 200 MB each.</span>
      {generalBusy && <span style={{ color: "#666", fontSize: 12 }}>Uploading… keep this page open.</span>}
      {generalError && <span role="alert" style={{ color: "#a32121", fontSize: 12 }}>{generalError}</span>}
      {generalMessage && <span role="status" style={{ color: "#176b3a", fontSize: 12 }}>{generalMessage}</span>}
      {generalFiles.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))", gap: 10, paddingTop: 6 }}>{generalFiles.map(file => <div key={file.id} style={{ display: "grid", gap: 5, minWidth: 0 }}>
        {file.contentType.startsWith("image/") && file.downloadUrl ? <img src={file.downloadUrl} alt={file.fileName} style={{ width: "100%", height: 88, objectFit: "cover", borderRadius: 7, border: "1px solid #ddd" }} /> : <div style={{ height: 88, display: "grid", placeItems: "center", background: "#f3f3f0", border: "1px solid #ddd", borderRadius: 7, fontSize: 12 }}>{file.category.toUpperCase()}</div>}
        {file.downloadUrl ? <a href={file.downloadUrl} target="_blank" rel="noreferrer" style={{ fontSize: 11, overflowWrap: "anywhere" }}>{file.fileName}</a> : <span style={{ fontSize: 11, overflowWrap: "anywhere" }}>{file.fileName}</span>}
        <button type="button" disabled={deletingFile===file.id} onClick={() => deleteFile(file)} style={{ fontSize: 11, color: "#a32121", border: "1px solid #e0bcbc", background: "#fff", borderRadius: 6, padding: "5px 7px" }}>{deletingFile===file.id ? "Deleting…" : "Delete file"}</button>
      </div>)}</div>}
    </section>
    <section style={{ display: "grid", gap: 14 }}><h2 style={{ margin: 0, fontSize: 18 }}>Customer enquiries & project records</h2>{records.length === 0 ? <p style={{ color: "#666" }}>No Creation service or project enquiries are recorded yet. New customer service requests will appear here.</p> : records.map(record => {
      const recordFiles = files[record.id] || [];
      const open = expanded === record.id;
      return <article key={record.id} style={{ border: "1px solid #e4e4df", borderRadius: 12, padding: 16, background: "#fff", display: "grid", gap: 9 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div><strong>{record.serviceName}</strong><div style={{ color: "#666", fontSize: 12, marginTop: 4 }}>{record.reference} · {record.status.replaceAll("_", " ")}</div></div>
          <span style={{ color: "#777", fontSize: 12 }}>{new Date(record.createdAt).toLocaleDateString("en-NG")}</span>
        </div>
        <button type="button" onClick={() => setExpanded(open ? null : record.id)} style={{ justifySelf: "start", border: "1px solid #ccc", background: "#f8f8f6", borderRadius: 8, padding: "9px 12px", fontWeight: 650, cursor: "pointer" }}>{open ? "Hide" : "Manage"} interior photos & videos ({recordFiles.length})</button>
        {open && <div style={{ display: "grid", gap: 9, paddingTop: 8 }}>
          <strong style={{ fontSize: 13 }}>Project photos, videos and files</strong>
          <p style={{ color: "#666", fontSize: 12, margin: 0 }}>Upload multiple room photos, design concepts, before-and-after images, renovation progress pictures, walkthrough videos and project PDFs. Files are available to authorised Creation administrators and are not displayed on the public website.</p>
          <label style={{ display: "grid", gap: 5, fontSize: 12, color: "#555" }}>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm,application/pdf" disabled={busy === record.id} onChange={event => { upload(record, event.target.files); event.currentTarget.value = ""; }} />
            <span>Images up to 15 MB, videos up to 200 MB and PDFs up to 30 MB each. You can select multiple files from your phone.</span>
          </label>
          {busy === record.id && <span style={{ color: "#666", fontSize: 12 }}>Uploading… keep this page open.</span>}
          {errors[record.id] && <span role="alert" style={{ color: "#a32121", fontSize: 12 }}>{errors[record.id]}</span>}
          {messages[record.id] && <span role="status" style={{ color: "#176b3a", fontSize: 12 }}>{messages[record.id]}</span>}
          {recordFiles.length > 0 && <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>{recordFiles.map(file => <div key={file.id} style={{ width: 120, display: "grid", gap: 4 }}>
            {file.contentType.startsWith("image/") && file.downloadUrl ? <img src={file.downloadUrl} alt={file.fileName} style={{ width: 116, height: 88, objectFit: "cover", borderRadius: 6, border: "1px solid #ddd" }} /> : <div style={{ width: 116, height: 88, display: "grid", placeItems: "center", background: "#f3f3f0", border: "1px solid #ddd", borderRadius: 6, fontSize: 12 }}>{file.category.toUpperCase()}</div>}
            {file.downloadUrl ? <a href={file.downloadUrl} target="_blank" rel="noreferrer" style={{ fontSize: 11, overflowWrap: "anywhere" }}>{file.fileName}</a> : <span style={{ fontSize: 11 }}>{file.fileName}</span>}
            <button type="button" disabled={deletingFile===file.id} onClick={() => deleteFile(file, record.id)} style={{ fontSize: 11, color: "#a32121", border: "1px solid #e0bcbc", background: "#fff", borderRadius: 6, padding: "5px 7px" }}>{deletingFile===file.id ? "Deleting…" : "Delete file"}</button>
          </div>)}</div>}
        </div>}
      </article>;
    })}
    </section>
  </div>;
}
