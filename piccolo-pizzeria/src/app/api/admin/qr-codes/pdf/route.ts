import { NextResponse } from "next/server";
import { requireStaff, UnauthorizedError } from "@/lib/actions/admin-auth";
import { generateQrPdf } from "@/lib/qr-codes";

export async function GET() {
  try {
    await requireStaff();
  } catch (err) {
    if (err instanceof UnauthorizedError) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
    throw err;
  }

  const pdf = await generateQrPdf();
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="piccolo-table-qr-codes.pdf"',
    },
  });
}
