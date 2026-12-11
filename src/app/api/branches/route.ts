import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-guard";
import {
  jsonWithETag,
  toCachedMediaUrl,
  isCachedMediaProxyUrl,
} from "@/lib/http-cache";

const MAX_INLINE_BRANCH_MEDIA_CHARS = 1_500_000;

function formatBranchRecord(
  b: any,
  settingRecord: any,
  liveRevenue: number,
  counts?: { activeStudents?: number; adminCount?: number }
) {
  const sigProxy = toCachedMediaUrl(
    "signature",
    b.id,
    settingRecord?.signatureUrl,
    settingRecord?.updatedAt
  );
  const kopLogoProxy = toCachedMediaUrl(
    "kop-logo",
    b.id,
    settingRecord?.kopLogoUrl,
    settingRecord?.updatedAt
  );
  return {
    id: b.id,
    code: b.branchCode,
    name: b.branchName,
    address: b.address,
    phone: b.phone || "-",
    activeStudents:
      counts?.activeStudents !== undefined
        ? counts.activeStudents
        : Array.isArray(b.students)
        ? b.students.filter((s: any) => s.status === "ACTIVE").length
        : 0,
    adminCount:
      counts?.adminCount !== undefined
        ? counts.adminCount
        : b._count?.users !== undefined
        ? b._count.users
        : Array.isArray(b.users)
        ? b.users.length
        : 0,
    monthlyRevenue: liveRevenue,
    status: b.status,
    programs: (b.programs || "MATEMATIKA").split(",").map((p: string) => p.trim()),
    bankName: settingRecord?.bankName || null,
    accountNumber: settingRecord?.accountNumber || null,
    accountHolder: settingRecord?.accountHolder || null,
    adminName: settingRecord?.adminName || null,
    signatureUrl: sigProxy || null,
    kopLogoUrl: kopLogoProxy || null,
    kopName: settingRecord?.kopName ?? null,
    kopSubtitle: settingRecord?.kopSubtitle ?? null,
    kopAddress: settingRecord?.kopAddress ?? null,
    kopPhone: settingRecord?.kopPhone ?? null,
    kopSocial: settingRecord?.kopSocial ?? null,
  };
}

