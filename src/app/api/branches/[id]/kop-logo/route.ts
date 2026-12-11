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
      select: { kopLogoUrl: true, updatedAt: true },
    });

    if (!setting || !setting.kopLogoUrl) {
      return new NextResponse("Kop Logo Not Found", { status: 404 });
    }

    return serveDataUrlImage(
      req,
      setting.kopLogoUrl,
      `kop-${setting.updatedAt.getTime()}`
    );
  } catch (err: any) {
    console.error("Error serving branch kop logo:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
