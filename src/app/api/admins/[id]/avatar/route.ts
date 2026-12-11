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
    const user = await prisma.user.findUnique({
      where: { id },
      select: { avatarUrl: true, updatedAt: true },
    });

    if (!user || !user.avatarUrl) {
      return new NextResponse("Avatar Not Found", { status: 404 });
    }

    return serveDataUrlImage(req, user.avatarUrl, String(user.updatedAt.getTime()));
  } catch (err: any) {
    console.error("Error serving admin avatar:", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
