import { NextResponse } from "next/server";
import { requireStaff, UnauthorizedError } from "@/lib/actions/admin-auth";
import { generateAllQrZip } from "@/lib/qr-codes";

export async function GET() {
  try {
    await requireStaff();
  } catch (err) {
    if (err instanceof UnauthorizedError) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
    throw err;
  }

  const zip = await generateAllQrZip();
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="piccolo-table-qr-codes.zip"',
    },
  });
}
