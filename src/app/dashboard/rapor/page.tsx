"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  Calendar,
  Sparkles,
  Share2,
  Eye,
  Printer,
  X,
  UserCheck,
  RotateCcw,
  Layers,
  CheckSquare,
  Square,
  Users,
  FileBadge2,
} from "lucide-react";
import TopStatusBar from "@/components/dashboard/TopStatusBar";
import CustomSelect from "@/components/ui/CustomSelect";
import KopRaporHeader, {
  resolveBranchKopInfo,
  matchBranchByName,
} from "@/components/dashboard/KopRaporHeader";
import KopRaporSettingsModal from "@/components/dashboard/KopRaporSettingsModal";
import { useAppStore } from "@/lib/store";
import { StudentItem } from "@/lib/mock-data";
import { useCurrentUser } from "@/lib/useCurrentUser";

const MONTH_OPTIONS = [
  { value: "ALL", label: "Semua Bulan" },
  { value: "01", label: "Januari" },
  { value: "02", label: "Februari" },
  { value: "03", label: "Maret" },
  { value: "04", label: "April" },
  { value: "05", label: "Mei" },
  { value: "06", label: "Juni" },
  { value: "07", label: "Juli" },
  { value: "08", label: "Agustus" },
  { value: "09", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

const MONTH_LABELS: Record<string, string> = {
  "01": "Januari",
  "02": "Februari",
  "03": "Maret",
  "04": "April",
  "05": "Mei",
  "06": "Juni",
  "07": "Juli",
  "08": "Agustus",
  "09": "September",
  "10": "Oktober",
  "11": "November",
  "12": "Desember",
};

export default function RaporPage() {
  const { students, classes, attendances, grades, journals, behaviors, branches, branchAdmins } =
    useAppStore();
  const { isSuperAdmin, isBranchAdmin, allowedBranch } = useCurrentUser();

  const [selectedBranch, setSelectedBranch] = useState<string>("Singkut");
  const effectiveBranch = allowedBranch || selectedBranch;
  const [isKopModalOpen, setIsKopModalOpen] = useState(false);

  const scopedStudents = useMemo(() => {
    const list = effectiveBranch ? students.filter((s) => s.branch === effectiveBranch) : students;
    return list.filter((s) => (s as any).programType !== "MEMBACA");
  }, [students, effectiveBranch]);

  const scopedClasses = useMemo(() => {
    const list = effectiveBranch ? classes.filter((c) => c.branch === effectiveBranch) : classes;
    return list.filter((c) => (c as any).programType !== "MEMBACA");
  }, [classes, effectiveBranch]);

  const [selectedClass, setSelectedClass] = useState("ALL");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // Bulk print per class modal & selected class names
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [selectedBulkClasses, setSelectedBulkClasses] = useState<string[]>([]);

  // Date filter states (Hari / Dari Bulan - Sampai Bulan / Tahun)
  const [filterDay, setFilterDay] = useState<string>("ALL");
  const [filterStartMonth, setFilterStartMonth] = useState<string>("ALL");
  const [filterEndMonth, setFilterEndMonth] = useState<string>("ALL");
  const [filterYear, setFilterYear] = useState<string>("ALL");

  // Filter student list by class
  const classFilteredStudents = useMemo(() => {
    if (selectedClass === "ALL") return scopedStudents;
    return scopedStudents.filter((s) => s.className === selectedClass);
  }, [scopedStudents, selectedClass]);

  // Selected student (must stay within classFilteredStudents)
  const activeStudent =
    classFilteredStudents.find((s) => s.id === selectedStudentId) ||
    classFilteredStudents[0] ||
    null;

  // Dynamic Year options from existing real data + current year
  const yearOptions = useMemo(() => {
    const years = new Set<string>([new Date().getFullYear().toString()]);
    const collectYear = (d?: string) => {
      const y = (d || "").split("T")[0].split("-")[0];
      if (/^\d{4}$/.test(y)) years.add(y);
    };
    grades.forEach((g) => collectYear(g.examDate));
    journals.forEach((j) => collectYear(j.date));
    Object.values(attendances).forEach((a) => collectYear(a.date));
    behaviors.forEach((b) => collectYear(b.date));

    return [
      { value: "ALL", label: "Semua Tahun" },
      ...Array.from(years)
        .sort((a, b) => b.localeCompare(a))
        .map((y) => ({ value: y, label: y })),
    ];
  }, [grades, journals, attendances, behaviors]);

  // Dynamic Day options (1..28/29/30/31)
  const dayOptions = useMemo(() => {
    let maxDays = 31;
    if (filterStartMonth !== "ALL" && filterStartMonth === filterEndMonth) {
      const yr = filterYear !== "ALL" ? Number(filterYear) : new Date().getFullYear();
      maxDays = new Date(yr, Number(filterStartMonth), 0).getDate();
    }
    return [
      { value: "ALL", label: "Semua Hari" },
      ...Array.from({ length: maxDays }, (_, idx) => {
        const val = String(idx + 1).padStart(2, "0");
        return { value: val, label: `Tgl ${idx + 1}` };
      }),
    ];
  }, [filterStartMonth, filterEndMonth, filterYear]);

  const hasActiveDateFilter =
    filterDay !== "ALL" ||
    filterStartMonth !== "ALL" ||
    filterEndMonth !== "ALL" ||
    filterYear !== "ALL";

  const matchesDateFilter = useMemo(() => {
    return (rawDate?: string) => {
      if (!hasActiveDateFilter) return true;
      const clean = (rawDate || "").split("T")[0].trim();
      if (!clean) return false;
      const [y, m, d] = clean.split("-");
      if (filterYear !== "ALL" && y !== filterYear) return false;
      if (filterStartMonth !== "ALL" || filterEndMonth !== "ALL") {
        const monthNum = Number(m);
        if (!Number.isFinite(monthNum)) return false;
        if (filterStartMonth !== "ALL" && monthNum < Number(filterStartMonth)) return false;
        if (filterEndMonth !== "ALL" && monthNum > Number(filterEndMonth)) return false;
      }
      if (filterDay !== "ALL" && d !== filterDay) return false;
      return true;
    };
  }, [hasActiveDateFilter, filterYear, filterStartMonth, filterEndMonth, filterDay]);

  const periodLabel = useMemo(() => {
    const dayText = filterDay !== "ALL" ? String(Number(filterDay)) : "";
    const startText =
      filterStartMonth !== "ALL" ? MONTH_LABELS[filterStartMonth] || filterStartMonth : "";
    const endText =
      filterEndMonth !== "ALL" ? MONTH_LABELS[filterEndMonth] || filterEndMonth : "";
    const yearText = filterYear !== "ALL" ? filterYear : "";

    let monthPart = "";
    if (startText && endText) {
      monthPart = startText === endText ? startText : `${startText} - ${endText}`;
    } else if (startText) {
      monthPart = `Mulai ${startText}`;
    } else if (endText) {
      monthPart = `s.d. ${endText}`;
    }

    if (dayText && startText && startText === endText && yearText) {
      return `${dayText} ${startText} ${yearText}`;
    }
    const parts = [dayText ? `Tgl ${dayText}` : "", monthPart, yearText].filter(Boolean);
    return parts.length > 0 ? parts.join(" ") : "Semua Periode";
  }, [filterDay, filterStartMonth, filterEndMonth, filterYear]);

  // Resolve branch tutor name & signature dynamically from branch settings or branch admin accounts
  const resolveBranchTutorInfo = useCallback(
    (studentBranch?: string) => {
      const targetBranchName = (studentBranch || effectiveBranch || "").trim();
      const matchedBranch = matchBranchByName(branches, targetBranchName);
      const matchedAdmin =
        branchAdmins.find(
          (a) =>
            a.branchName?.toLowerCase() === (matchedBranch?.name || targetBranchName).toLowerCase() &&
            a.status === "Aktif" &&
            a.role === "Admin Cabang"
        ) ||
        branchAdmins.find(
          (a) =>
            a.branchName?.toLowerCase() === (matchedBranch?.name || targetBranchName).toLowerCase() &&
            a.status === "Aktif"
        );

      const tutorName =
        matchedBranch?.adminName?.trim() ||
        matchedAdmin?.fullName?.trim() ||
        (targetBranchName ? `Admin Cabang ${targetBranchName}` : "-");

      return {
        tutorName,
        signatureUrl: matchedBranch?.signatureUrl || null,
      };
    },
    [branches, branchAdmins, effectiveBranch]
  );

  // Compute filtered report metrics and records for any student (used by both single view & bulk print)
  const getStudentReportData = useCallback(
    (student: StudentItem) => {
      const filteredGrades = grades
        .filter(
          (g) =>
            g.studentId === student.id &&
            g.isJoined !== false &&
            matchesDateFilter(g.examDate)
        )
        .sort((a, b) => b.examDate.localeCompare(a.examDate));

      const studentAtts = Object.values(attendances).filter(
        (a) =>
          a.studentId === student.id &&
          (a as any).programType !== "MEMBACA" &&
          matchesDateFilter(a.date)
      );
      const present = studentAtts.filter((a) => a.status === "HADIR").length;
      const total = studentAtts.length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

      const validScores = filteredGrades.filter((g) => g.score > 0);
      const avgScore =
        validScores.length === 0
          ? "N/A"
          : Math.round(
              validScores.reduce((acc, curr) => acc + curr.score, 0) / validScores.length
            ).toString();

      const filteredJournals = journals
        .filter(
          (j) =>
            (j.studentId === student.id ||
              j.studentName.toLowerCase() === student.name.toLowerCase()) &&
            (j as any).programType !== "MEMBACA" &&
            matchesDateFilter(j.date)
        )
        .sort((a, b) => b.date.localeCompare(a.date));

      const filteredBehaviors = behaviors
        .filter(
          (b) =>
            (b.studentId === student.id ||
              b.studentName.toLowerCase() === student.name.toLowerCase()) &&
            (b as any).programType !== "MEMBACA" &&
            matchesDateFilter(b.date)
        )
        .sort((a, b) => b.date.localeCompare(a.date));

      const tutorInfo = resolveBranchTutorInfo(student.branch);

      return {
        grades: filteredGrades,
        attendance: { present, total, percentage },
        averageScore: avgScore,
        journals: filteredJournals,
        behaviors: filteredBehaviors,
        tutorInfo,
      };
    },
    [grades, attendances, journals, behaviors, matchesDateFilter, resolveBranchTutorInfo]
  );

  // Active student report data (for preview, WA share, and single print)
  const activeReportData = useMemo(() => {
    if (!activeStudent) return null;
    return getStudentReportData(activeStudent);
  }, [activeStudent, getStudentReportData]);

  // Available classes for bulk printing in effectiveBranch (includes class names present on students if not in scopedClasses)
  const bulkClassOptions = useMemo(() => {
    const map = new Map<
      string,
      { name: string; teacher?: string; days?: string; time?: string; studentCount: number }
    >();
    scopedClasses.forEach((c) => {
      map.set(c.name, {
        name: c.name,
        teacher: c.teacher,
        days: c.days,
        time: c.time,
        studentCount: scopedStudents.filter((s) => s.className === c.name).length,
      });
    });
    scopedStudents.forEach((s) => {
      if (s.className && !map.has(s.className)) {
        map.set(s.className, {
          name: s.className,
          studentCount: scopedStudents.filter((st) => st.className === s.className).length,
        });
      }
    });
    return Array.from(map.values());
  }, [scopedClasses, scopedStudents]);

  // Students matched by selectedBulkClasses (sorted by class then name)
  const bulkStudentsToPrint = useMemo(() => {
    if (selectedBulkClasses.length === 0) return [];
    const allowedSet = new Set(selectedBulkClasses);
    return scopedStudents
      .filter((s) => allowedSet.has(s.className))
      .sort((a, b) => {
        const clsCmp = (a.className || "").localeCompare(b.className || "");
        return clsCmp !== 0 ? clsCmp : (a.name || "").localeCompare(b.name || "");
      });
  }, [scopedStudents, selectedBulkClasses]);

  const handleOpenBulkModal = () => {
    if (selectedClass !== "ALL") {
      setSelectedBulkClasses([selectedClass]);
    } else if (bulkClassOptions.length > 0) {
      setSelectedBulkClasses([bulkClassOptions[0].name]);
    } else {
      setSelectedBulkClasses([]);
    }
    setIsBulkModalOpen(true);
  };

  const toggleBulkClass = (className: string) => {
    setSelectedBulkClasses((prev) =>
      prev.includes(className) ? prev.filter((c) => c !== className) : [...prev, className]
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShareWA = () => {
    if (!activeStudent || !activeReportData) return;
    const kopInfo = resolveBranchKopInfo(branches, activeStudent.branch || effectiveBranch);
    const presensiText =
      activeReportData.attendance.total > 0
        ? `${activeReportData.attendance.percentage}%`
        : "-";
    const msg = `Halo Ayah/Bunda ${activeStudent.parentName || activeStudent.name}, berikut ringkasan Rapor Digital Ananda *${activeStudent.name}* (Periode: ${periodLabel}) di *${kopInfo.name}*: Presensi ${presensiText}, Skor Rata-rata: ${activeReportData.averageScore}.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const renderReportDocument = (student: StudentItem, keyId?: string) => {
    const data = getStudentReportData(student);
    const kopInfo = resolveBranchKopInfo(branches, student.branch || effectiveBranch);
    return (
      <div
        key={keyId}
        className="print-student-card w-full max-w-[760px] bg-white text-slate-900 rounded-[24px] sm:rounded-[30px] shadow-2xl p-5 sm:p-8 space-y-5 sm:space-y-6"
      >
        {/* 1. Official Dynamic Branch KOP Header */}
        <KopRaporHeader kop={kopInfo} />

        {/* Rapor Title Strip */}
        <div className="rapor-keep-together flex items-center justify-center text-center px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
          <span className="text-xs sm:text-sm font-black tracking-wide text-emerald-900 text-center">
            Raport Perkembangan Belajar Siswa
          </span>
        </div>

        {/* 2. INFORMASI SISWA */}
        <div className="rapor-keep-together space-y-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase text-slate-800 tracking-wider">
            <UserCheck className="w-4 h-4 text-slate-500" />
            <span>INFORMASI SISWA</span>
          </div>

          <div className="border border-slate-200 rounded-2xl p-4 sm:p-5 bg-slate-50/40 grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-y-2.5 gap-x-6 text-xs">
            <div className="space-y-2">
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Nama Lengkap</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-extrabold text-slate-900">{student.name}</span>
              </div>
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Wali / Orang Tua</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-semibold text-slate-800">
                  {student.parentName || "-"}
                </span>
              </div>
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Nomor Kontak</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-mono text-slate-700">
                  {student.parentWhatsapp || "-"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Kelas Bimbingan</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-black text-emerald-600">{student.className}</span>
              </div>
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Level Bimbingan</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-medium text-slate-800">
                  {student.levelCurriculum}
                </span>
              </div>
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Mulai Bergabung</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-mono text-slate-700">{student.registeredDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Dua Kartu Metrik Side-by-Side (Ringkas 2 Baris, Warna Hijau Solid Seragam) */}
        <div className="rapor-keep-together grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-2.5 sm:gap-3 print:gap-3">
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <div className="text-[10px] font-extrabold uppercase text-emerald-800 tracking-wider">
              PERSENTASE PRESENSI
            </div>
            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-base sm:text-lg font-black leading-tight whitespace-nowrap">
                {data.attendance.total > 0 ? `${data.attendance.percentage}%` : "-"}
              </span>
              <span className="text-[11px] font-semibold text-emerald-900/80 whitespace-nowrap">
                {data.attendance.present} dari {data.attendance.total} Sesi Hadir
              </span>
            </div>
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <div className="text-[10px] font-extrabold uppercase text-emerald-800 tracking-wider">
              SKOR RATA-RATA UJI
            </div>
            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-base sm:text-lg font-black leading-tight whitespace-nowrap">
                {data.averageScore === "0" ? "N/A" : data.averageScore}
              </span>
              <span className="text-[11px] font-semibold text-emerald-900/80 whitespace-nowrap">
                {data.grades.length} Sesi Evaluasi
              </span>
            </div>
          </div>
        </div>

        {/* 4. RIWAYAT UJI KETERAMPILAN JARI (AKURASI) */}
        <div className="space-y-2.5">
          <div className="rapor-heading-keep flex items-center justify-between text-xs font-black uppercase text-slate-800 tracking-wider">
            <span>RIWAYAT UJI KETERAMPILAN JARI (AKURASI)</span>
            <span className="text-[11px] font-bold text-slate-400 font-mono">
              {data.grades.length} RECORD
            </span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            <table className="rapor-table w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-2.5 px-4">Tanggal</th>
                  <th className="py-2.5 px-4">Materi / Bab Uji</th>
                  <th className="py-2.5 px-4 text-right">Skor Akurasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.grades.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-4 px-4 text-center text-slate-400">
                      Belum ada rekaman uji kompetensi untuk periode yang dipilih.
                    </td>
                  </tr>
                ) : (
                  data.grades.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-4 font-mono text-slate-600">{g.examDate}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-800">{g.topic}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-emerald-600 font-mono">
                        {g.score} / 100
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5. CATATAN & EVALUASI BELAJAR GURU */}
        <div className="space-y-2.5">
          <div className="rapor-heading-keep flex items-center justify-between text-xs font-black uppercase text-slate-800 tracking-wider">
            <span>CATATAN & EVALUASI BELAJAR GURU</span>
            <span className="text-[11px] font-bold text-slate-400 font-mono">
              {data.journals.length} RECORD
            </span>
          </div>

          {data.journals.length === 0 ? (
            <div className="rapor-keep-together p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400">
              Belum ada catatan jurnal guru untuk periode yang dipilih.
            </div>
          ) : (
            <div className="space-y-3">
              {data.journals.map((j) => (
                <div
                  key={j.id}
                  className="rapor-keep-together p-4 rounded-xl bg-[#fffbeb]/60 border border-[#fde68a] space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950">Materi: {j.topic}</span>
                    <span className="text-[11px] text-slate-500 font-mono">{j.date}</span>
                  </div>
                  <p className="text-slate-700 italic leading-relaxed text-[11.5px]">
                    &quot;{j.content}&quot;
                  </p>
                  <div className="text-right text-[11px] font-semibold text-slate-600">
                    — {j.teacher}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 6. PENILAIAN SIKAP & KEAKTIFAN SISWA */}
        <div className="space-y-2.5">
          <div className="rapor-heading-keep flex items-center justify-between text-xs font-black uppercase text-slate-800 tracking-wider">
            <span>PENILAIAN SIKAP & KEAKTIFAN SISWA</span>
            <span className="text-[11px] font-bold text-slate-400 font-mono">
              {data.behaviors.length} RECORD
            </span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            <table className="rapor-table w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-2.5 px-4">Tanggal</th>
                  <th className="py-2.5 px-4">Materi / Sesi</th>
                  <th className="py-2.5 px-3 text-center">Fokus</th>
                  <th className="py-2.5 px-3 text-center">Partisipasi</th>
                  <th className="py-2.5 px-3 text-center">Sikap</th>
                  <th className="py-2.5 px-3 text-center">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.behaviors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 px-4 text-center text-slate-400">
                      Belum ada penilaian sikap & keaktifan untuk periode yang dipilih.
                    </td>
                  </tr>
                ) : (
                  data.behaviors.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-4 font-mono text-slate-600">{b.date}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-800">
                        {b.sessionTopic}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-600">
                        {b.focus}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-600">
                        {b.participation}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-600">
                        {b.attitude}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-400 font-mono">
                        {b.note || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 7. Signatures & Footer */}
        <div className="rapor-keep-together space-y-4">
          <div className="grid grid-cols-2 gap-8 pt-6 pb-2">
            <div className="text-center flex flex-col justify-between">
              <div className="text-xs text-slate-600 font-medium mb-1">
                Orang Tua / Wali Siswa
              </div>
              <div className="h-16" />
              <div>
                <div className="w-36 sm:w-40 mx-auto border-b border-slate-400"></div>
                <div className="text-xs font-bold text-slate-800 mt-2">
                  ( {student.parentName || "-"} )
                </div>
              </div>
            </div>

            <div className="text-center flex flex-col justify-between">
              <div className="text-xs text-slate-600 font-medium mb-1">
                Pengajar / Tutor Cabang {kopInfo.branchName}
              </div>
              <div className="h-16 flex items-center justify-center">
                {data.tutorInfo.signatureUrl ? (
                  <img
                    src={data.tutorInfo.signatureUrl}
                    alt={`TTD ${data.tutorInfo.tutorName}`}
                    className="max-h-14 max-w-[140px] object-contain"
                  />
                ) : (
                  <div className="h-12" />
                )}
              </div>
              <div>
                <div className="w-36 sm:w-44 mx-auto border-b border-slate-400"></div>
                <div className="text-xs font-bold text-slate-800 mt-2">
                  ( {data.tutorInfo.tutorName} )
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 text-center text-[10px] text-slate-400 italic">
            {kopInfo.name} {kopInfo.subtitle ? `- ${kopInfo.subtitle}` : ""}. Dokumen Rapor Resmi Digital.
          </div>
        </div>
      </div>
    );
  };

  const studentsInPrintableCanvas =
    isBulkModalOpen && bulkStudentsToPrint.length > 0
      ? bulkStudentsToPrint
      : activeStudent
      ? [activeStudent]
      : [];

  return (
    <div className="p-3 sm:p-6 lg:p-8 print:p-0 space-y-4 sm:space-y-6 max-w-[1400px] mx-auto min-h-screen print:min-h-0">
      {/* Dedicated A4 Multi-Page Print Style Sheet */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm 12mm;
          }
          html,
          body {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #0f1a36 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          #rapor-print-canvas,
          #rapor-print-canvas *,
          #printable-rapor,
          #printable-rapor * {
            visibility: visible !important;
          }
          .dark #printable-rapor table thead th {
            background-color: #f8fafc !important;
            color: #475569 !important;
            border-color: #e2e8f0 !important;
          }
          #rapor-print-canvas {
            display: block !important;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            width: 100% !important;
          }
          #printable-rapor {
            position: static !important;
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          .print-student-card {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            background: #ffffff !important;
          }
          .print-student-card:not(:last-child) {
            break-after: page !important;
            page-break-after: always !important;
          }
          .rapor-keep-together {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .rapor-heading-keep {
            break-after: avoid !important;
            page-break-after: avoid !important;
          }
          .rapor-table thead {
            display: table-header-group;
          }
          .rapor-table tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Top Status Bar */}
      <div className="no-print">
        <TopStatusBar title="Rapor Perkembangan" />
      </div>

      {/* Super Admin Branch Switcher */}
      {isSuperAdmin && (
        <div className="no-print flex items-center gap-2 flex-wrap bg-white dark:bg-[#0f1a36] p-3 rounded-2xl border border-slate-200 dark:border-[#1d2d5a] shadow-xs">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-1">
            Cabang:
          </span>
          {branches.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setSelectedBranch(b.name);
                setSelectedClass("ALL");
                setSelectedStudentId("");
                setSelectedBulkClasses([]);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                effectiveBranch === b.name
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              Cabang {b.name}
            </button>
          ))}
        </div>
      )}

      {/* Control Banner: Responsive Mobile & Desktop Layout */}
      <div className="no-print space-y-3.5 bg-white dark:bg-[#0f1a36] p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-[#1d2d5a] shadow-xs">
        {/* Band 1: Title & KOP Settings */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60 text-[10px] font-black uppercase tracking-wider shrink-0">
                Rapor Resmi
              </span>
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
                Rapor Digital Perkembangan Siswa {effectiveBranch ? `(${effectiveBranch})` : ""}
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Preview di bawah ini 100% identik dengan hasil cetak maupun berkas unduhan PDF (A4).
            </p>
          </div>

          {(isSuperAdmin || isBranchAdmin) && (
            <button
              type="button"
              onClick={() => setIsKopModalOpen(true)}
              className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-xs font-extrabold transition-all cursor-pointer shadow-2xs whitespace-nowrap"
              title="Atur Logo, Nama Bimbel, Alamat & Akun Sosmed KOP Rapor Cabang"
            >
              <FileBadge2 className="w-3.5 h-3.5 shrink-0" />
              <span>Atur KOP Rapor</span>
            </button>
          )}
        </div>

        {/* Band 2: Student/Class Dropdowns + Primary Print/Share Actions */}
        <div className="pt-3 border-t border-slate-100 dark:border-[#1d2d5a] flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2 lg:flex-1 min-w-0">
            <CustomSelect
              value={selectedClass}
              onChange={(val) => {
                setSelectedClass(val);
                const firstInClass = scopedStudents.find(
                  (s) => val === "ALL" || s.className === val
                );
                if (firstInClass) setSelectedStudentId(firstInClass.id);
              }}
              size="md"
              className="w-full lg:w-44 shrink-0"
              options={[
                { value: "ALL", label: "Semua Kelas" },
                ...scopedClasses.map((c) => ({
                  value: c.name,
                  label: `${c.name} (${c.branch})`,
                })),
              ]}
            />

            <CustomSelect
              value={activeStudent?.id || ""}
              onChange={setSelectedStudentId}
              size="md"
              className="w-full lg:w-64 lg:max-w-xs"
              options={
                classFilteredStudents.length > 0
                  ? classFilteredStudents.map((s) => ({
                      value: s.id,
                      label: `${s.name} (${s.className})`,
                    }))
                  : [{ value: "", label: "-- Belum ada siswa --" }]
              }
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPreviewModalOpen(true)}
              disabled={!activeStudent}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl border border-slate-200 dark:border-[#1d2d5a] bg-white dark:bg-[#0f1a36] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Preview Full</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={!activeStudent}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>Unduh / Cetak PDF</span>
            </button>

            <button
              type="button"
              onClick={handleOpenBulkModal}
              disabled={bulkClassOptions.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              title="Cetak rapor sekaligus berdasarkan kelas pada cabang ini"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Cetak Per Kelas</span>
            </button>

            <button
              type="button"
              onClick={handleShareWA}
              disabled={!activeStudent}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl border border-slate-200 dark:border-[#1d2d5a] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Band 3: Date Filter Bar: Hari / Rentang Bulan / Tahun */}
        <div className="pt-3 border-t border-slate-100 dark:border-[#1d2d5a] flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
            <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Filter Tanggal Cetak Rapor:</span>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <CustomSelect
              value={filterDay}
              onChange={setFilterDay}
              size="sm"
              className="w-full sm:w-32"
              options={dayOptions}
            />

            <CustomSelect
              value={filterYear}
              onChange={setFilterYear}
              size="sm"
              className="w-full sm:w-32"
              options={yearOptions}
            />

            <div className="col-span-2 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:flex sm:items-center sm:gap-2">
              <CustomSelect
                value={filterStartMonth}
                onChange={(val) => {
                  setFilterStartMonth(val);
                  if (val !== "ALL" && filterEndMonth !== "ALL" && Number(val) > Number(filterEndMonth)) {
                    setFilterEndMonth(val);
                  }
                }}
                size="sm"
                className="w-full sm:w-36"
                options={MONTH_OPTIONS.map((opt) =>
                  opt.value === "ALL"
                    ? { value: "ALL", label: "Dari: Semua" }
                    : { value: opt.value, label: `Dari: ${opt.label}` }
                )}
              />
              <span className="text-[11px] font-bold text-slate-400 text-center px-0.5">s/d</span>
              <CustomSelect
                value={filterEndMonth}
                onChange={(val) => {
                  setFilterEndMonth(val);
                  if (val !== "ALL" && filterStartMonth !== "ALL" && Number(val) < Number(filterStartMonth)) {
                    setFilterStartMonth(val);
                  }
                }}
                size="sm"
                className="w-full sm:w-40"
                options={MONTH_OPTIONS.map((opt) =>
                  opt.value === "ALL"
                    ? { value: "ALL", label: "Sampai: Semua" }
                    : { value: opt.value, label: `Sampai: ${opt.label}` }
                )}
              />
            </div>

            {hasActiveDateFilter && (
              <button
                type="button"
                onClick={() => {
                  setFilterDay("ALL");
                  setFilterStartMonth("ALL");
                  setFilterEndMonth("ALL");
                  setFilterYear("ALL");
                }}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                title="Reset Filter Tanggal"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State when no student exists in branch */}
      {!activeStudent ? (
        <div className="no-print bg-white dark:bg-[#0f1a36] p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-[#1d2d5a] shadow-md text-center max-w-xl mx-auto space-y-4 my-8">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <UserCheck className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-800 dark:text-white">
              Belum Ada Siswa Terdaftar di Cabang {effectiveBranch}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Saat ini belum ada data siswa untuk Cabang {effectiveBranch}. Silakan tambahkan siswa terlebih dahulu di menu <strong>Siswa</strong> dan masukkan nilai di menu <strong>Input Nilai</strong>.
            </p>
          </div>
        </div>
      ) : (
        <div
          id="rapor-print-canvas"
          className="bg-[#0b131b] p-3 sm:p-8 md:p-12 rounded-2xl sm:rounded-3xl shadow-xl flex justify-center items-start"
        >
          <div id="printable-rapor" className="w-full flex flex-col items-center gap-8">
            {studentsInPrintableCanvas.map((student) =>
              renderReportDocument(student, student.id)
            )}
          </div>
        </div>
      )}

      {/* Modal: Cetak Sekaligus Berdasarkan Kelas (Cabang Terisolasi) */}
      {isBulkModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0f1a36] rounded-3xl border border-slate-200 dark:border-[#1d2d5a] shadow-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#1d2d5a]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                    Cetak Rapor Sekaligus Per Kelas
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cabang <strong>{effectiveBranch}</strong> • Periode: <strong>{periodLabel}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Pilih Kelas yang Akan Dicetak ({bulkClassOptions.length} Kelas):
              </span>
              <button
                type="button"
                onClick={() => {
                  if (selectedBulkClasses.length === bulkClassOptions.length) {
                    setSelectedBulkClasses([]);
                  } else {
                    setSelectedBulkClasses(bulkClassOptions.map((c) => c.name));
                  }
                }}
                className="font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                {selectedBulkClasses.length === bulkClassOptions.length
                  ? "Batal Pilih Semua"
                  : "Pilih Semua Kelas"}
              </button>
            </div>

            <div className="overflow-y-auto space-y-2 pr-1 flex-1 min-h-0">
              {bulkClassOptions.map((cls) => {
                const isChecked = selectedBulkClasses.includes(cls.name);
                return (
                  <button
                    key={cls.name}
                    type="button"
                    onClick={() => toggleBulkClass(cls.name)}
                    className={`w-full flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isChecked
                        ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-700"
                        : "border-slate-200 dark:border-[#1d2d5a] bg-slate-50/50 dark:bg-[#0b1329] hover:border-indigo-300"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {cls.name}
                        </div>
                        {(cls.days || cls.time || cls.teacher) && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {[cls.days, cls.time, cls.teacher].filter(Boolean).join(" • ")}
                          </div>
                        )}
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#0f1a36] border border-slate-200 dark:border-[#1d2d5a] text-[11px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
                      <Users className="w-3 h-3 text-emerald-600" />
                      {cls.studentCount} Siswa
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span>
                Total siap cetak: <strong>{bulkStudentsToPrint.length} Rapor Siswa</strong> dari{" "}
                <strong>{selectedBulkClasses.length} Kelas</strong>
              </span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white/80 dark:bg-[#0f1a36] text-emerald-700 dark:text-emerald-300">
                A4 Portrait
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer transition-colors"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={bulkStudentsToPrint.length === 0}
                className="flex-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:opacity-95 text-white font-extrabold text-xs inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Unduh PDF ({bulkStudentsToPrint.length} Rapor)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Fullscreen Preview */}
      {isPreviewModalOpen && activeStudent && (
        <div className="no-print fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0b131b] rounded-3xl border border-slate-800 shadow-2xl max-w-4xl w-full p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-white">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse"></span>
                <h3 className="text-sm font-bold tracking-wide">
                  Preview Rapor Cetak & Unduh: {activeStudent.name} ({periodLabel})
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak / Unduh PDF
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreviewModalOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex justify-center p-2">
              {renderReportDocument(activeStudent, `modal-${activeStudent.id}`)}
            </div>
          </div>
        </div>
      )}
      {/* Modal: Pengaturan KOP Rapor Resmi Per Cabang (Admin Cabang & Super Admin) */}
      {(isSuperAdmin || isBranchAdmin) && (
        <KopRaporSettingsModal
          isOpen={isKopModalOpen}
          onClose={() => setIsKopModalOpen(false)}
          defaultBranchName={effectiveBranch}
        />
      )}
    </div>
  );
}
