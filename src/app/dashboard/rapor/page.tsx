"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar,
  Sparkles,
  Share2,
  Eye,
  Printer,
  X,
  UserCheck,
  RotateCcw,
} from "lucide-react";
import TopStatusBar from "@/components/dashboard/TopStatusBar";
import CustomSelect from "@/components/ui/CustomSelect";
import { useAppStore } from "@/lib/store";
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
  const { isSuperAdmin, allowedBranch } = useCurrentUser();

  const [selectedBranch, setSelectedBranch] = useState<string>("Singkut");
  const effectiveBranch = allowedBranch || selectedBranch;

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

  // Selected student (must stay within classFilteredStudents or scopedStudents)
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

  const reportHeaderDate = useMemo(() => {
    if (
      filterDay !== "ALL" &&
      filterStartMonth !== "ALL" &&
      filterStartMonth === filterEndMonth &&
      filterYear !== "ALL"
    ) {
      return `${Number(filterDay)} ${MONTH_LABELS[filterStartMonth] || filterStartMonth} ${filterYear}`;
    }
    return new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [filterDay, filterStartMonth, filterEndMonth, filterYear]);

  // Resolve branch tutor name & signature dynamically from branch settings or branch admin accounts
  const branchTutorInfo = useMemo(() => {
    const targetBranchName = (activeStudent?.branch || effectiveBranch || "").trim();
    const matchedBranch = branches.find(
      (b) => b.name?.toLowerCase() === targetBranchName.toLowerCase()
    );
    const matchedAdmin =
      branchAdmins.find(
        (a) =>
          a.branchName?.toLowerCase() === targetBranchName.toLowerCase() &&
          a.status === "Aktif" &&
          a.role === "Admin Cabang"
      ) ||
      branchAdmins.find(
        (a) =>
          a.branchName?.toLowerCase() === targetBranchName.toLowerCase() &&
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
  }, [branches, branchAdmins, activeStudent, effectiveBranch]);

  // Filtered grades (only matching activeStudent & selected date filter, zero dummy)
  const studentGrades = useMemo(() => {
    if (!activeStudent) return [];
    return grades
      .filter(
        (g) =>
          g.studentId === activeStudent.id &&
          g.isJoined !== false &&
          matchesDateFilter(g.examDate)
      )
      .sort((a, b) => b.examDate.localeCompare(a.examDate));
  }, [grades, activeStudent, matchesDateFilter]);

  // Filtered attendance (zero dummy)
  const studentAttendanceCount = useMemo(() => {
    if (!activeStudent) return { present: 0, total: 0, percentage: 0 };
    const all = Object.values(attendances).filter(
      (a) =>
        a.studentId === activeStudent.id &&
        (a as any).programType !== "MEMBACA" &&
        matchesDateFilter(a.date)
    );
    const present = all.filter((a) => a.status === "HADIR").length;
    const total = all.length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, total, percentage };
  }, [attendances, activeStudent, matchesDateFilter]);

  const averageScore = useMemo(() => {
    if (studentGrades.length === 0) return "N/A";
    const validScores = studentGrades.filter((g) => g.score > 0);
    if (validScores.length === 0) return "N/A";
    const total = validScores.reduce((acc, curr) => acc + curr.score, 0);
    return Math.round(total / validScores.length).toString();
  }, [studentGrades]);

  // Filtered teacher journals (only matching activeStudent & selected date filter, zero dummy)
  const studentJournals = useMemo(() => {
    if (!activeStudent) return [];
    return journals
      .filter(
        (j) =>
          (j.studentId === activeStudent.id ||
            j.studentName.toLowerCase() === activeStudent.name.toLowerCase()) &&
          (j as any).programType !== "MEMBACA" &&
          matchesDateFilter(j.date)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [journals, activeStudent, matchesDateFilter]);

  // Filtered student behaviors (zero dummy)
  const studentBehaviors = useMemo(() => {
    if (!activeStudent) return [];
    return behaviors
      .filter(
        (b) =>
          (b.studentId === activeStudent.id ||
            b.studentName.toLowerCase() === activeStudent.name.toLowerCase()) &&
          (b as any).programType !== "MEMBACA" &&
          matchesDateFilter(b.date)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [behaviors, activeStudent, matchesDateFilter]);

  const handlePrint = () => {
    window.print();
  };

  const handleShareWA = () => {
    if (!activeStudent) return;
    const presensiText =
      studentAttendanceCount.total > 0 ? `${studentAttendanceCount.percentage}%` : "-";
    const msg = `Halo Ayah/Bunda ${activeStudent.parentName || activeStudent.name}, berikut ringkasan Rapor Digital Ananda *${activeStudent.name}* (Periode: ${periodLabel}) di Math Fingers: Presensi ${presensiText}, Skor Rata-rata: ${averageScore}.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const renderReportDocument = (id?: string) => {
    if (!activeStudent) return null;
    return (
      <div
        id={id}
        className="w-full max-w-[760px] bg-white text-slate-900 rounded-[24px] sm:rounded-[30px] shadow-2xl p-5 sm:p-8 space-y-6"
      >
        {/* 1. Header Box */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-5 sm:p-6 text-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-200" />
              <h2 className="text-xl sm:text-2xl font-black tracking-wider uppercase">
                MATH FINGERS
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-emerald-100 font-medium">
              Berhitung Cepat & Akurat Tanpa Alat
            </p>
            <div className="pt-1">
              <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-white text-[10px] sm:text-xs font-semibold">
                Periode: {periodLabel}
              </span>
            </div>
          </div>

          <div className="sm:text-right space-y-1.5 flex flex-col sm:items-end">
            <span className="inline-block px-3 py-1 rounded-md bg-[#0a1128] text-sky-200 text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase shadow-2xs">
              RAPOR DIGITAL
            </span>
            <div className="text-xs sm:text-sm font-bold text-white tracking-wide">
              {reportHeaderDate}
            </div>
          </div>
        </div>

        {/* 2. INFORMASI SISWA */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase text-slate-800 tracking-wider">
            <UserCheck className="w-4 h-4 text-slate-500" />
            <span>INFORMASI SISWA</span>
          </div>

          <div className="border border-slate-200 rounded-2xl p-4 sm:p-5 bg-slate-50/40 grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6 text-xs">
            <div className="space-y-2">
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Nama Lengkap</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-extrabold text-slate-900">
                  {activeStudent.name}
                </span>
              </div>
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Wali / Orang Tua</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-semibold text-slate-800">
                  {activeStudent.parentName || "-"}
                </span>
              </div>
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Nomor Kontak</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-mono text-slate-700">
                  {activeStudent.parentWhatsapp || "-"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Kelas Bimbingan</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-black text-emerald-600">
                  {activeStudent.className}
                </span>
              </div>
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Level Bimbingan</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-medium text-slate-800">
                  {activeStudent.levelCurriculum}
                </span>
              </div>
              <div className="flex">
                <span className="text-slate-500 w-28 shrink-0">Mulai Bergabung</span>
                <span className="text-slate-400 mr-2">:</span>
                <span className="font-mono text-slate-700">
                  {activeStudent.registeredDate}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Dua Kartu Metrik Side-by-Side */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center space-y-0.5">
            <div className="text-[10px] sm:text-[11px] font-extrabold uppercase text-emerald-700 tracking-wider">
              PERSENTASE PRESENSI
            </div>
            <div className="text-3xl sm:text-4xl font-black text-emerald-600 my-1">
              {studentAttendanceCount.total > 0 ? `${studentAttendanceCount.percentage}%` : "-"}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {studentAttendanceCount.present} dari {studentAttendanceCount.total} Sesi Hadir
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#fffbeb] border border-[#fde68a] text-center space-y-0.5">
            <div className="text-[10px] sm:text-[11px] font-extrabold uppercase text-[#b45309] tracking-wider">
              SKOR RATA-RATA UJI
            </div>
            <div className="text-3xl sm:text-4xl font-black text-[#d97706] my-1">
              {averageScore === "0" ? "N/A" : averageScore}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {studentGrades.length} Sesi Evaluasi
            </div>
          </div>
        </div>

        {/* 4. RIWAYAT UJI KETERAMPILAN JARI (AKURASI) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-black uppercase text-slate-800 tracking-wider">
            <span>RIWAYAT UJI KETERAMPILAN JARI (AKURASI)</span>
            <span className="text-[11px] font-bold text-slate-400 font-mono">
              {studentGrades.length} RECORD
            </span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-2.5 px-4">Tanggal</th>
                  <th className="py-2.5 px-4">Materi / Bab Uji</th>
                  <th className="py-2.5 px-4 text-right">Skor Akurasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentGrades.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-4 px-4 text-center text-slate-400">
                      Belum ada rekaman uji kompetensi untuk periode yang dipilih.
                    </td>
                  </tr>
                ) : (
                  studentGrades.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-4 font-mono text-slate-600">
                        {g.examDate}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-800">
                        {g.topic}
                      </td>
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
          <div className="flex items-center justify-between text-xs font-black uppercase text-slate-800 tracking-wider">
            <span>CATATAN & EVALUASI BELAJAR GURU</span>
            <span className="text-[11px] font-bold text-slate-400 font-mono">
              {studentJournals.length} RECORD
            </span>
          </div>

          {studentJournals.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400">
              Belum ada catatan jurnal guru untuk periode yang dipilih.
            </div>
          ) : (
            <div className="space-y-3">
              {studentJournals.map((j) => (
                <div
                  key={j.id}
                  className="p-4 rounded-xl bg-[#fffbeb]/60 border border-[#fde68a] space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-950">
                      Materi: {j.topic}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {j.date}
                    </span>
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
          <div className="flex items-center justify-between text-xs font-black uppercase text-slate-800 tracking-wider">
            <span>PENILAIAN SIKAP & KEAKTIFAN SISWA</span>
            <span className="text-[11px] font-bold text-slate-400 font-mono">
              {studentBehaviors.length} RECORD
            </span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            <table className="w-full text-left text-xs">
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
                {studentBehaviors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 px-4 text-center text-slate-400">
                      Belum ada penilaian sikap & keaktifan untuk periode yang dipilih.
                    </td>
                  </tr>
                ) : (
                  studentBehaviors.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-4 font-mono text-slate-600">
                        {b.date}
                      </td>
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

        {/* 7. Signatures */}
        <div className="grid grid-cols-2 gap-8 pt-8 pb-4">
          <div className="text-center flex flex-col justify-between">
            <div className="text-xs text-slate-600 font-medium mb-1">
              Orang Tua / Wali Siswa
            </div>
            <div className="h-16" />
            <div>
              <div className="w-40 mx-auto border-b border-slate-400"></div>
              <div className="text-xs font-bold text-slate-800 mt-2">
                ( {activeStudent.parentName || "-"} )
              </div>
            </div>
          </div>

          <div className="text-center flex flex-col justify-between">
            <div className="text-xs text-slate-600 font-medium mb-1">
              Pengajar / Tutor Math Fingers
            </div>
            <div className="h-16 flex items-center justify-center">
              {branchTutorInfo.signatureUrl ? (
                <img
                  src={branchTutorInfo.signatureUrl}
                  alt={`TTD ${branchTutorInfo.tutorName}`}
                  className="max-h-14 max-w-[140px] object-contain"
                />
              ) : (
                <div className="h-12" />
              )}
            </div>
            <div>
              <div className="w-44 mx-auto border-b border-slate-400"></div>
              <div className="text-xs font-bold text-slate-800 mt-2">
                ( {branchTutorInfo.tutorName} )
              </div>
            </div>
          </div>
        </div>

        {/* 8. Footer Subtext */}
        <div className="pt-4 border-t border-slate-100 text-center text-[10px] text-slate-400 italic">
          Math Fingers - Berhitung Cepat & Akurat Tanpa Alat. Dokumen Rapor Resmi Math Fingers Digital.
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto min-h-screen">
      {/* Dedicated Print Style Sheet: Isolate #printable-rapor and force exact background print */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body {
            background: #ffffff !important;
            color: #0f1a36 !important;
          }
          body * {
            visibility: hidden !important;
          }
          #printable-rapor,
          #printable-rapor * {
            visibility: visible !important;
          }
          #printable-rapor {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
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

      {/* Control Banner: Title, Filter Kelas, Pilih Siswa, Date Filter (Hari/Bulan/Tahun), and Action Buttons */}
      <div className="no-print space-y-4 bg-white dark:bg-[#0f1a36] p-5 rounded-2xl border border-slate-200/80 dark:border-[#1d2d5a] shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60 text-[10px] font-black uppercase tracking-wider">
                Rapor Resmi
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                Rapor Digital Perkembangan Siswa {effectiveBranch ? `(${effectiveBranch})` : ""}
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Preview di bawah ini 100% identik dengan hasil cetak maupun berkas unduhan PDF.
            </p>
          </div>

          {/* Student & Class Filters + Actions */}
          <div className="flex items-center gap-2.5 flex-wrap">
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
              className="min-w-[180px]"
              options={
                classFilteredStudents.length > 0
                  ? classFilteredStudents.map((s) => ({
                      value: s.id,
                      label: `${s.name} (${s.className})`,
                    }))
                  : [{ value: "", label: "-- Belum ada siswa --" }]
              }
            />

            <button
              type="button"
              onClick={() => setIsPreviewModalOpen(true)}
              disabled={!activeStudent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1d2d5a] bg-white dark:bg-[#0f1a36] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-600" />
              Preview Full
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={!activeStudent}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Printer className="w-3.5 h-3.5" />
              Unduh / Cetak PDF
            </button>

            <button
              type="button"
              onClick={handleShareWA}
              disabled={!activeStudent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1d2d5a] bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Share2 className="w-3.5 h-3.5" />
              WhatsApp
            </button>
          </div>
        </div>

        {/* Date Filter Bar: Hari / Dari Bulan - Sampai Bulan / Tahun */}
        <div className="pt-3 border-t border-slate-100 dark:border-[#1d2d5a] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Filter Tanggal Cetak Rapor (Hari / Rentang Bulan / Tahun):</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <CustomSelect
              value={filterDay}
              onChange={setFilterDay}
              size="sm"
              className="min-w-[125px]"
              options={dayOptions}
            />
            <CustomSelect
              value={filterStartMonth}
              onChange={(val) => {
                setFilterStartMonth(val);
                if (val !== "ALL" && filterEndMonth !== "ALL" && Number(val) > Number(filterEndMonth)) {
                  setFilterEndMonth(val);
                }
              }}
              size="sm"
              className="min-w-[145px]"
              options={MONTH_OPTIONS.map((opt) =>
                opt.value === "ALL" ? { value: "ALL", label: "Dari: Semua Bulan" } : { value: opt.value, label: `Dari: ${opt.label}` }
              )}
            />
            <span className="text-xs font-bold text-slate-400">s/d</span>
            <CustomSelect
              value={filterEndMonth}
              onChange={(val) => {
                setFilterEndMonth(val);
                if (val !== "ALL" && filterStartMonth !== "ALL" && Number(val) < Number(filterStartMonth)) {
                  setFilterStartMonth(val);
                }
              }}
              size="sm"
              className="min-w-[155px]"
              options={MONTH_OPTIONS.map((opt) =>
                opt.value === "ALL" ? { value: "ALL", label: "Sampai: Semua Bulan" } : { value: opt.value, label: `Sampai: ${opt.label}` }
              )}
            />
            <CustomSelect
              value={filterYear}
              onChange={setFilterYear}
              size="sm"
              className="min-w-[130px]"
              options={yearOptions}
            />

            {hasActiveDateFilter && (
              <button
                type="button"
                onClick={() => {
                  setFilterDay("ALL");
                  setFilterStartMonth("ALL");
                  setFilterEndMonth("ALL");
                  setFilterYear("ALL");
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                title="Reset Filter Tanggal"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State when no student exists in branch */}
      {!activeStudent ? (
        <div className="bg-white dark:bg-[#0f1a36] p-12 rounded-3xl border border-slate-200 dark:border-[#1d2d5a] shadow-md text-center max-w-xl mx-auto space-y-4 my-8">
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
        <div className="bg-[#0b131b] p-4 sm:p-8 md:p-12 rounded-3xl shadow-xl flex justify-center items-center">
          {renderReportDocument("printable-rapor")}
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
              {renderReportDocument()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
