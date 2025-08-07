"use client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

export default function TeacherMarksPage() {
  const [classList, setClassList] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [subjectList, setSubjectList] = useState<{ _id: string; name: string }[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [students, setStudents] = useState<{ _id: string; name: string; rollNumber: string }[]>([]);
  const [marks, setMarks] = useState<{ [studentId: string]: string }>( {} );
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchClasses(); }, []);
  useEffect(() => { if (selectedClass) fetchSubjects(selectedClass); }, [selectedClass]);
  useEffect(() => { if (selectedClass) fetchStudents(selectedClass); }, [selectedClass]);

  // Fetch old marks for selected class and subject
  useEffect(() => {
    const fetchOldMarks = async () => {
      if (!selectedClass || !selectedSubject) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/marks?class=${encodeURIComponent(selectedClass)}&subjectId=${encodeURIComponent(selectedSubject)}`);
        const data = await res.json();
        if (res.ok && Array.isArray(data.marks)) {
          // Map: { studentId: mark }
          const marksMap: { [studentId: string]: string } = {};
          data.marks.forEach((m: any) => {
            if (m.studentId && (m.mark !== undefined && m.mark !== null)) {
              marksMap[m.studentId] = String(m.mark);
            }
          });
          setMarks(marksMap);
        } else {
          setMarks({});
        }
      } catch {
        setMarks({});
      } finally {
        setLoading(false);
      }
    };
    fetchOldMarks();
  }, [selectedClass, selectedSubject]);

  const fetchClasses = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/students");
      const data = await res.json();
      if (res.ok) {
        const classes = Array.from(new Set(data.students.map((s: any) => s.class))).sort();
        setClassList(classes as string[]);
      }
    } catch {
      toast({ title: "Error", description: "Failed to fetch classes", variant: "destructive" });
    } finally { setLoading(false); }
  };

  const fetchSubjects = async (className: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/subjects?class=${encodeURIComponent(className)}`);
      const data = await res.json();
      if (res.ok) setSubjectList(data.subjects);
    } catch {
      toast({ title: "Error", description: "Failed to fetch subjects", variant: "destructive" });
    } finally { setLoading(false); }
  };

  const fetchStudents = async (className: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/students?class=${encodeURIComponent(className)}`);
      const data = await res.json();
      if (res.ok) setStudents(data.students);
    } catch {
      toast({ title: "Error", description: "Failed to fetch students", variant: "destructive" });
    } finally { setLoading(false); }
  };

  const handleMarkChange = (studentId: string, value: string) => {
    setMarks((prev) => ({ ...prev, [studentId]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !selectedSubject) return;
    setLoading(true);
    try {
      for (const student of students) {
        const mark = marks[student._id];
        if (mark !== undefined && mark !== "") {
          await fetch("/api/marks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ studentId: student._id, subjectId: selectedSubject, mark: Number(mark) }),
          });
        }
      }
      toast({ title: "Success", description: "Marks updated" });
    } catch {
      toast({ title: "Error", description: "Failed to update marks", variant: "destructive" });
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-3xl mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Enter Marks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Label htmlFor="class-select">Select Class</Label>
            <select
              id="class-select"
              className="w-full p-2 border rounded-md"
              value={selectedClass}
              onChange={e => { setSelectedClass(e.target.value); setSelectedSubject(""); setMarks({}); }}
            >
              <option value="">Select a class</option>
              {classList.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>
          {selectedClass && (
            <div className="mb-4">
              <Label htmlFor="subject-select">Select Subject</Label>
              <select
                id="subject-select"
                className="w-full p-2 border rounded-md"
                value={selectedSubject}
                onChange={e => { setSelectedSubject(e.target.value); setMarks({}); }}
              >
                <option value="">Select a subject</option>
                {subjectList.map(subj => (
                  <option key={subj._id} value={subj._id}>{subj.name}</option>
                ))}
              </select>
            </div>
          )}
          {selectedClass && selectedSubject && (
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <h3 className="font-semibold mb-2">Enter marks for students:</h3>
                {students.length === 0 ? (
                  <p className="text-muted-foreground">No students in this class.</p>
                ) : (
                  <div className="space-y-2">
                    {students.map(student => (
                      <div key={student._id} className="flex items-center gap-4">
                        <span className="w-32">{student.name} ({student.rollNumber})</span>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={marks[student._id] || ""}
                          onChange={e => handleMarkChange(student._id, e.target.value)}
                          placeholder="Mark"
                          className="w-24"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <Button type="submit" disabled={loading}>Save Marks</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
