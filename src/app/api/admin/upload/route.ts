import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/security/auth";
import { verifySameOrigin } from "@/lib/security/validation";
import { getStorageAdapter } from "@/lib/storage";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "طلب غير مصرح به" }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const formData = await request.formData();
  const files = formData.getAll("files").filter((entry): entry is File => entry instanceof File);

  if (files.length === 0) {
    return NextResponse.json({ error: "يرجى اختيار صورة واحدة على الأقل" }, { status: 400 });
  }

  if (files.length > 10) {
    return NextResponse.json({ error: "الحد الأقصى 10 صور في المرة الواحدة" }, { status: 400 });
  }

  const storage = getStorageAdapter();
  const uploaded: Array<{ url: string; key: string }> = [];

  try {
    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const result = await storage.saveImage(
        {
          buffer: Buffer.from(arrayBuffer),
          mimeType: file.type,
          originalName: file.name,
        },
        "products"
      );
      uploaded.push(result);
    }
    return NextResponse.json({ files: uploaded }, { status: 201 });
  } catch (err) {
    // Roll back any already saved files in this batch if one fails
    if (uploaded.length > 0) {
      await storage.deleteByUrls(uploaded.map((f) => f.url)).catch(() => undefined);
    }
    const message = err instanceof Error ? err.message : "فشل رفع الصورة";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
