type CustomerEmailInput = { to?: string | null; subject: string; heading: string; message: string; details?: string[] };

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export async function sendCustomerEmail(input: CustomerEmailInput): Promise<boolean> {
  const to = (input.to || "").trim().toLowerCase();
  const apiKey = process.env.RESEND_API_KEY;
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !apiKey) return false;
  const details = (input.details || []).map((line) => `<li style="margin:8px 0;color:#383838">${escapeHtml(line)}</li>`).join("");
  const html = `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222"><div style="background:#171717;color:#fff;padding:22px 26px;font-size:16px;letter-spacing:1px">YOU &amp; I GROUP OF COMPANIES</div><div style="padding:28px 26px;border:1px solid #e8e2d8"><h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(input.heading)}</h1><p style="line-height:1.7;color:#444">${escapeHtml(input.message)}</p>${details ? `<ul style="padding-left:20px;line-height:1.6">${details}</ul>` : ""}<p style="margin-top:26px;color:#777;font-size:12px">This is an automated update from You &amp; I Group of Companies.</p></div></div>`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "You & I Group <orders@notify.youandicreation.site>", to: [to], subject: input.subject, html })
    });
    if (!response.ok) console.error("Customer email provider returned", response.status, await response.text());
    return response.ok;
  } catch (error) {
    console.error("Customer email send failed", error);
    return false;
  }
}
