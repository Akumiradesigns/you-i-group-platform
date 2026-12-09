"use client";

import { useEffect, useState } from "react";

type Update = { id: string; title: string; details: string; visibleToCustomer: boolean; createdAt: string };
type Project = { id: string; reference: string; serviceName: string; description: string; status: string; customerName: string; customerPhone: string; customerAddress: string; customerEmail?: string; quotationKobo: string | number | null; quotationNotes: string | null; inspectionAt: string | null; createdAt: string; updates: Update[] };
type Attachment = { id: string; fileName: string; contentType: string; category: string; createdAt: string; downloadUrl?: string };
type ProjectCost = { id: string; entryType: string; description: string; supplierName: string | null; reference: string | null; status: string; occurredAt: string; notes: string | null; amountKobo: string };
type Milestone = { id: string; title: string; description: string | null; status: string; plannedStartAt: string | null; plannedEndAt: string | null; completedAt: string | null; sortOrder: number };
type BoqItem = { id: string; itemCode: string | null; description: string; unit: string; quantityMilli: number; unitRateKobo: string; lineTotalKobo: string; sortOrder: number; notes: string | null };
type Boq = { id: string; revision: number; status: string; notes: string | null; totalKobo: string };
type SupplierQuote = { id: string; billItemId: string | null; supplierName: string; supplierPhone: string | null; quoteReference: string | null; description: string; unit: string; quantityMilli: number; unitRateKobo: string; totalKobo: string; status: string; quotedAt: string; validUntil: string | null; notes: string | null; billItemDescription: string | null };
type PurchaseOrder = { id: string; purchaseOrderNumber: string; supplierName: string; supplierPhone: string | null; status: string; totalKobo: string; notes: string | null; orderedAt: string | null; expectedAt: string | null; createdAt: string; items: Array<{ id: string; description: string; unit: string; quantityMilli: number; unitRateKobo: string; lineTotalKobo: string; receivedQuantityMilli: number; acceptedQuantityMilli: number }> };
type GoodsReceipt = { id: string; receiptReference: string | null; deliveryNoteNumber: string | null; receivedByEmail: string; notes: string | null; receivedAt: string; items: Array<{ id: string; purchaseOrderItemId: string; quantityMilli: number; acceptedQuantityMilli: number; condition: string; notes: string | null }> };
type SupplierReturn = { id: string; purchaseOrderId: string; returnReference: string; supplierName: string; status: string; reason: string; resolution: string | null; createdByEmail: string; createdAt: string; items: Array<{ id: string; description: string; unit: string; quantityMilli: number; notes: string | null }> };

