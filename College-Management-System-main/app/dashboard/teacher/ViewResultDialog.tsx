"use client"
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog as UIDialog, DialogContent as UIDialogContent, DialogHeader as UIDialogHeader, DialogTitle as UIDialogTitle, DialogTrigger as UIDialogTrigger } from "@/components/ui/dialog";

export default function ViewResultDialog({ classList }: { classList: string[] }) {
  const [open, setOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);

  // Fetch subjects for the selected class
  const fetchSubjects = async (className: string) => {
    try {
      const res = await fetch(`/api/subjects?class=${encodeURIComponent(className)}`);
      if (res.ok) {
        const data = await res.json();
        setSubjects((data.subjects || []).map((s: any) => s.name));
      } else {
        setSubjects([]);
      }
    } catch {
      setSubjects([]);
    }
  };

  // Fetch all students' marks for the selected class
  const fetchResults = async (className: string) => {
    setLoading(true);
    console.log('[ViewResultDialog] fetchResults called for class:', className);
    try {
      // Get all subjects for class first
      const subRes = await fetch(`/api/subjects?class=${encodeURIComponent(className)}`);
      let subjectList: { _id: string; name: string }[] = [];
      if (subRes.ok) {
        const subData = await subRes.json();
        console.log('[ViewResultDialog] Subjects API response:', subData);
        subjectList = (subData.subjects || []).map((s: any) => ({ _id: s._id, name: s.name }));
        setSubjects(subjectList.map(s => s.name));
      } else {
        setSubjects([]);
        console.log('[ViewResultDialog] Subjects API failed:', subRes.status);
      }

      // Get all students in class
      const studentsRes = await fetch(`/api/students?class=${encodeURIComponent(className)}`);
      const studentsData = await studentsRes.json();
      if (!studentsRes.ok) throw new Error("Failed to fetch students");
      const students = studentsData.students;
      console.log('[ViewResultDialog] Students API response:', studentsData);

      // Get all marks for class
      const marksRes = await fetch(`/api/marks?class=${encodeURIComponent(className)}`);
      const marksData = await marksRes.json();
      if (!marksRes.ok) throw new Error("Failed to fetch marks");
      const marks = marksData.marks;
      console.log('[ViewResultDialog] Marks API response:', marksData);

      // Build result rows: [{ student, marks: { [subjectId]: mark }, ranks: { [subjectId]: rank } }]
      const resultRows = students.map((student: any) => {
        const studentMarks: Record<string, number> = {};
        const studentRanks: Record<string, number> = {};
        (subjectList || []).forEach((subject) => {
          // Match by subjectId
          const markEntry = marks.find((m: any) => m.studentId === student._id && (m.subjectId === subject._id || m.subject === subject._id));
          studentMarks[subject._id] = markEntry ? (markEntry.mark ?? markEntry.marks) : null;
        });
        return { student, marks: studentMarks, ranks: studentRanks };
      });
      console.log('[ViewResultDialog] Built resultRows:', resultRows);

      // For each subject, compute rank for each student
      (subjectList || []).forEach((subject) => {
        // Get all marks for this subject
        const subjectMarks = resultRows.map((row: any) => ({
          studentId: row.student._id,
          marks: row.marks[subject._id] ?? -1
        })).filter((m: { marks: number }) => m.marks !== null && m.marks !== undefined && m.marks !== -1);
        // Sort descending
        subjectMarks.sort((a: { marks: number }, b: { marks: number }) => b.marks - a.marks);
        // Assign rank (1-based, handle ties)
        let lastMark: number | null = null, lastRank = 0, count = 0;
        subjectMarks.forEach((entry: { studentId: string; marks: number }, idx: number) => {
          count++;
          if (entry.marks !== lastMark) {
            lastRank = count;
            lastMark = entry.marks;
          }
          const row = resultRows.find((r: any) => r.student._id === entry.studentId);
          if (row) row.ranks[subject._id] = lastRank;
        });
      });

      setResults(resultRows);
      console.log('[ViewResultDialog] setResults called with:', resultRows);
    } catch (err) {
      setResults([]);
      console.error('[ViewResultDialog] Error in fetchResults:', err);
    } finally {
      console.log('[ViewResultDialog] About to setLoading(false), loading was:', loading);
      setLoading(false);
      console.log('[ViewResultDialog] Loading set to false, loading is now:', loading);
    }
  };

  // When class changes, fetch results
  useEffect(() => {
    if (open && selectedClass) {
      fetchResults(selectedClass);
    } else {
      setResults([]);
      setSubjects([]);
    }
    // eslint-disable-next-line
  }, [open, selectedClass]);

  return (
    <UIDialog open={open} onOpenChange={setOpen}>
      <UIDialogTrigger asChild>
        <Button variant="outline" className="hover:scale-105 transition-transform duration-200 bg-transparent">
          View Result
        </Button>
      </UIDialogTrigger>
      <UIDialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <UIDialogHeader>
          <UIDialogTitle>View Results by Class</UIDialogTitle>
        </UIDialogHeader>
        <div className="mb-4">
          <Label htmlFor="result-class">Class</Label>
          <select
            id="result-class"
            value={selectedClass}
            onChange={e => setSelectedClass(e.target.value)}
            className="w-full p-2 border rounded-md"
          >
            <option value="">Select Class</option>
            {classList.map((className) => (
              <option key={className} value={className}>{className}</option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          selectedClass && results.length > 0 && subjects.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full border text-sm">
        <thead>
          <tr>
            <th className="border px-2 py-1">Name</th>
            <th className="border px-2 py-1">Roll No</th>
            {subjects.map((subjectName, idx) => (
              <th key={subjectName} className="border px-2 py-1">{subjectName} (Mark)</th>
            ))}
            {subjects.map((subjectName, idx) => (
              <th key={subjectName+"-rank"} className="border px-2 py-1">{subjectName} (Rank)</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {results.map(row => (
            <tr key={row.student._id}>
              <td className="border px-2 py-1">{row.student.name}</td>
              <td className="border px-2 py-1">{row.student.rollNumber}</td>
              {subjects.map((subjectName, idx) => (
                <td key={subjectName} className="border px-2 py-1 text-center">{row.marks[Object.keys(row.marks)[idx]] !== null && row.marks[Object.keys(row.marks)[idx]] !== undefined ? row.marks[Object.keys(row.marks)[idx]] : "-"}</td>
              ))}
              {subjects.map((subjectName, idx) => (
                <td key={subjectName+"-rank"} className="border px-2 py-1 text-center">{row.ranks[Object.keys(row.ranks)[idx]] || "-"}</td>
              ))}
            </tr>
          ))}
        </tbody>
              </table>
            </div>
          ) : (
            selectedClass && !loading ? <div className="text-center text-muted-foreground">No results found for this class.</div> : null
          )
        )}
      </UIDialogContent>
    </UIDialog>
  );
}
