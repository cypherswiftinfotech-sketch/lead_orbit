import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await req.json();
    const dataUrl = typeof body?.dataUrl === "string" ? body.dataUrl.trim() : "";
    const rawFolder = typeof body?.folder === "string" ? body.folder.trim() : "lead-orbit/services";
    const folder =
      (rawFolder === "lead-orbit/categories" || rawFolder === "lead-orbit/heroes") && user.isAdmin
        ? rawFolder
        : rawFolder === "lead-orbit/kyc" || rawFolder === "lead-orbit/avatars"
          ? rawFolder
          : "lead-orbit/services";

    if (!dataUrl || !dataUrl.startsWith("data:image/")) {
      return NextResponse.json({ error: "Valid image data is required." }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      // Fallback to data URL if Cloudinary env vars are not set in this environment
      return NextResponse.json({ url: dataUrl, provider: "inline" });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const formData = new FormData();
    formData.append("file", dataUrl);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("folder", folder);
    formData.append("signature", signature);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await uploadRes.json();
    if (!uploadRes.ok || !result?.secure_url) {
      console.error("Cloudinary upload error:", result);
      return NextResponse.json(
        { error: result?.error?.message ?? "Cloudinary upload failed." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      url: result.secure_url as string,
      publicId: result.public_id as string,
      provider: "cloudinary",
    });
  } catch (err) {
    console.error("Upload route error:", err);
    return NextResponse.json({ error: "Failed to upload image." }, { status: 500 });
  }
}
