import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-guard";
import { serveDataUrlImage } from "@/lib/http-cache";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const setting = await prisma.branchSetting.findUnique({
      where: { branchId: id },
      select: { signatureUrl: true, updatedAt: true },
    });

    if (!setting || !setting.signatureUrl) {
      return new NextResponse("Signature Not Found", { status: 404 });
    }

    return serveDataUrlImage(
      req,
      setting.signatureUrl,
      String(setting.updatedAt.getTime())
    );
  } catch (err: any) {
    console.error("Error serving branch signature:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