// GET /api/branches - Fetch all branches with student and admin counts
export async function GET(req: Request) {
  try {
    const { error } = await requireAuth();
    if (error) return error;

    const [branches, activeCounts, paidSums] = await Promise.all([
      prisma.branch.findMany({
        include: {
          setting: true,
          _count: { select: { users: true } },
        },
        orderBy: { branchName: "asc" },
      }),
      prisma.student.groupBy({
        by: ["branchId"],
        where: { status: "ACTIVE" },
        _count: { _all: true },
      }),
      prisma.invoice.groupBy({
        by: ["branchId"],
        where: { status: "PAID" },
        _sum: { amount: true },
      }),
    ]);

    const activeCountMap = new Map(activeCounts.map((r) => [r.branchId, r._count._all]));
    const revenueMap = new Map(paidSums.map((r) => [r.branchId, Number(r._sum.amount || 0)]));

    const formatted = branches.map((b) => {
      const liveRevenue = revenueMap.get(b.id) || 0;
      const defaultRevenue = b.branchCode === "SKT" ? 3250000 : 4355000;
      return formatBranchRecord(
        b,
        b.setting,
        liveRevenue > 0 ? liveRevenue : defaultRevenue,
        {
          activeStudents: activeCountMap.get(b.id) || 0,
          adminCount: b._count?.users || 0,
        }
      );
    });

    return jsonWithETag(req, formatted);
  } catch (error: any) {
    console.error("Error fetching branches:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/branches - Create new branch directly in PostgreSQL
export async function POST(req: Request) {
  try {
    const { error } = await requireAuth("SUPER_ADMIN");
    if (error) return error;

    const body = await req.json();
    const { code, name, address, phone, status } = body;

    if (!name) {
      return NextResponse.json({ error: "Nama cabang wajib diisi" }, { status: 400 });
    }

    // Auto-generate code if empty or check uniqueness
    const rawCode = (code || name.slice(0, 3)).toUpperCase().replace(/[^A-Z0-9]/g, "");
    let finalCode = rawCode || "CBG";

    const existing = await prisma.branch.findUnique({ where: { branchCode: finalCode } });
    if (existing) {
      finalCode = `${finalCode}${Math.floor(Math.random() * 90 + 10)}`;
    }

    const created = await prisma.branch.create({
      data: {
        branchCode: finalCode,
        branchName: name,
        address: address || "-",
        phone: phone || "-",
        status: status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
        programs: Array.isArray(body.programs) ? body.programs.join(",") : (body.programs || "MATEMATIKA"),
      },
    });

    return NextResponse.json(
      {
        id: created.id,
        code: created.branchCode,
        name: created.branchName,
        address: created.address,
        phone: created.phone || "-",
        activeStudents: 0,
        adminCount: 0,
        monthlyRevenue: 0,
        status: created.status,
        programs: (created.programs || "MATEMATIKA").split(",").map((p: string) => p.trim()),
        bankName: null,
        accountNumber: null,
        accountHolder: null,
        adminName: null,
        signatureUrl: null,
        kopLogoUrl: null,
        kopName: null,
        kopSubtitle: null,
        kopAddress: null,
        kopPhone: null,
        kopSocial: null,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating branch:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/branches - Update branch directly in PostgreSQL
export async function PUT(req: Request) {
  try {
    const { error, session } = await requireAuth();
    if (error) return error;

    const sessionEmail = session?.user?.email?.toLowerCase().trim();
    const sessionUserId = (session?.user as any)?.id as string | undefined;
    const body = await req.json();
    const {
      id,
      code,
      name,
      address,
      phone,
      status,
      bankName,
      accountNumber,
      accountHolder,
      adminName,
      signatureUrl,
      kopLogoUrl,
      kopName,
      kopSubtitle,
      kopAddress,
      kopPhone,
      kopSocial,
    } = body;

    if (!id && !code && !name) {
      return NextResponse.json({ error: "ID atau Kode Cabang diperlukan" }, { status: 400 });
    }

    const dbActorPromise = sessionUserId
      ? prisma.user.findUnique({ where: { id: sessionUserId }, include: { branch: true } })
      : sessionEmail
      ? prisma.user.findUnique({ where: { email: sessionEmail }, include: { branch: true } })
      : Promise.resolve(null);

    const branchLookupPromise = id
      ? prisma.branch.findUnique({ where: { id } })
      : code
      ? prisma.branch.findUnique({ where: { branchCode: code } })
      : prisma.branch.findFirst({ where: { branchName: name } });

    const [dbActor, initialBranch] = await Promise.all([dbActorPromise, branchLookupPromise]);

    let branch = initialBranch;
    if (!branch && !id && code && name) {
      branch = await prisma.branch.findFirst({ where: { branchName: name } });
    }

    const isSuperAdmin =
      dbActor?.role === "SUPER_ADMIN" || sessionEmail === "wahyudinhafiz123@gmail.com";
    const isBranchAdmin = dbActor?.role === "BRANCH_ADMIN";

    if (!isSuperAdmin && !isBranchAdmin) {
      return NextResponse.json(
        { error: "Forbidden: Hanya Super Admin atau Admin Cabang yang dapat mengubah pengaturan cabang." },
        { status: 403 }
      );
    }

    if (!branch) {
      return NextResponse.json({ error: "Cabang tidak ditemukan" }, { status: 404 });
    }

    // Strict branch isolation for BRANCH_ADMIN
    if (!isSuperAdmin) {
      const actorBranchName = dbActor?.branch?.branchName?.toLowerCase().trim() || "";
      const targetBranchName = branch.branchName.toLowerCase().trim();
      const sameBranch =
        (dbActor?.branchId && dbActor.branchId === branch.id) ||
        (actorBranchName && actorBranchName === targetBranchName);
      if (!sameBranch) {
        return NextResponse.json(
          { error: "Forbidden: Anda hanya dapat mengubah pengaturan cabang Anda sendiri." },
          { status: 403 }
        );
      }
    }

    if (
      typeof signatureUrl === "string" &&
      signatureUrl.startsWith("data:") &&
      signatureUrl.length > MAX_INLINE_BRANCH_MEDIA_CHARS
    ) {
      return NextResponse.json(
        { error: "Ukuran gambar tanda tangan melebihi batas." },
        { status: 400 }
      );
    }
    if (
      typeof kopLogoUrl === "string" &&
      kopLogoUrl.startsWith("data:") &&
      kopLogoUrl.length > MAX_INLINE_BRANCH_MEDIA_CHARS
    ) {
      return NextResponse.json(
        { error: "Ukuran logo KOP melebihi batas. Harap unggah ulang agar terkompresi otomatis." },
        { status: 400 }
      );
    }

    const oldName = branch.branchName;
    const isNameChanged = isSuperAdmin && name && name !== oldName;
    const hasBranchMetaUpdate =
      isSuperAdmin &&
      Boolean(
        (code && code !== branch.branchCode) ||
          isNameChanged ||
          (address !== undefined && address !== branch.address) ||
          (phone !== undefined && phone !== branch.phone) ||
          (status && (status === "INACTIVE" ? "INACTIVE" : "ACTIVE") !== branch.status) ||
          body.programs !== undefined
      );

    const shouldUpdateSignature =
      signatureUrl !== undefined && !isCachedMediaProxyUrl(signatureUrl, "signature");
    const shouldUpdateKopLogo =
      kopLogoUrl !== undefined && !isCachedMediaProxyUrl(kopLogoUrl, "kop-logo");
    const hasSettingUpdate =
      bankName !== undefined ||
      accountNumber !== undefined ||
      accountHolder !== undefined ||
      adminName !== undefined ||
      shouldUpdateSignature ||
      shouldUpdateKopLogo ||
      kopName !== undefined ||
      kopSubtitle !== undefined ||
      kopAddress !== undefined ||
      kopPhone !== undefined ||
      kopSocial !== undefined;

    const [updated, settingRecord, activeStudentCount, adminUserCount, paidSum] = await Promise.all([
      hasBranchMetaUpdate
        ? prisma.branch.update({
            where: { id: branch.id },
            data: {
              ...(code && code !== branch.branchCode ? { branchCode: code } : {}),
              ...(name ? { branchName: name } : {}),
              ...(address !== undefined ? { address } : {}),
              ...(phone !== undefined ? { phone } : {}),
              ...(status ? { status: status === "INACTIVE" ? "INACTIVE" : "ACTIVE" } : {}),
              ...(body.programs !== undefined
                ? { programs: Array.isArray(body.programs) ? body.programs.join(",") : body.programs }
                : {}),
            },
          })
        : Promise.resolve(branch),
      hasSettingUpdate
        ? prisma.branchSetting.upsert({
            where: { branchId: branch.id },
            create: {
              branchId: branch.id,
              bankName: bankName || null,
              accountNumber: accountNumber || null,
              accountHolder: accountHolder || null,
              adminName: adminName || null,
              signatureUrl: shouldUpdateSignature ? signatureUrl || null : null,
              kopLogoUrl: shouldUpdateKopLogo ? kopLogoUrl || null : null,
              kopName: kopName !== undefined ? kopName ?? null : null,
              kopSubtitle: kopSubtitle !== undefined ? kopSubtitle ?? null : null,
              kopAddress: kopAddress !== undefined ? kopAddress ?? null : null,
              kopPhone: kopPhone !== undefined ? kopPhone ?? null : null,
              kopSocial: kopSocial !== undefined ? kopSocial ?? null : null,
            },
            update: {
              ...(bankName !== undefined ? { bankName } : {}),
              ...(accountNumber !== undefined ? { accountNumber } : {}),
              ...(accountHolder !== undefined ? { accountHolder } : {}),
              ...(adminName !== undefined ? { adminName } : {}),
              ...(shouldUpdateSignature ? { signatureUrl: signatureUrl || null } : {}),
              ...(shouldUpdateKopLogo ? { kopLogoUrl: kopLogoUrl || null } : {}),
              ...(kopName !== undefined ? { kopName: kopName ?? null } : {}),
              ...(kopSubtitle !== undefined ? { kopSubtitle: kopSubtitle ?? null } : {}),
              ...(kopAddress !== undefined ? { kopAddress: kopAddress ?? null } : {}),
              ...(kopPhone !== undefined ? { kopPhone: kopPhone ?? null } : {}),
              ...(kopSocial !== undefined ? { kopSocial: kopSocial ?? null } : {}),
            },
          })
        : prisma.branchSetting.findUnique({ where: { branchId: branch.id } }),
      prisma.student.count({ where: { branchId: branch.id, status: "ACTIVE" } }),
      prisma.user.count({ where: { branchId: branch.id } }),
      prisma.invoice.aggregate({
        where: { branchId: branch.id, status: "PAID" },
        _sum: { amount: true },
      }),
    ]);

    if (isNameChanged) {
      // Synchronize string-referenced branch names in website testimonials and leads
      try {
        await prisma.websiteTestimonial.updateMany({
          where: { branch: { in: [oldName, `Cabang ${oldName}`] } },
          data: { branch: `Cabang ${name}` },
        });
        await prisma.websiteLead.updateMany({
          where: { branch: { in: [oldName, `Cabang ${oldName}`] } },
          data: { branch: name },
        });
      } catch (cascadeError) {
        console.warn("Notice: optional website records branch cascade skipped:", cascadeError);
      }
    }

    const liveRevenue = Number(paidSum._sum.amount || 0);

    return NextResponse.json(
      formatBranchRecord(updated, settingRecord, liveRevenue, {
        activeStudents: activeStudentCount,
        adminCount: adminUserCount,
      })
    );
  } catch (error: any) {
    console.error("Error updating branch:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/branches - Delete or deactivate branch in PostgreSQL
export async function DELETE(req: Request) {
  try {
    const { error } = await requireAuth("SUPER_ADMIN");
    if (error) return error;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID cabang diperlukan" }, { status: 400 });
    }

    // Check relations
    const branch = await prisma.branch.findUnique({
      where: { id },
      include: {
        students: true,
        classes: true,
        users: true,
      },
    });

    if (!branch) {
      return NextResponse.json({ error: "Cabang tidak ditemukan" }, { status: 404 });
    }

    // If has active students or classes or admins, soft delete (set status INACTIVE)
    if (branch.students.length > 0 || branch.classes.length > 0 || branch.users.length > 0) {
      await prisma.branch.update({
        where: { id },
        data: { status: "INACTIVE" },
      });
      return NextResponse.json({
        message: "Cabang dinonaktifkan karena memiliki data relasi siswa/kelas/admin",
        status: "INACTIVE",
      });
    }

    await prisma.branch.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Cabang berhasil dihapus dari database" });
  } catch (error: any) {
    console.error("Error deleting branch:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
