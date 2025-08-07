"use client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

type SubjectWithConfirm = { _id: string; name: string; _confirmRemove?: boolean };

export default function ManageSubjectsPage() {
  const [classList, setClassList] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [subjects, setSubjects] = useState<SubjectWithConfirm[]>([]);
  const [newSubject, setNewSubject] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClass) fetchSubjects(selectedClass);
  }, [selectedClass]);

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
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async (className: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/subjects?class=${encodeURIComponent(className)}`);
      const data = await res.json();
      if (res.ok) setSubjects(data.subjects);
    } catch {
      toast({ title: "Error", description: "Failed to fetch subjects", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !selectedClass) return;
    setLoading(true);
    try {
      const res = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newSubject.trim(), class: selectedClass }),
      });
      if (res.ok) {
        setNewSubject("");
        fetchSubjects(selectedClass);
        toast({ title: "Success", description: "Subject added" });
      } else {
        const data = await res.json();
        toast({ title: "Error", description: data.message || "Failed to add subject", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to add subject", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Manage Subjects</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Label htmlFor="class-select">Select Class</Label>
            <select
              id="class-select"
              className="w-full p-2 border rounded-md"
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
            >
              <option value="">Select a class</option>
              {classList.map(cls => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>
          {selectedClass && (
            <>
              <form onSubmit={handleAddSubject} className="flex gap-2 mb-4">
                <Input
                  placeholder="New subject name"
                  value={newSubject}
                  onChange={e => setNewSubject(e.target.value)}
                  required
                />
                <Button type="submit" disabled={loading || !newSubject.trim()}>Add Subject</Button>
              </form>
              <div>
                <h3 className="font-semibold mb-2">Subjects in {selectedClass}:</h3>
                {subjects.length === 0 ? (
                  <p className="text-muted-foreground">No subjects added yet.</p>
                ) : (
                  <ul className="pl-0">
                    {subjects.map(subj => (
                      <li key={subj._id} className="flex items-center justify-between gap-4 border-b py-2">
                        <span className="truncate">{subj.name}</span>
                        <Button
                          size="sm"
                          variant={subj._confirmRemove ? "destructive" : "outline"}
                          className="ml-4"
                          onClick={async () => {
                            if (!(subj as any)._confirmRemove) {
                              setSubjects(subjects => subjects.map(s => s._id === subj._id ? { ...s, _confirmRemove: true } : s));
                              toast({
                                title: `Warning: Remove subject '${subj.name}'?`,
                                description: "All marks and data related to this subject will be permanently deleted. Click Remove again to confirm.",
                                variant: "destructive"
                              });
                              setTimeout(() => {
                                setSubjects(subjects => subjects.map(s => s._id === subj._id ? { ...s, _confirmRemove: false } : s));
                              }, 5000);
                              return;
                            }
                            setLoading(true);
                            try {
                              const res = await fetch("/api/subjects", {
                                method: "DELETE",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: subj._id }),
                              });
                              if (res.ok) {
                                toast({ title: "Success", description: `Subject '${subj.name}' removed` });
                                fetchSubjects(selectedClass);
                              } else {
                                const data = await res.json();
                                toast({ title: "Error", description: data.message || "Failed to remove subject", variant: "destructive" });
                              }
                            } catch {
                              toast({ title: "Error", description: "Failed to remove subject", variant: "destructive" });
                            } finally {
                              setLoading(false);
                            }
                          }}
                          disabled={loading}
                        >{(subj as any)._confirmRemove ? "Confirm Remove" : "Remove"}</Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
