import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  const email = session?.user?.email?.toLowerCase() || "";
  const allowed = (process.env.CREATION_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase());
  if (!email || !allowed.includes(email)) return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file." }, { status: 400 });
  if (!file.type.startsWith("image/")) return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
  if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Each image must be 8 MB or smaller." }, { status: 400 });
  try {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const blob = await put(`creation-products/${crypto.randomUUID()}-${safeName}`, file, { access: "public", addRandomSuffix: false });
    return NextResponse.json({ url: blob.url });
  } catch (error) {
    console.error("Image upload failed", error);
    return NextResponse.json({ error: "Image upload failed. Check the storage configuration." }, { status: 500 });
  }
}