export default function StructuralProjectsManager() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [files, setFiles] = useState<Record<string, Attachment[]>>({});
  const [costs, setCosts] = useState<Record<string, ProjectCost[]>>({});
  const [milestones, setMilestones] = useState<Record<string, Milestone[]>>({});
  const [boqs, setBoqs] = useState<Record<string, Boq | null>>({});
  const [boqItems, setBoqItems] = useState<Record<string, BoqItem[]>>({});
  const [boqDrafts, setBoqDrafts] = useState<Record<string, { itemCode: string; description: string; unit: string; quantity: string; unitRateNaira: string; notes: string }>>({});
  const [boqEdits, setBoqEdits] = useState<Record<string, { itemCode: string; description: string; unit: string; quantity: string; unitRateNaira: string; notes: string }>>({});
  const [boqNotes, setBoqNotes] = useState<Record<string, string>>({});
  const [supplierQuotes, setSupplierQuotes] = useState<Record<string, SupplierQuote[]>>({});
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, { billItemId: string; supplierName: string; supplierPhone: string; quoteReference: string; description: string; unit: string; quantity: string; unitRateNaira: string; quotedAt: string; validUntil: string; notes: string }>>({});
  const [purchaseOrders, setPurchaseOrders] = useState<Record<string, PurchaseOrder[]>>({});
  const [goodsReceipts, setGoodsReceipts] = useState<Record<string, GoodsReceipt[]>>({});
  const [supplierReturns, setSupplierReturns] = useState<Record<string, SupplierReturn[]>>({});
  const [returnDrafts, setReturnDrafts] = useState<Record<string, { reason: string; quantities: Record<string, string> }>>({});
  const [receiptDrafts, setReceiptDrafts] = useState<Record<string, { receiptReference: string; deliveryNoteNumber: string; receivedAt: string; notes: string; quantities: Record<string, string>; acceptedQuantities: Record<string, string>; conditions: Record<string, string>; lineNotes: Record<string, string> }>>({});
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<Record<string, string[]>>({});
  const [poExpectedDates, setPoExpectedDates] = useState<Record<string, string>>({});
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, { title: string; description: string; plannedStartAt: string; plannedEndAt: string }>>({});
  const [milestoneEdits, setMilestoneEdits] = useState<Record<string, { title: string; description: string; status: string; plannedStartAt: string; plannedEndAt: string }>>({});
  const [costDrafts, setCostDrafts] = useState<Record<string, { entryType: string; amountNaira: string; description: string; supplierName: string; reference: string; notes: string; occurredAt: string }>>({});
  const [drafts, setDrafts] = useState<Record<string, { title: string; details: string; visible: boolean }>>({});
  const [projectDrafts, setProjectDrafts] = useState<Record<string, { status: string; quotationNaira: string; quotationNotes: string; inspectionAt: string; customerEmail: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/structural-projects", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load projects.");
    setProjects((result.projects || []).map((project: Project) => ({ ...project, updates: project.updates || [] })));
  }

  async function refreshPurchaseOrders(projectId: string) {
    const response = await fetch("/api/structural-purchase-orders?projectId=" + encodeURIComponent(projectId), { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load purchase orders.");
    setPurchaseOrders(current => ({ ...current, [projectId]: result.orders || [] }));
    setGoodsReceipts(current => ({ ...current, [projectId]: result.receipts || [] }));
    const returnResponse = await fetch("/api/structural-supplier-returns?projectId=" + encodeURIComponent(projectId), { cache: "no-store" });
    const returnResult = await returnResponse.json();
    if (!returnResponse.ok) throw new Error(returnResult.error || "Unable to load supplier returns.");
    setSupplierReturns(current => ({ ...current, [projectId]: returnResult.returns || [] }));
  }

  async function createPurchaseOrder(project: Project) {
    const quoteIds = selectedQuoteIds[project.id] || [];
    if (!quoteIds.length) { setError("Select supplier quotations marked SELECTED first."); return; }
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-purchase-orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quoteIds, expectedAt: poExpectedDates[project.id] || "" }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to create purchase order.");
      setSelectedQuoteIds(current => ({ ...current, [project.id]: [] }));
      await refreshPurchaseOrders(project.id);
      setNotice("Purchase order " + result.purchaseOrder.purchaseOrderNumber + " created as a draft.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create purchase order."); }
    finally { setBusy(null); }
  }

  async function recordGoodsReceipt(project: Project, order: PurchaseOrder) {
    const draft = receiptDrafts[order.id] || { receiptReference: "", deliveryNoteNumber: "", receivedAt: new Date().toISOString().slice(0,16), notes: "", quantities: {}, acceptedQuantities: {}, conditions: {}, lineNotes: {} };
    const items = order.items.map(item => ({ purchaseOrderItemId: item.id, quantity: draft.quantities[item.id] || "", acceptedQuantity: draft.acceptedQuantities[item.id] || "0", condition: draft.conditions[item.id] || "GOOD", notes: draft.lineNotes[item.id] || "" })).filter(item => item.quantity.trim() !== "");
    if (!items.length) { setError("Enter a received quantity for at least one purchase order line."); return; }
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-purchase-orders", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id, receiptReference: draft.receiptReference, deliveryNoteNumber: draft.deliveryNoteNumber, receivedAt: draft.receivedAt, notes: draft.notes, items }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to record goods receipt.");
      setReceiptDrafts(current => ({ ...current, [order.id]: { receiptReference: "", deliveryNoteNumber: "", receivedAt: new Date().toISOString().slice(0,16), notes: "", quantities: {}, acceptedQuantities: {}, conditions: {}, lineNotes: {} } }));
      await refreshPurchaseOrders(project.id);
      setNotice("Goods receipt recorded for " + order.purchaseOrderNumber + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to record goods receipt."); }
    finally { setBusy(null); }
  }

  async function createSupplierReturn(project: Project, order: PurchaseOrder) {
    const draft = returnDrafts[order.id] || { reason: "", quantities: {} };
    const items = order.items.map(item => ({ purchaseOrderItemId: item.id, quantity: draft.quantities[item.id] || "" })).filter(item => item.quantity.trim() !== "");
    if (!draft.reason.trim() || !items.length) { setError("Enter the return reason and quantity for at least one item."); return; }
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-supplier-returns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id, reason: draft.reason, items }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to create supplier return.");
      setReturnDrafts(current => ({ ...current, [order.id]: { reason: "", quantities: {} } }));
      await refreshPurchaseOrders(project.id);
      setNotice("Supplier return " + result.supplierReturn.returnReference + " created as a draft.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create supplier return."); }
    finally { setBusy(null); }
  }

  async function updateSupplierReturn(project: Project, supplierReturn: SupplierReturn, status: string) {
    const resolution = window.prompt("Add a resolution note (optional):", supplierReturn.resolution || "");
    if (resolution === null) return;
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-supplier-returns", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnId: supplierReturn.id, status, resolution }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update supplier return.");
      await refreshPurchaseOrders(project.id);
      setNotice(supplierReturn.returnReference + " updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update supplier return."); }
    finally { setBusy(null); }
  }

  async function updatePurchaseOrder(project: Project, order: PurchaseOrder, status: string) {
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-purchase-orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id, status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update purchase order.");
      await refreshPurchaseOrders(project.id);
      setNotice(order.purchaseOrderNumber + " updated to " + status.toLowerCase() + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update purchase order."); }
    finally { setBusy(null); }
  }

  async function refreshSupplierQuotes(projectId: string) {
    const response = await fetch("/api/structural-supplier-quotes?projectId=" + encodeURIComponent(projectId), { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load supplier quotations.");
    setSupplierQuotes(current => ({ ...current, [projectId]: result.quotes || [] }));
  }

  async function addSupplierQuote(project: Project) {
    const draft = quoteDrafts[project.id] || { billItemId: "", supplierName: "", supplierPhone: "", quoteReference: "", description: "", unit: "", quantity: "1", unitRateNaira: "", quotedAt: new Date().toISOString().slice(0,16), validUntil: "", notes: "" };
    if (!draft.supplierName.trim() || !draft.description.trim() || !draft.unit.trim() || !draft.quantity || !draft.unitRateNaira) { setError("Complete supplier, item description, unit, quantity and quoted unit rate."); return; }
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-supplier-quotes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: project.id, ...draft }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to record supplier quote.");
      setQuoteDrafts(current => ({ ...current, [project.id]: { ...draft, supplierName: "", supplierPhone: "", quoteReference: "", description: "", unit: "", quantity: "1", unitRateNaira: "", notes: "" } }));
      await refreshSupplierQuotes(project.id);
      setNotice("Supplier quotation recorded for " + project.reference + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to record supplier quote."); }
    finally { setBusy(null); }
  }

  async function updateSupplierQuote(quote: SupplierQuote, projectId: string, status: string) {
    setBusy(projectId); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-supplier-quotes", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quoteId: quote.id, status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update quotation.");
      await refreshSupplierQuotes(projectId);
      setNotice("Quotation status updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update quotation."); }
    finally { setBusy(null); }
  }

  async function refreshBoq(projectId: string) {
    const response = await fetch("/api/structural-boq?projectId=" + encodeURIComponent(projectId), { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load the bill of quantities.");
    setBoqs(current => ({ ...current, [projectId]: result.bill || null }));
    setBoqItems(current => ({ ...current, [projectId]: result.items || [] }));
    if (result.bill) setBoqNotes(current => ({ ...current, [projectId]: result.bill.notes || "" }));
  }

  async function addBoqItem(project: Project) {
    const draft = boqDrafts[project.id] || { itemCode: "", description: "", unit: "", quantity: "1", unitRateNaira: "", notes: "" };
    if (!draft.description.trim() || !draft.unit.trim() || !draft.quantity || !draft.unitRateNaira) { setError("Complete the BOQ item description, unit, quantity and unit rate."); return; }
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-boq", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: project.id, ...draft }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to add BOQ item.");
      setBoqDrafts(current => ({ ...current, [project.id]: { itemCode: "", description: "", unit: "", quantity: "1", unitRateNaira: "", notes: "" } }));
      await refreshBoq(project.id);
      setNotice("BOQ item added to " + project.reference + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to add BOQ item."); }
    finally { setBusy(null); }
  }

  async function updateBoqItem(project: Project, item: BoqItem) {
    const draft = boqEdits[item.id] || { itemCode: item.itemCode || "", description: item.description, unit: item.unit, quantity: (item.quantityMilli / 1000).toString(), unitRateNaira: (Number(item.unitRateKobo) / 100).toFixed(2), notes: item.notes || "" };
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-boq", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId: item.id, ...draft }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update BOQ item.");
      await refreshBoq(project.id);
      setNotice("BOQ item updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update BOQ item."); }
    finally { setBusy(null); }
  }

  async function deleteBoqItem(project: Project, item: BoqItem) {
    if (!window.confirm("Remove this item from the draft bill of quantities?")) return;
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-boq?itemId=" + encodeURIComponent(item.id), { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to remove BOQ item.");
      await refreshBoq(project.id);
      setNotice("BOQ item removed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to remove BOQ item."); }
    finally { setBusy(null); }
  }

  async function changeBoqStatus(project: Project, status: string) {
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-boq", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "status", projectId: project.id, status, notes: boqNotes[project.id] || "" }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to change BOQ status.");
      await refreshBoq(project.id);
      setNotice("Bill status changed to " + status.toLowerCase() + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to change BOQ status."); }
    finally { setBusy(null); }
  }

  async function refreshMilestones(projectId: string) {
    const response = await fetch("/api/structural-milestones?projectId=" + encodeURIComponent(projectId), { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load project milestones.");
    setMilestones(current => ({ ...current, [projectId]: result.milestones || [] }));
  }

  async function createMilestone(project: Project) {
    const draft = milestoneDrafts[project.id] || { title: "", description: "", plannedStartAt: "", plannedEndAt: "" };
    if (!draft.title.trim()) { setError("Enter a milestone title."); return; }
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-milestones", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id, ...draft })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to create milestone.");
      setMilestoneDrafts(current => ({ ...current, [project.id]: { title: "", description: "", plannedStartAt: "", plannedEndAt: "" } }));
      await refreshMilestones(project.id);
      setNotice("Milestone added to " + project.reference + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create milestone."); }
    finally { setBusy(null); }
  }

  async function updateMilestone(project: Project, milestone: Milestone) {
    const draft = milestoneEdits[milestone.id] || {
      title: milestone.title, description: milestone.description || "", status: milestone.status,
      plannedStartAt: milestone.plannedStartAt ? new Date(milestone.plannedStartAt).toISOString().slice(0,16) : "",
      plannedEndAt: milestone.plannedEndAt ? new Date(milestone.plannedEndAt).toISOString().slice(0,16) : ""
    };
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-milestones", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneId: milestone.id, ...draft })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update milestone.");
      setMilestoneEdits(current => ({ ...current, [milestone.id]: draft }));
      await refreshMilestones(project.id);
      setNotice("Milestone updated for " + project.reference + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update milestone."); }
    finally { setBusy(null); }
  }

  async function refreshCosts(projectId: string) {
    const response = await fetch("/api/structural-project-costs?projectId=" + encodeURIComponent(projectId), { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load project costs.");
    setCosts(current => ({ ...current, [projectId]: result.costs || [] }));
  }

  async function saveCost(project: Project) {
    const draft = costDrafts[project.id] || { entryType: "DIRECT_COST", amountNaira: "", description: "", supplierName: "", reference: "", notes: "", occurredAt: new Date().toISOString().slice(0,16) };
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-project-costs", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id, ...draft })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to record project cost.");
      setCostDrafts(current => ({ ...current, [project.id]: { ...draft, amountNaira: "", description: "", supplierName: "", reference: "", notes: "" } }));
      await refreshCosts(project.id);
      setNotice("Project cost recorded for " + project.reference + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to record project cost."); }
    finally { setBusy(null); }
  }

  async function refreshFiles(projectId: string) {
    const query = new URLSearchParams({ business: "structural", relatedEntityType: "ServiceRequest", relatedEntityId: projectId });
    const response = await fetch("/api/attachments?" + query, { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to load project files.");
    const attachments = await Promise.all((result.attachments || []).map(async (file: Attachment) => {
      const link = new URLSearchParams({ business: "structural", id: file.id });
      const signed = await fetch("/api/attachments?" + link, { cache: "no-store" });
      const data = await signed.json();
      return { ...file, downloadUrl: signed.ok ? data.attachment?.downloadUrl : undefined };
    }));
    setFiles(current => ({ ...current, [projectId]: attachments }));
  }

  useEffect(() => { load().catch(e => setError(e instanceof Error ? e.message : "Unable to load projects.")); }, []);
  useEffect(() => {
    if (expanded) {
      refreshFiles(expanded).catch(e => setError(e instanceof Error ? e.message : "Unable to load files."));
      refreshCosts(expanded).catch(e => setError(e instanceof Error ? e.message : "Unable to load project costs."));
      refreshMilestones(expanded).catch(e => setError(e instanceof Error ? e.message : "Unable to load milestones."));
      refreshBoq(expanded).catch(e => setError(e instanceof Error ? e.message : "Unable to load BOQ."));
      refreshSupplierQuotes(expanded).catch(e => setError(e instanceof Error ? e.message : "Unable to load supplier quotations."));
      refreshPurchaseOrders(expanded).catch(e => setError(e instanceof Error ? e.message : "Unable to load purchase orders."));
    }
  }, [expanded]);

  async function saveProjectDetails(project: Project) {
    const draft = projectDrafts[project.id] || {
      status: project.status,
      quotationNaira: project.quotationKobo == null ? "" : (Number(project.quotationKobo) / 100).toString(),
      quotationNotes: project.quotationNotes || "",
      inspectionAt: project.inspectionAt ? new Date(project.inspectionAt).toISOString().slice(0,16) : "",
      customerEmail: project.customerEmail || ""
    };
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-projects", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceRequestId: project.id, ...draft })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update project details.");
      setProjectDrafts(current => ({ ...current, [project.id]: draft }));
      await load();
      setNotice("Quotation, inspection schedule and status saved for " + project.reference + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update project."); }
    finally { setBusy(null); }
  }

  async function saveUpdate(project: Project) {
    const draft = drafts[project.id];
    if (!draft?.title.trim() || !draft?.details.trim()) { setError("Enter an update title and details."); return; }
    setBusy(project.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/structural-projects", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceRequestId: project.id, title: draft.title, details: draft.details, visibleToCustomer: draft.visible })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save the update.");
      setDrafts(current => ({ ...current, [project.id]: { title: "", details: "", visible: true } }));
      await load();
      setNotice("Progress update saved for " + project.reference + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save update."); }
    finally { setBusy(null); }
  }

  async function upload(project: Project, selected: FileList | null) {
    if (!selected?.length) return;
    setBusy(project.id); setError(""); setNotice("");
    try {
      let count = 0;
      for (const file of Array.from(selected)) {
        const prepared = await fetch("/api/attachments?business=structural", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "prepare", fileName: file.name, contentType: file.type, sizeBytes: file.size, relatedEntityType: "ServiceRequest", relatedEntityId: project.id })
        });
        const signed = await prepared.json();
        if (!prepared.ok) throw new Error(signed.error || "Unable to prepare upload.");
        const put = await fetch(signed.uploadUrl, { method: "PUT", headers: signed.headers, body: file });
        if (!put.ok) throw new Error("Upload failed for " + file.name + ". Check the private storage setup.");
        const complete = await fetch("/api/attachments?business=structural", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "complete", storageKey: signed.storageKey, fileName: file.name, contentType: file.type, sizeBytes: file.size, category: signed.category, relatedEntityType: "ServiceRequest", relatedEntityId: project.id })
        });
        const saved = await complete.json();
        if (!complete.ok) throw new Error(saved.error || "Uploaded file could not be registered.");
        count++;
      }
      await refreshFiles(project.id);
      setNotice(count + " file(s) added to " + project.reference + ".");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to upload files."); await refreshFiles(project.id).catch(() => undefined); }
    finally { setBusy(null); }
  }

  return <div style={{ display: "grid", gap: 14 }}>
    {error && <p role="alert" style={{ color: "#a32121", background: "#fff3f1", padding: 12, borderRadius: 8 }}>{error}</p>}
    {notice && <p role="status" style={{ color: "#176b3a", background: "#eef8f0", padding: 12, borderRadius: 8 }}>{notice}</p>}
    {!projects.length ? <p style={{ color: "#666" }}>No Structural project enquiries are recorded yet. New Structural service requests will appear here.</p> : projects.map(project => {
      const open = expanded === project.id;
      const draft = drafts[project.id] || { title: "", details: "", visible: true };
      const attachments = files[project.id] || [];
      const projectCosts = costs[project.id] || [];
      const projectMilestones = milestones[project.id] || [];
      const boq = boqs[project.id] || null;
      const items = boqItems[project.id] || [];
      const boqDraft = boqDrafts[project.id] || { itemCode: "", description: "", unit: "", quantity: "1", unitRateNaira: "", notes: "" };
      const quotes = supplierQuotes[project.id] || [];
      const orders = purchaseOrders[project.id] || [];
      const selectedQuotes = selectedQuoteIds[project.id] || [];
      const selectedQuoteRecords = quotes.filter(q => selectedQuotes.includes(q.id));
      const quoteDraft = quoteDrafts[project.id] || { billItemId: "", supplierName: "", supplierPhone: "", quoteReference: "", description: "", unit: "", quantity: "1", unitRateNaira: "", quotedAt: new Date().toISOString().slice(0,16), validUntil: "", notes: "" };
      const milestoneDraft = milestoneDrafts[project.id] || { title: "", description: "", plannedStartAt: "", plannedEndAt: "" };
      const costDraft = costDrafts[project.id] || { entryType: "DIRECT_COST", amountNaira: "", description: "", supplierName: "", reference: "", notes: "", occurredAt: new Date().toISOString().slice(0,16) };
      const recordedCostKobo = projectCosts.reduce((sum, cost) => sum + BigInt(cost.amountKobo || "0"), 0n).toString();
      const projectDraft = projectDrafts[project.id] || {
        status: project.status,
        quotationNaira: project.quotationKobo == null ? "" : (Number(project.quotationKobo) / 100).toString(),
        quotationNotes: project.quotationNotes || "",
        inspectionAt: project.inspectionAt ? new Date(project.inspectionAt).toISOString().slice(0,16) : "",
        customerEmail: project.customerEmail || ""
      };
      return <article key={project.id} style={{ background: "#fff", border: "1px solid #e4e4df", borderRadius: 12, padding: 16, display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div><strong>{project.serviceName}</strong><div style={{ color: "#666", fontSize: 12, marginTop: 4 }}>{project.reference} · {project.status.replaceAll("_", " ")}</div></div>
          <span style={{ color: "#777", fontSize: 12 }}>{new Date(project.createdAt).toLocaleDateString("en-NG")}</span>
        </div>
        <div style={{ display: "grid", gap: 3, fontSize: 13, color: "#555" }}>
          <span>Client: {project.customerName} · {project.customerPhone}</span>
          <span>Site / address: {project.customerAddress}</span>
          {project.description && <span>{project.description}</span>}
        </div>
        <button type="button" onClick={() => setExpanded(open ? null : project.id)} style={{ justifySelf: "start", border: "1px solid #ccc", background: "#f8f8f6", borderRadius: 8, padding: "9px 12px", fontWeight: 650, cursor: "pointer" }}>{open ? "Hide" : "Manage"} project progress &amp; files ({project.updates.length} updates · {attachments.length} files)</button>
        {open && <div style={{ display: "grid", gap: 12, paddingTop: 8 }}>
          <section style={{ display: "grid", gap: 8 }}>
            <strong>Inspection, quotation &amp; project status</strong>
             <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Customer email for project notifications
               <input type="email" maxLength={254} value={projectDraft.customerEmail} onChange={e => setProjectDrafts(v => ({ ...v, [project.id]: { ...projectDraft, customerEmail: e.target.value } }))} placeholder="Enter the customer's email address" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
             </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Project status
              <select value={projectDraft.status} onChange={e => setProjectDrafts(v => ({ ...v, [project.id]: { ...projectDraft, status: e.target.value } }))} style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }}>
                {["ENQUIRY","INSPECTION_SCHEDULED","INSPECTED","QUOTED","AWAITING_APPROVAL","APPROVED","IN_PROGRESS","COMPLETED","CANCELLED"].map(status => <option key={status} value={status}>{status.replaceAll("_"," ")}</option>)}
              </select>
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Quotation amount (₦)
              <input type="number" min="0" step="0.01" value={projectDraft.quotationNaira} onChange={e => setProjectDrafts(v => ({ ...v, [project.id]: { ...projectDraft, quotationNaira: e.target.value } }))} placeholder="Enter project quotation" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Quotation scope / notes
              <textarea value={projectDraft.quotationNotes} onChange={e => setProjectDrafts(v => ({ ...v, [project.id]: { ...projectDraft, quotationNotes: e.target.value } }))} rows={3} maxLength={5000} placeholder="Describe scope, exclusions, materials and terms" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Inspection date &amp; time
              <input type="datetime-local" value={projectDraft.inspectionAt} onChange={e => setProjectDrafts(v => ({ ...v, [project.id]: { ...projectDraft, inspectionAt: e.target.value } }))} style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <button type="button" disabled={busy === project.id} onClick={() => saveProjectDetails(project)} style={{ justifySelf: "start", border: 0, background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 7, fontWeight: 700 }}>{busy === project.id ? "Saving…" : "Save project details"}</button>
          </section>
          <section style={{ display: "grid", gap: 8 }}>
            <strong>Record project progress</strong>
            <input value={draft.title} onChange={e => setDrafts(v => ({ ...v, [project.id]: { ...draft, title: e.target.value } }))} placeholder="Update title (e.g. Site inspection completed)" maxLength={160} style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            <textarea value={draft.details} onChange={e => setDrafts(v => ({ ...v, [project.id]: { ...draft, details: e.target.value } }))} placeholder="Describe the work completed, next steps or project progress" maxLength={5000} rows={3} style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}><input type="checkbox" checked={draft.visible} onChange={e => setDrafts(v => ({ ...v, [project.id]: { ...draft, visible: e.target.checked } }))} /> Customer can see this progress update</label>
            <button type="button" disabled={busy === project.id} onClick={() => saveUpdate(project)} style={{ justifySelf: "start", border: 0, background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 7, fontWeight: 700 }}>{busy === project.id ? "Saving…" : "Save progress update"}</button>
          </section>
          <section style={{ display: "grid", gap: 9, borderTop: "1px solid #e5e5e5", paddingTop: 12 }}>
            <strong>Project milestones &amp; schedule</strong>
            <p style={{ color: "#666", fontSize: 12, margin: 0 }}>Break the project into planned stages. These milestones are internal administration records and are not automatically published to customers.</p>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Milestone title
              <input value={milestoneDraft.title} maxLength={180} onChange={e => setMilestoneDrafts(v => ({ ...v, [project.id]: { ...milestoneDraft, title: e.target.value } }))} placeholder="e.g. Foundation, roofing, electrical installation" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Description / deliverable
              <textarea value={milestoneDraft.description} maxLength={5000} rows={2} onChange={e => setMilestoneDrafts(v => ({ ...v, [project.id]: { ...milestoneDraft, description: e.target.value } }))} placeholder="Describe the work expected at this stage" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Planned start
                <input type="date" value={milestoneDraft.plannedStartAt} onChange={e => setMilestoneDrafts(v => ({ ...v, [project.id]: { ...milestoneDraft, plannedStartAt: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Planned finish
                <input type="date" value={milestoneDraft.plannedEndAt} onChange={e => setMilestoneDrafts(v => ({ ...v, [project.id]: { ...milestoneDraft, plannedEndAt: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
              </label>
            </div>
            <button type="button" disabled={busy === project.id} onClick={() => createMilestone(project)} style={{ justifySelf: "start", border: 0, background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 7, fontWeight: 700 }}>Add milestone</button>
            {projectMilestones.map(milestone => {
              const edit = milestoneEdits[milestone.id] || {
                title: milestone.title, description: milestone.description || "", status: milestone.status,
                plannedStartAt: milestone.plannedStartAt ? new Date(milestone.plannedStartAt).toISOString().slice(0,10) : "",
                plannedEndAt: milestone.plannedEndAt ? new Date(milestone.plannedEndAt).toISOString().slice(0,10) : ""
              };
              return <div key={milestone.id} style={{ border: "1px solid #e3e3df", borderRadius: 9, padding: 10, display: "grid", gap: 7 }}>
                <strong style={{ fontSize: 13 }}>{milestone.title}</strong>
                <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Milestone status
                  <select value={edit.status} onChange={e => setMilestoneEdits(v => ({ ...v, [milestone.id]: { ...edit, status: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }}>
                    {["PLANNED","IN_PROGRESS","COMPLETED","ON_HOLD","CANCELLED"].map(status => <option key={status} value={status}>{status.replaceAll("_"," ")}</option>)}
                  </select>
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Title
                  <input value={edit.title} maxLength={180} onChange={e => setMilestoneEdits(v => ({ ...v, [milestone.id]: { ...edit, title: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
                </label>
                <textarea value={edit.description} maxLength={5000} rows={2} onChange={e => setMilestoneEdits(v => ({ ...v, [milestone.id]: { ...edit, description: e.target.value } }))} placeholder="Deliverable details" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
                  <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Start<input type="date" value={edit.plannedStartAt} onChange={e => setMilestoneEdits(v => ({ ...v, [milestone.id]: { ...edit, plannedStartAt: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} /></label>
                  <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Finish<input type="date" value={edit.plannedEndAt} onChange={e => setMilestoneEdits(v => ({ ...v, [milestone.id]: { ...edit, plannedEndAt: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} /></label>
                </div>
                <button type="button" disabled={busy === project.id} onClick={() => updateMilestone(project, milestone)} style={{ justifySelf: "start", border: "1px solid #bbb", background: "#f7f7f5", padding: "9px 12px", borderRadius: 7, fontWeight: 650 }}>Save milestone</button>
              </div>;
            })}
            {!projectMilestones.length && <p style={{ color: "#777", fontSize: 12 }}>No milestones have been planned for this project.</p>}
          </section>
          <section style={{ display: "grid", gap: 9, borderTop: "1px solid #e5e5e5", paddingTop: 12 }}>
            <strong>Bill of Quantities (BOQ)</strong>
            <p style={{ color: "#666", fontSize: 12, margin: 0 }}>Prepare an itemised estimate of construction materials, labour and work items. Quantities allow up to three decimal places; prices are in naira.</p>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: "#666" }}>{boq ? "Revision " + boq.revision + " · " + boq.status.replaceAll("_"," ") : "No bill prepared yet"}</span>
              <strong style={{ fontSize: 18 }}>₦{(Number(boq?.totalKobo || "0") / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            </div>
            {boq?.status === "DRAFT" || !boq ? <>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Item code (optional)
                <input value={boqDraft.itemCode} maxLength={80} onChange={e => setBoqDrafts(v => ({ ...v, [project.id]: { ...boqDraft, itemCode: e.target.value } }))} placeholder="e.g. MAT-001" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Material / work description
                <input value={boqDraft.description} maxLength={240} onChange={e => setBoqDrafts(v => ({ ...v, [project.id]: { ...boqDraft, description: e.target.value } }))} placeholder="e.g. 50kg cement, reinforcement bars, mason labour" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
                <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Unit
                  <input value={boqDraft.unit} maxLength={40} onChange={e => setBoqDrafts(v => ({ ...v, [project.id]: { ...boqDraft, unit: e.target.value } }))} placeholder="bag, piece, m³, day" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Quantity
                  <input type="number" min="0.001" step="0.001" value={boqDraft.quantity} onChange={e => setBoqDrafts(v => ({ ...v, [project.id]: { ...boqDraft, quantity: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
                </label>
              </div>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Unit rate (₦)
                <input type="number" min="0" step="0.01" value={boqDraft.unitRateNaira} onChange={e => setBoqDrafts(v => ({ ...v, [project.id]: { ...boqDraft, unitRateNaira: e.target.value } }))} placeholder="Cost per unit" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
              </label>
              <textarea value={boqDraft.notes} maxLength={2000} rows={2} onChange={e => setBoqDrafts(v => ({ ...v, [project.id]: { ...boqDraft, notes: e.target.value } }))} placeholder="Optional item notes / specification" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
              <button type="button" disabled={busy === project.id} onClick={() => addBoqItem(project)} style={{ justifySelf: "start", border: 0, background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 7, fontWeight: 700 }}>Add BOQ item</button>
            </> : <p style={{ fontSize: 12, color: "#666" }}>This bill is locked for editing while submitted, approved or rejected. A future revision workflow is required to change a locked bill.</p>}
            {items.map(item => {
              const edit = boqEdits[item.id] || { itemCode: item.itemCode || "", description: item.description, unit: item.unit, quantity: (item.quantityMilli / 1000).toString(), unitRateNaira: (Number(item.unitRateKobo) / 100).toFixed(2), notes: item.notes || "" };
              return <div key={item.id} style={{ border: "1px solid #e3e3df", borderRadius: 9, padding: 10, display: "grid", gap: 7 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><strong style={{ fontSize: 13 }}>{item.description}</strong><strong style={{ fontSize: 13 }}>₦{(Number(item.lineTotalKobo) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
                <span style={{ color: "#777", fontSize: 12 }}>{item.quantityMilli / 1000} {item.unit} × ₦{(Number(item.unitRateKobo) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {item.itemCode ? "· " + item.itemCode : ""}</span>
                {boq?.status === "DRAFT" && <>
                  <input value={edit.description} maxLength={240} aria-label="Item description" onChange={e => setBoqEdits(v => ({ ...v, [item.id]: { ...edit, description: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7 }} />
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
                    <input value={edit.unit} maxLength={40} aria-label="Unit" onChange={e => setBoqEdits(v => ({ ...v, [item.id]: { ...edit, unit: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
                    <input type="number" min="0.001" step="0.001" value={edit.quantity} aria-label="Quantity" onChange={e => setBoqEdits(v => ({ ...v, [item.id]: { ...edit, quantity: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
                    <input type="number" min="0" step="0.01" value={edit.unitRateNaira} aria-label="Unit rate in naira" onChange={e => setBoqEdits(v => ({ ...v, [item.id]: { ...edit, unitRateNaira: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
                    <input value={edit.itemCode} maxLength={80} aria-label="Item code" onChange={e => setBoqEdits(v => ({ ...v, [item.id]: { ...edit, itemCode: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
                  </div>
                  <textarea value={edit.notes} maxLength={2000} rows={2} aria-label="Item notes" onChange={e => setBoqEdits(v => ({ ...v, [item.id]: { ...edit, notes: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7 }} />
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="button" disabled={busy === project.id} onClick={() => updateBoqItem(project, item)} style={{ border: "1px solid #bbb", background: "#f7f7f5", padding: "8px 11px", borderRadius: 7 }}>Save item</button>
                    <button type="button" disabled={busy === project.id} onClick={() => deleteBoqItem(project, item)} style={{ border: "1px solid #d99", color: "#a22", background: "#fff", padding: "8px 11px", borderRadius: 7 }}>Remove</button>
                  </div>
                </>}
              </div>;
            })}
            {boq && boq.status === "DRAFT" && <button type="button" disabled={busy === project.id || !items.length} onClick={() => changeBoqStatus(project, "SUBMITTED")} style={{ justifySelf: "start", border: 0, background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 7, fontWeight: 700 }}>Submit BOQ for approval</button>}
            {boq && boq.status === "SUBMITTED" && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" disabled={busy === project.id} onClick={() => changeBoqStatus(project, "APPROVED")} style={{ border: 0, background: "#176b3a", color: "#fff", padding: "9px 12px", borderRadius: 7 }}>Approve BOQ</button>
              <button type="button" disabled={busy === project.id} onClick={() => changeBoqStatus(project, "REJECTED")} style={{ border: "1px solid #d99", color: "#a22", background: "#fff", padding: "9px 12px", borderRadius: 7 }}>Reject BOQ</button>
            </div>}
            {boq && boq.status === "REJECTED" && <button type="button" disabled={busy === project.id} onClick={() => changeBoqStatus(project, "DRAFT")} style={{ justifySelf: "start", border: "1px solid #bbb", background: "#f7f7f5", padding: "9px 12px", borderRadius: 7 }}>Return rejected BOQ to draft</button>}
            {!items.length && <p style={{ color: "#777", fontSize: 12 }}>No BOQ items added yet.</p>}
          </section>
          <section style={{ display: "grid", gap: 9, borderTop: "1px solid #e5e5e5", paddingTop: 12 }}>
            <strong>Supplier quotations &amp; price comparison</strong>
            <p style={{ color: "#666", fontSize: 12, margin: 0 }}>Record competing supplier prices against BOQ items or other project requirements. Comparing quotations does not create a purchase order or record money spent.</p>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Link to BOQ item (optional)
              <select value={quoteDraft.billItemId} onChange={e => { const item = items.find(x => x.id === e.target.value); setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, billItemId: e.target.value, description: item?.description || quoteDraft.description, unit: item?.unit || quoteDraft.unit, quantity: item ? String(item.quantityMilli / 1000) : quoteDraft.quantity } })); }} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }}>
                <option value="">General project quotation</option>
                {items.map(item => <option key={item.id} value={item.id}>{item.description}</option>)}
              </select>
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Supplier name
              <input value={quoteDraft.supplierName} maxLength={180} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, supplierName: e.target.value } }))} placeholder="Supplier / company name" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Supplier phone (optional)
                <input value={quoteDraft.supplierPhone} maxLength={40} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, supplierPhone: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Quote reference (optional)
                <input value={quoteDraft.quoteReference} maxLength={120} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, quoteReference: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
              </label>
            </div>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Quoted item / work
              <input value={quoteDraft.description} maxLength={240} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, description: e.target.value } }))} placeholder="Item or scope being quoted" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Unit
                <input value={quoteDraft.unit} maxLength={40} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, unit: e.target.value } }))} placeholder="bag, piece, m³" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Quantity
                <input type="number" min="0.001" step="0.001" value={quoteDraft.quantity} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, quantity: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
              </label>
            </div>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Quoted unit rate (₦)
              <input type="number" min="0" step="0.01" value={quoteDraft.unitRateNaira} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, unitRateNaira: e.target.value } }))} placeholder="Supplier's unit price" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Date quoted
                <input type="datetime-local" value={quoteDraft.quotedAt} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, quotedAt: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Valid until (optional)
                <input type="date" value={quoteDraft.validUntil} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, validUntil: e.target.value } }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} />
              </label>
            </div>
            <textarea value={quoteDraft.notes} maxLength={3000} rows={2} onChange={e => setQuoteDrafts(v => ({ ...v, [project.id]: { ...quoteDraft, notes: e.target.value } }))} placeholder="Delivery terms, brand/specification, payment terms and other notes" style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
            <button type="button" disabled={busy === project.id} onClick={() => addSupplierQuote(project)} style={{ justifySelf: "start", border: 0, background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 7, fontWeight: 700 }}>Record supplier quotation</button>
            <div style={{ display: "grid", gap: 8 }}>
              {quotes.map(quote => <div key={quote.id} style={{ border: "1px solid #e3e3df", borderRadius: 8, padding: 10, display: "grid", gap: 5 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><strong>{quote.supplierName}</strong><strong>₦{(Number(quote.totalKobo) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
                <span style={{ fontSize: 12, color: "#666" }}>{quote.billItemDescription || quote.description} · {quote.quantityMilli / 1000} {quote.unit} × ₦{(Number(quote.unitRateKobo) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span style={{ fontSize: 11, color: "#777" }}>{quote.quoteReference ? "Ref: " + quote.quoteReference + " · " : ""}{quote.supplierPhone || "No phone"} · {quote.validUntil ? "Valid until " + new Date(quote.validUntil).toLocaleDateString("en-NG") : "No expiry recorded"} · {quote.status.replaceAll("_"," ")}</span>
                {quote.notes && <span style={{ fontSize: 12 }}>{quote.notes}</span>}
                <select value={quote.status} onChange={e => updateSupplierQuote(quote, project.id, e.target.value)} disabled={busy === project.id} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7 }}>
                  {["RECEIVED","UNDER_REVIEW","SELECTED","NOT_SELECTED","EXPIRED"].map(status => <option key={status} value={status}>{status.replaceAll("_"," ")}</option>)}
                </select>
                {quote.status === "SELECTED" && <label style={{ display: "flex", gap: 7, alignItems: "center", fontSize: 12 }}>
                  <input type="checkbox" checked={selectedQuotes.includes(quote.id)} onChange={e => setSelectedQuoteIds(v => ({ ...v, [project.id]: e.target.checked ? [...(v[project.id] || []), quote.id] : (v[project.id] || []).filter(id => id !== quote.id) }))} />
                  Include in purchase order
                </label>}
              </div>)}
              {!quotes.length && <p style={{ color: "#777", fontSize: 12 }}>No supplier quotations recorded for this project yet.</p>}
              {selectedQuotes.length > 0 && <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 10, display: "grid", gap: 8 }}>
                <strong style={{ fontSize: 13 }}>Create purchase order from selected quotations</strong>
                <span style={{ fontSize: 12, color: "#666" }}>{selectedQuotes.length} quotation(s) selected. All must belong to the same supplier and project.</span>
                <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Expected delivery date (optional)
                  <input type="date" value={poExpectedDates[project.id] || ""} onChange={e => setPoExpectedDates(v => ({ ...v, [project.id]: e.target.value }))} style={{ padding: 9, border: "1px solid #ccc", borderRadius: 7 }} />
                </label>
                {selectedQuoteRecords.length > 0 && <span style={{ fontSize: 12 }}>Supplier: {selectedQuoteRecords[0].supplierName} · Estimate: ₦{(selectedQuoteRecords.reduce((sum,q) => sum + Number(q.totalKobo),0)/100).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2})}</span>}
                <button type="button" disabled={busy === project.id} onClick={() => createPurchaseOrder(project)} style={{ justifySelf: "start", background: "#171717", color: "#fff", border: 0, borderRadius: 7, padding: "9px 12px" }}>Create draft purchase order</button>
              </div>}
            </div>
            <div style={{ borderTop: "1px solid #eee", paddingTop: 10, display: "grid", gap: 8 }}>
              <strong style={{ fontSize: 13 }}>Purchase orders</strong>
              {orders.map(order => <div key={order.id} style={{ border: "1px solid #e3e3df", borderRadius: 8, padding: 10, display: "grid", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><strong>{order.purchaseOrderNumber}</strong><strong>₦{(Number(order.totalKobo)/100).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2})}</strong></div>
                <span style={{ fontSize: 12, color: "#666" }}>{order.supplierName} · {order.status.replaceAll("_"," ")} · {order.items.length} line(s)</span>
                {order.expectedAt && <span style={{ fontSize: 12, color: "#666" }}>Expected delivery: {new Date(order.expectedAt).toLocaleDateString("en-NG")}</span>}
                {order.items.map(item => <span key={item.id} style={{ fontSize: 12 }}>{item.description} — {item.receivedQuantityMilli/1000} / {item.quantityMilli/1000} {item.unit} received · {item.acceptedQuantityMilli/1000} accepted</span>)}
                {["SENT","PARTIALLY_RECEIVED","RECEIVED"].includes(order.status) && (() => {
                  const draft = returnDrafts[order.id] || { reason: "", quantities: {} };
                  const eligible = order.items.filter(item => item.receivedQuantityMilli > item.acceptedQuantityMilli);
                  return eligible.length ? <div style={{ border: "1px solid #e7d4d4", borderRadius: 8, padding: 10, display: "grid", gap: 7 }}>
                    <strong style={{ fontSize: 13 }}>Return unaccepted materials to supplier</strong>
                    <span style={{ fontSize: 11, color: "#777" }}>Only delivered quantities not marked accepted can be returned. Existing open returns are checked by the server.</span>
                    {eligible.map(item => <label key={item.id} style={{ display: "grid", gap: 3, fontSize: 11 }}>{item.description} · unaccepted: {(item.receivedQuantityMilli-item.acceptedQuantityMilli)/1000} {item.unit}
                      <input type="number" min="0.001" step="0.001" value={draft.quantities[item.id] || ""} onChange={e => setReturnDrafts(v => ({ ...v, [order.id]: { ...draft, quantities: { ...draft.quantities, [item.id]: e.target.value } } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7 }} />
                    </label>)}
                    <textarea value={draft.reason} maxLength={1000} rows={2} onChange={e => setReturnDrafts(v => ({ ...v, [order.id]: { ...draft, reason: e.target.value } }))} placeholder="Reason for return (damage, wrong material, quality issue...)" style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7 }} />
                    <button type="button" disabled={busy === project.id} onClick={() => createSupplierReturn(project, order)} style={{ justifySelf: "start", border: 0, borderRadius: 7, background: "#7a2424", color: "#fff", padding: "8px 10px" }}>Create supplier return</button>
                  </div> : null;
                })()}
                {(supplierReturns[project.id] || []).filter(item => item.purchaseOrderId === order.id).map(item => <div key={item.id} style={{ border: "1px solid #e7d4d4", borderRadius: 8, padding: 9, display: "grid", gap: 5 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><strong style={{ fontSize: 12 }}>{item.returnReference}</strong><strong style={{ fontSize: 11 }}>{item.status.replaceAll("_"," ")}</strong></div>
                  <span style={{ fontSize: 11, color: "#666" }}>{item.reason}</span>
                  {item.items.map(line => <span key={line.id} style={{ fontSize: 11 }}>{line.description}: {line.quantityMilli/1000} {line.unit}</span>)}
                  {item.resolution && <span style={{ fontSize: 11 }}>Resolution: {item.resolution}</span>}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {item.status === "DRAFT" && <button type="button" disabled={busy === project.id} onClick={() => updateSupplierReturn(project,item,"SENT")} style={{ padding: "7px 9px" }}>Mark sent</button>}
                    {item.status === "SENT" && <button type="button" disabled={busy === project.id} onClick={() => updateSupplierReturn(project,item,"ACKNOWLEDGED")} style={{ padding: "7px 9px" }}>Supplier acknowledged</button>}
                    {item.status === "ACKNOWLEDGED" && <><button type="button" disabled={busy === project.id} onClick={() => updateSupplierReturn(project,item,"REPLACEMENT_PENDING")} style={{ padding: "7px 9px" }}>Replacement pending</button><button type="button" disabled={busy === project.id} onClick={() => updateSupplierReturn(project,item,"CREDIT_PENDING")} style={{ padding: "7px 9px" }}>Credit pending</button><button type="button" disabled={busy === project.id} onClick={() => updateSupplierReturn(project,item,"CLOSED")} style={{ padding: "7px 9px" }}>Close return</button></>}
                    {["REPLACEMENT_PENDING","CREDIT_PENDING"].includes(item.status) && <button type="button" disabled={busy === project.id} onClick={() => updateSupplierReturn(project,item,"CLOSED")} style={{ padding: "7px 9px" }}>Resolve and close</button>}
                  </div>
                </div>)}
                {["SENT","PARTIALLY_RECEIVED"].includes(order.status) && (() => {
                  const receipt = receiptDrafts[order.id] || { receiptReference: "", deliveryNoteNumber: "", receivedAt: new Date().toISOString().slice(0,16), notes: "", quantities: {}, acceptedQuantities: {}, conditions: {}, lineNotes: {} };
                  return <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 10, display: "grid", gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>Record goods received</strong>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 8 }}>
                      <label style={{ display: "grid", gap: 4, fontSize: 11 }}>Receipt reference<input value={receipt.receiptReference} maxLength={120} onChange={e => setReceiptDrafts(v => ({ ...v, [order.id]: { ...receipt, receiptReference: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} /></label>
                      <label style={{ display: "grid", gap: 4, fontSize: 11 }}>Delivery note no.<input value={receipt.deliveryNoteNumber} maxLength={120} onChange={e => setReceiptDrafts(v => ({ ...v, [order.id]: { ...receipt, deliveryNoteNumber: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} /></label>
                    </div>
                    <label style={{ display: "grid", gap: 4, fontSize: 11 }}>Date received<input type="datetime-local" value={receipt.receivedAt} onChange={e => setReceiptDrafts(v => ({ ...v, [order.id]: { ...receipt, receivedAt: e.target.value } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7 }} /></label>
                    {order.items.filter(item => item.receivedQuantityMilli < item.quantityMilli).map(item => <div key={item.id} style={{ borderTop: "1px solid #eee", paddingTop: 7, display: "grid", gap: 5 }}>
                      <strong style={{ fontSize: 12 }}>{item.description}</strong>
                      <span style={{ color: "#666", fontSize: 11 }}>Remaining: {(item.quantityMilli-item.receivedQuantityMilli)/1000} {item.unit}</span>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 7 }}>
                        <label style={{ display: "grid", gap: 3, fontSize: 11 }}>Quantity received<input type="number" min="0.001" step="0.001" value={receipt.quantities[item.id] || ""} onChange={e => setReceiptDrafts(v => ({ ...v, [order.id]: { ...receipt, quantities: { ...receipt.quantities, [item.id]: e.target.value } } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} /></label>
                        <label style={{ display: "grid", gap: 3, fontSize: 11 }}>Quantity accepted<input type="number" min="0" step="0.001" value={receipt.acceptedQuantities[item.id] || ""} onChange={e => setReceiptDrafts(v => ({ ...v, [order.id]: { ...receipt, acceptedQuantities: { ...receipt.acceptedQuantities, [item.id]: e.target.value } } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }} /></label>
                        <label style={{ display: "grid", gap: 3, fontSize: 11 }}>Condition<select value={receipt.conditions[item.id] || "GOOD"} onChange={e => setReceiptDrafts(v => ({ ...v, [order.id]: { ...receipt, conditions: { ...receipt.conditions, [item.id]: e.target.value } } }))} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7, minWidth: 0 }}>{["GOOD","DAMAGED","SHORT","REJECTED"].map(v => <option key={v} value={v}>{v}</option>)}</select></label>
                      </div>
                    </div>)}
                    <textarea value={receipt.notes} maxLength={3000} rows={2} onChange={e => setReceiptDrafts(v => ({ ...v, [order.id]: { ...receipt, notes: e.target.value } }))} placeholder="Delivery observations / notes" style={{ padding: 8, border: "1px solid #ccc", borderRadius: 7 }} />
                    <button type="button" disabled={busy === project.id} onClick={() => recordGoodsReceipt(project, order)} style={{ justifySelf: "start", background: "#171717", color: "#fff", border: 0, borderRadius: 7, padding: "9px 12px" }}>Save goods receipt</button>
                  </div>;
                })()}
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  {order.status === "DRAFT" && <button type="button" disabled={busy === project.id} onClick={() => updatePurchaseOrder(project, order, "APPROVED")} style={{ border: 0, borderRadius: 7, background: "#176b3a", color: "#fff", padding: "8px 10px" }}>Approve</button>}
                  {order.status === "APPROVED" && <button type="button" disabled={busy === project.id} onClick={() => updatePurchaseOrder(project, order, "SENT")} style={{ border: 0, borderRadius: 7, background: "#171717", color: "#fff", padding: "8px 10px" }}>Mark sent to supplier</button>}
                  {["DRAFT","APPROVED"].includes(order.status) && <button type="button" disabled={busy === project.id} onClick={() => updatePurchaseOrder(project, order, "CANCELLED")} style={{ border: "1px solid #d99", borderRadius: 7, color: "#a22", background: "#fff", padding: "8px 10px" }}>Cancel</button>}
                </div>
              </div>)}
              {!orders.length && <p style={{ color: "#777", fontSize: 12 }}>No purchase orders created for this project yet.</p>}
              {(goodsReceipts[project.id] || []).length > 0 && <div style={{ borderTop: "1px solid #eee", paddingTop: 8, display: "grid", gap: 7 }}>
                <strong style={{ fontSize: 12 }}>Goods receipt history</strong>
                {(goodsReceipts[project.id] || []).map(receipt => <div key={receipt.id} style={{ border: "1px solid #eee", borderRadius: 7, padding: 8 }}>
                  <strong style={{ fontSize: 12 }}>{receipt.receiptReference || receipt.deliveryNoteNumber || "Goods receipt"}</strong>
                  <span style={{ display: "block", fontSize: 11, color: "#777" }}>{new Date(receipt.receivedAt).toLocaleString("en-NG")} · Recorded by {receipt.receivedByEmail}</span>
                  {receipt.items.map(line => <span key={line.id} style={{ display: "block", fontSize: 11 }}>{line.quantityMilli/1000} received · {line.condition.replaceAll("_"," ")}</span>)}
                  {receipt.notes && <span style={{ fontSize: 11 }}>{receipt.notes}</span>}
                </div>)}
              </div>}
            </div>
          </section>
          <section style={{ display: "grid", gap: 8, borderTop: "1px solid #e5e5e5", paddingTop: 12 }}>
            <strong>Project costs &amp; supplier records</strong>
            <p style={{ color: "#666", fontSize: 12, margin: 0 }}>Record materials, labour and other project costs against this project. These are recorded costs, not a final profit calculation.</p>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Cost category
              <select value={costDraft.entryType} onChange={e => setCostDrafts(v => ({ ...v, [project.id]: { ...costDraft, entryType: e.target.value } }))} style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }}>
                <option value="DIRECT_COST">Direct project cost (materials / labour)</option>
                <option value="SUPPLIER_PAYMENT">Supplier payment</option>
                <option value="EXPENSE">Other project expense</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Amount (₦)
              <input type="number" min="0.01" step="0.01" value={costDraft.amountNaira} onChange={e => setCostDrafts(v => ({ ...v, [project.id]: { ...costDraft, amountNaira: e.target.value } }))} placeholder="Enter amount" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Description
              <input value={costDraft.description} maxLength={240} onChange={e => setCostDrafts(v => ({ ...v, [project.id]: { ...costDraft, description: e.target.value } }))} placeholder="e.g. Cement, wiring, carpenter labour" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Supplier / worker (optional)
              <input value={costDraft.supplierName} maxLength={160} onChange={e => setCostDrafts(v => ({ ...v, [project.id]: { ...costDraft, supplierName: e.target.value } }))} placeholder="Supplier or subcontractor name" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Receipt / reference (optional)
              <input value={costDraft.reference} maxLength={120} onChange={e => setCostDrafts(v => ({ ...v, [project.id]: { ...costDraft, reference: e.target.value } }))} placeholder="Receipt or invoice number" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12 }}>Cost date
              <input type="datetime-local" value={costDraft.occurredAt} onChange={e => setCostDrafts(v => ({ ...v, [project.id]: { ...costDraft, occurredAt: e.target.value } }))} style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            </label>
            <textarea value={costDraft.notes} maxLength={4000} onChange={e => setCostDrafts(v => ({ ...v, [project.id]: { ...costDraft, notes: e.target.value } }))} rows={2} placeholder="Additional internal notes" style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7 }} />
            <button type="button" disabled={busy === project.id} onClick={() => saveCost(project)} style={{ justifySelf: "start", border: 0, background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 7, fontWeight: 700 }}>{busy === project.id ? "Saving…" : "Record project cost"}</button>
            <div style={{ border: "1px solid #e4e4e4", borderRadius: 8, padding: 10 }}>
              <strong style={{ fontSize: 13 }}>Recorded project costs</strong>
              <div style={{ fontSize: 18, fontWeight: 750, margin: "5px 0" }}>₦{(Number(recordedCostKobo) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              {projectCosts.map(cost => <div key={cost.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderTop: "1px solid #eee", padding: "8px 0", fontSize: 12 }}>
                <div><strong>{cost.description}</strong><div style={{ color: "#777" }}>{cost.entryType.replaceAll("_"," ")} · {cost.supplierName || "No supplier"} · {new Date(cost.occurredAt).toLocaleDateString("en-NG")}</div>{cost.reference && <div style={{ color: "#777" }}>Ref: {cost.reference}</div>}</div>
                <strong style={{ whiteSpace: "nowrap" }}>₦{(Number(cost.amountKobo) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>)}
              {!projectCosts.length && <p style={{ color: "#777", fontSize: 12 }}>No costs recorded against this project yet.</p>}
            </div>
          </section>
          <section style={{ display: "grid", gap: 8 }}>
            <strong>Project drawings, reports, photos &amp; videos</strong>
            <p style={{ color: "#666", fontSize: 12, margin: 0 }}>Select multiple plans, drawings, site photos, progress videos, inspection reports and contracts. Files remain private to authorised Structural administrators.</p>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime,video/webm,application/pdf" disabled={busy === project.id} onChange={e => { upload(project, e.target.files); e.currentTarget.value = ""; }} />
            <span style={{ color: "#777", fontSize: 11 }}>Images up to 15 MB, videos up to 200 MB and PDFs up to 30 MB each.</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>{attachments.map(file => <div key={file.id} style={{ width: 130, display: "grid", gap: 4 }}>
              {file.contentType.startsWith("image/") && file.downloadUrl ? <img src={file.downloadUrl} alt={file.fileName} style={{ width: 126, height: 90, objectFit: "cover", borderRadius: 6 }} /> : <div style={{ width: 126, height: 90, display: "grid", placeItems: "center", background: "#f3f3f0", border: "1px solid #ddd", borderRadius: 6, fontSize: 12 }}>{file.category.toUpperCase()}</div>}
              {file.downloadUrl ? <a href={file.downloadUrl} target="_blank" rel="noreferrer" style={{ fontSize: 11, overflowWrap: "anywhere" }}>{file.fileName}</a> : <span style={{ fontSize: 11 }}>{file.fileName}</span>}
            </div>)}</div>
          </section>
          <section style={{ display: "grid", gap: 6 }}>
            <strong>Progress history</strong>
            {!project.updates.length && <span style={{ color: "#777", fontSize: 12 }}>No progress updates recorded yet.</span>}
            {project.updates.map(update => <div key={update.id} style={{ borderLeft: "3px solid #bbb", padding: "4px 10px", display: "grid", gap: 3 }}>
              <strong style={{ fontSize: 13 }}>{update.title} · {update.visibleToCustomer ? "Customer-visible" : "Internal only"}</strong>
              <span style={{ fontSize: 12, color: "#555" }}>{update.details}</span>
              <span style={{ fontSize: 11, color: "#888" }}>{new Date(update.createdAt).toLocaleString("en-NG")}</span>
            </div>)}
          </section>
        </div>}
      </article>;
    })}
  </div>;
}
