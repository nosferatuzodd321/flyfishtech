import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { readImage, isValidAttachmentId } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  if (!isValidAttachmentId(filename)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  // Look up which message this attachment belongs to. Admins can see any
  // attachment; regular users only ones in their own thread.
  const db = await getDb();
  const row = await db
    .prepare("SELECT user_id FROM messages WHERE attachment_path = ?")
    .get<{ user_id: number }>(filename);

  if (!row) return new NextResponse("Not found", { status: 404 });
  if (!user.is_admin && row.user_id !== user.id) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const file = await readImage(filename);
  if (!file) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(file.buffer as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": file.mime,
      // Auth-gated; don't allow shared caches.
      "Cache-Control": "private, max-age=300",
    },
  });
}
