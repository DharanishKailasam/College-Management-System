"use client";
import { useEffect, useState } from "react";
// @ts-ignore
import jsPDF from "jspdf";
// @ts-ignore
import autoTable from "jspdf-autotable";
type Subject = { _id: string; name: string };
type Mark = { subjectId: string; mark: number };
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";


interface StudentInfo {
  name: string;
  rollNumber: string;
  class: string;
}

export default function StudentResultsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [studentId, setStudentId] = useState<string>("");
  const [className, setClassName] = useState<string>("");
  const [ranks, setRanks] = useState<{ [subjectId: string]: number }>({});
  const [loading, setLoading] = useState(false);
  const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null);

  useEffect(() => { fetchStudentInfo(); }, []);
  useEffect(() => {
    if (studentId && className) fetchSubjectsAndMarks();
    else if (studentId === "" || className === "") {
      console.warn('[StudentResultsPage] studentId or className missing, skipping fetchSubjectsAndMarks');
    }
  }, [studentId, className]);

  const fetchStudentInfo = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      console.log('[StudentResultsPage] /api/auth/me response:', data);
      if (res.ok && data._id && data.class) {
        setStudentId(data._id);
        setClassName(data.class);
        // Try to fetch roll number if not present
        let rollNumber = data.rollNumber || "";
        if (!rollNumber && data._id) {
          try {
            const studentRes = await fetch(`/api/students?class=${encodeURIComponent(data.class)}`);
            const studentData = await studentRes.json();
            if (studentRes.ok && Array.isArray(studentData.students)) {
              const found = studentData.students.find((s: any) => s._id === data._id || s._id?.toString() === data._id?.toString());
              if (found) rollNumber = found.rollNumber || "";
            }
          } catch {}
        }
        setStudentInfo({ name: data.name, rollNumber, class: data.class });
      } else {
        toast({ title: "Error", description: "Student info incomplete. Please contact admin.", variant: "destructive" });
        console.error('[StudentResultsPage] Missing _id or class in /api/auth/me response:', data);
      }
    } catch (err) {
      toast({ title: "Error", description: "Failed to fetch student info", variant: "destructive" });
      console.error('[StudentResultsPage] Error fetching student info:', err);
    } finally { setLoading(false); }
  };

  const fetchSubjectsAndMarks = async () => {
    setLoading(true);
    try {
      // Get subjects for the student's class
      const subRes = await fetch(`/api/subjects?class=${encodeURIComponent(className)}`);
      const subData = await subRes.json();
      console.log('[StudentResultsPage] /api/subjects response:', subData);
      if (subRes.ok) setSubjects(subData.subjects);
      // Get marks for this student
      const markRes = await fetch(`/api/marks?studentId=${studentId}`);
      const markData = await markRes.json();
      console.log('[StudentResultsPage] /api/marks?studentId response:', markData);
      if (markRes.ok) setMarks(markData.marks);
      // For each subject, get all marks and compute rank
      const ranksObj: { [subjectId: string]: number } = {};
      for (const subj of subData.subjects) {
        const allMarksRes = await fetch(`/api/marks?subjectId=${subj._id}`);
        const allMarksData = await allMarksRes.json();
        console.log(`[StudentResultsPage] /api/marks?subjectId=${subj._id} response:`, allMarksData);
        if (allMarksRes.ok) {
          const sorted = allMarksData.marks.sort((a: any, b: any) => b.mark - a.mark);
          const rank = sorted.findIndex((m: any) => m.studentId === studentId) + 1;
          ranksObj[subj._id] = rank > 0 ? rank : null;
        }
      }
      setRanks(ranksObj);
      console.log('[StudentResultsPage] Computed ranks:', ranksObj);
    } catch (err) {
      toast({ title: "Error", description: "Failed to fetch results", variant: "destructive" });
      console.error('[StudentResultsPage] Error fetching results:', err);
    } finally { setLoading(false); }
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Student Result", 14, 16);
    doc.setFontSize(12);
    if (studentInfo) {
      doc.text(`Name: ${studentInfo.name}`, 14, 28);
      doc.text(`Roll Number: ${studentInfo.rollNumber || "-"}`, 14, 36);
      doc.text(`Class: ${studentInfo.class}`, 14, 44);
    }
    const tableData = subjects.map(subj => {
      const markObj = marks.find(m => m.subjectId === subj._id);
      return [
        subj.name,
        markObj ? markObj.mark : "-",
        ranks[subj._id] ? ranks[subj._id] : "-"
      ];
    });
    autoTable(doc, {
      head: [["Subject", "Mark", "Rank"]],
      body: tableData,
      startY: 52,
    });
    doc.save("result.pdf");
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>My Results</CardTitle>
          <button
            className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition"
            onClick={handleDownloadPDF}
            disabled={loading || !subjects.length}
          >
            Download PDF
          </button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead>Mark</TableHead>
                  <TableHead>Rank</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects.map(subj => {
                  const markObj = marks.find(m => m.subjectId === subj._id);
                  return (
                    <TableRow key={subj._id}>
                      <TableCell>{subj.name}</TableCell>
                      <TableCell>{markObj ? markObj.mark : "-"}</TableCell>
                      <TableCell>{ranks[subj._id] ? ranks[subj._id] : "-"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
