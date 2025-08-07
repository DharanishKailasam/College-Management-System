"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Users, UserPlus, ClipboardList, Trash2, Eye, CheckCircle, Calendar, Pencil } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import DashboardLayout from "@/components/dashboard-layout"
import { useRouter } from "next/navigation"
import { Dialog as UIDialog, DialogContent as UIDialogContent, DialogHeader as UIDialogHeader, DialogTitle as UIDialogTitle, DialogTrigger as UIDialogTrigger } from "@/components/ui/dialog";
import ViewResultDialog from "./ViewResultDialog";

interface Student {
  _id: string;
  name: string;
  rollNumber: string;
  age: number;
  class: string;
  gender: string;
  email: string;
  username: string;
  createdAt: string;
}

interface Task {
  _id: string;
  title: string;
  description: string;
  assignedTo: string;
  assignedBy: string;
  status: string;
  type: string;
  createdAt: string;
  studentName?: string;
}

export default function TeacherDashboard() {
  const router = useRouter();
  useEffect(() => {
    fetch("/api/auth/me").then(async res => {
      if (!res.ok) {
        router.replace("/login");
      } else {
        const data = await res.json();
        if (!data.name || data.name === "Teacher") router.replace("/login");
      }
    });
  }, []);
  // State and handlers for editing students
  const [isEditStudentOpen, setIsEditStudentOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);

  const handleEditStudentOpen = (student: Student) => {
    setEditStudent(student);
    setIsEditStudentOpen(true);
  };

  const handleEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStudent) return;
    try {
      const response = await fetch(`/api/students/${editStudent._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editStudent),
      });
      const data = await response.json();
      if (response.ok) {
        toast({ title: "Success", description: "Student updated successfully" });
        setIsEditStudentOpen(false);
        setEditStudent(null);
        fetchAllStudents();
        if (selectedClass) await fetchStudentsByClass(selectedClass);
      } else {
        toast({ title: "Error", description: data.message || "Failed to update student", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Something went wrong", variant: "destructive" });
    }
  };
  const [students, setStudents] = useState<Student[]>([])
  const [allStudents, setAllStudents] = useState<Student[]>([])
  const [classList, setClassList] = useState<string[]>([])
  const [selectedClass, setSelectedClass] = useState<string>("")
  const [selectedTaskClass, setSelectedTaskClass] = useState<string>("")
  const [studentsInTaskClass, setStudentsInTaskClass] = useState<Student[]>([])
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [hodTasks, setHodTasks] = useState<Task[]>([])
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false)
  const [isAssignTaskOpen, setIsAssignTaskOpen] = useState(false)
  const [isViewTasksOpen, setIsViewTasksOpen] = useState(false)
  const [isViewHodTasksOpen, setIsViewHodTasksOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  const [newStudent, setNewStudent] = useState({
    name: "",
    rollNumber: "",
    age: "",
    class: "",
    gender: "",
    email: "",
    username: "",
    password: "",
  })

  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    assignedTo: "",
  })

  const [attendanceClass, setAttendanceClass] = useState<string>("")
  const [attendanceDate, setAttendanceDate] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [attendanceStudents, setAttendanceStudents] = useState<Student[]>([])
  const [attendance, setAttendance] = useState<{ [studentId: string]: "present" | "absent" }>({})
  const [showAttendance, setShowAttendance] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [teacherName, setTeacherName] = useState<string>("")

  useEffect(() => {
    fetchAllStudents()
    fetchTasks()
    fetchHodTasks()
    fetchTeacherName()
  }, [])

  // Fetch teacher name from API or local storage (adjust as needed)
  const fetchTeacherName = async () => {
    try {
      const res = await fetch("/api/auth/me?role=teacher")
      if (res.ok) {
        const data = await res.json()
        setTeacherName(data.name || "Teacher")
      } else {
        setTeacherName("Teacher")
      }
    } catch {
      setTeacherName("Teacher")
    }
  }

  useEffect(() => {
    fetchAllStudents()
    fetchTasks()
    fetchHodTasks()
  }, [])

  // Fetch all students for class list and initial display
  const fetchAllStudents = async () => {
    try {
      const response = await fetch("/api/students")
      const data = await response.json()
      if (response.ok) {
        setAllStudents(data.students)
        const classes = Array.from(new Set(data.students.map((s: Student) => s.class))).sort() as string[]
        setClassList(classes)
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch students", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  // Fetch students for a specific class
  const fetchStudentsByClass = async (className: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/students?class=${encodeURIComponent(className)}`)
      const data = await response.json()
      if (response.ok) {
        setStudents(data.students)
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch students", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  // Fetch students for a specific class (for assigning tasks)
  const fetchStudentsForTaskClass = async (className: string) => {
    try {
      const response = await fetch(`/api/students?class=${encodeURIComponent(className)}`)
      const data = await response.json()
      if (response.ok) {
        setStudentsInTaskClass(data.students)
        setSelectedStudentIds(data.students.map((s: Student) => s._id)) // default: all selected
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch students", variant: "destructive" })
    }
  }

  const fetchTasks = async () => {
    try {
      console.log("[TeacherDashboard] Fetching tasks assigned to students...")
      const response = await fetch("/api/tasks?role=teacher&type=assigned")
      const data = await response.json()
      console.log("[TeacherDashboard] Tasks assigned response:", data)
      if (response.ok) {
        setTasks(data.tasks)
        console.log("[TeacherDashboard] Tasks state updated:", data.tasks)
      }
    } catch (error) {
      console.error("[TeacherDashboard] Error fetching tasks:", error)
      toast({ title: "Error", description: "Failed to fetch tasks", variant: "destructive" })
    }
  }

  const fetchHodTasks = async () => {
    try {
      console.log("[TeacherDashboard] Fetching tasks assigned by HOD...")
      const response = await fetch("/api/tasks?role=teacher&type=received")
      const data = await response.json()
      console.log("[TeacherDashboard] HOD tasks response:", data)
      if (response.ok) {
        setHodTasks(data.tasks)
        console.log("[TeacherDashboard] HOD tasks state updated:", data.tasks)
      }
    } catch (error) {
      console.error("[TeacherDashboard] Error fetching HOD tasks:", error)
      toast({ title: "Error", description: "Failed to fetch HOD tasks", variant: "destructive" })
    }
  }

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch("/api/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newStudent),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Success",
          description: "Student added successfully",
        })
        setNewStudent({ name: "", rollNumber: "", age: "", class: "", gender: "", email: "", username: "", password: "" })
        setIsAddStudentOpen(false)
        fetchAllStudents()
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to add student",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong",
        variant: "destructive",
      })
    }
  }

  const handleRemoveStudent = async (studentId: string) => {
    try {
      const response = await fetch(`/api/students/${studentId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Student removed successfully",
        })
        fetchAllStudents()
      } else {
        toast({
          title: "Error",
          description: "Failed to remove student",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong",
        variant: "destructive",
      })
    }
  }

  // Assign task to selected students
  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTaskClass || selectedStudentIds.length === 0) {
      toast({ title: "Error", description: "Select a class and at least one student", variant: "destructive" })
      return
    }
    try {
      for (const studentId of selectedStudentIds) {
        await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...newTask,
            assignedTo: studentId,
            assignedBy: "teacher",
            type: "student",
          }),
        })
      }
      toast({ title: "Success", description: "Task assigned to selected students" })
      setNewTask({ title: "", description: "", assignedTo: "" })
      setIsAssignTaskOpen(false)
      setSelectedTaskClass("")
      setStudentsInTaskClass([])
      setSelectedStudentIds([])
      fetchTasks()
    } catch (error) {
      toast({ title: "Error", description: "Something went wrong", variant: "destructive" })
    }
  }

  const handleUpdateHodTask = async (taskId: string, status: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Task updated successfully",
        })
        fetchHodTasks()
      } else {
        toast({
          title: "Error",
          description: "Failed to update task",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong",
        variant: "destructive",
      })
    }
  }

  // Fetch students for attendance class
  const fetchAttendanceStudents = async (className: string) => {
    try {
      const response = await fetch(`/api/students?class=${encodeURIComponent(className)}`)
      const data = await response.json()
      if (response.ok) {
        setAttendanceStudents(data.students)
        // Default all present
        const defaultAttendance: { [studentId: string]: "present" | "absent" } = {}
        data.students.forEach((s: Student) => { defaultAttendance[s._id] = "present" })
        setAttendance(defaultAttendance)
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch students", variant: "destructive" })
    }
  }

  // Handler for attendance class selection
  const handleAttendanceClassSelect = (className: string) => {
    setAttendanceClass(className)
    fetchAttendanceStudents(className)
    setShowAttendance(true)
  }

  // Handler for attendance date change
  const handleAttendanceDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttendanceDate(e.target.value)
    if (attendanceClass) fetchAttendanceStudents(attendanceClass)
  }

  // Handler for toggling attendance
  const toggleAttendance = (studentId: string) => {
    setAttendance((prev) => ({
      ...prev,
      [studentId]: prev[studentId] === "present" ? "absent" : "present"
    }))
  }

  // Handler for calendar icon
  const handleCalendarClick = () => {
    setShowCalendar((prev) => !prev)
  }

  // Handler for closing attendance view
  const handleCloseAttendance = () => {
    setShowAttendance(false)
    setAttendanceClass("")
    setAttendanceStudents([])
    setAttendance({})
  }

  // Handler for class selection in assign task dialog
  const handleTaskClassSelect = (className: string) => {
    setSelectedTaskClass(className)
    fetchStudentsForTaskClass(className)
  }

  // Handler for student checklist
  const handleStudentCheckbox = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    )
  }

  // Handler for select all/none
  const handleSelectAllStudents = (checked: boolean) => {
    if (checked) {
      setSelectedStudentIds(studentsInTaskClass.map((s) => s._id))
    } else {
      setSelectedStudentIds([])
    }
  }

  // Handler for class selection
  const handleClassSelect = (className: string) => {
    setSelectedClass(className)
    fetchStudentsByClass(className)
  }

  // Handler to go back to class list
  const handleBackToClassList = () => {
    setSelectedClass("")
    setStudents([])
  }

  const stats = [
    {
      title: "Total Students",
      value: students.length,
      icon: Users,
      color: "text-blue-600",
    },
    {
      title: "Tasks Assigned",
      value: tasks.length,
      icon: ClipboardList,
      color: "text-green-600",
    },
    {
      title: "HOD Tasks",
      value: hodTasks.length,
      icon: ClipboardList,
      color: "text-purple-600",
    },
  ]

  return (
    <DashboardLayout role="Teacher" userName={teacherName ? `Welcome ${teacherName}` : ""}> 
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {stats.map((stat, index) => (
            <Card key={index} className="hover:shadow-lg transition-all duration-200 hover:scale-[1.02]">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                    <p className="text-3xl font-bold">{stat.value}</p>
                  </div>
                  <stat.icon className={`h-8 w-8 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4">
          <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
            <DialogTrigger asChild>
              <Button className="hover:scale-105 transition-transform duration-200">
                <UserPlus className="h-4 w-4 mr-2" />
                Add Student
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Student</DialogTitle>
                <DialogDescription>Fill in the student's information below.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddStudent} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={newStudent.name}
                    onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newStudent.email}
                    onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rollNumber">Roll Number</Label>
                  <Input
                    id="rollNumber"
                    value={newStudent.rollNumber}
                    onChange={(e) => setNewStudent({ ...newStudent, rollNumber: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    value={newStudent.age}
                    onChange={(e) => setNewStudent({ ...newStudent, age: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="class">Class</Label>
                  <Input
                    id="class"
                    value={newStudent.class}
                    onChange={(e) => setNewStudent({ ...newStudent, class: e.target.value })}
                    required
                  />
                </div>
          <div className="space-y-2">
            <Label htmlFor="gender">Gender</Label>
            <select
              id="gender"
              value={newStudent.gender}
              onChange={(e) => setNewStudent({ ...newStudent, gender: e.target.value })}
              className="w-full p-2 border rounded-md"
              required
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={newStudent.username}
              onChange={(e) => setNewStudent({ ...newStudent, username: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={newStudent.password}
              onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
              required
            />
          </div>
          <Button type="submit" className="w-full">
            Add Student
          </Button>
        </form>
      </DialogContent>
    </Dialog>

          <Dialog open={isAssignTaskOpen} onOpenChange={setIsAssignTaskOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="hover:scale-105 transition-transform duration-200 bg-transparent">
                <ClipboardList className="h-4 w-4 mr-2" />
                Assign Task
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Assign Task to Students</DialogTitle>
                <DialogDescription>Select a class and students to assign the task.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAssignTask} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="task-class">Class</Label>
                  <select
                    id="task-class"
                    value={selectedTaskClass}
                    onChange={(e) => handleTaskClassSelect(e.target.value)}
                    className="w-full p-2 border rounded-md"
                    required
                  >
                    <option value="">Select Class</option>
                    {classList.map((className) => (
                      <option key={className} value={className}>{className}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="title">Task Title</Label>
                  <Input
                    id="title"
                    value={newTask.title}
                    onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    required
                  />
                </div>
                {selectedTaskClass && (
                  <div className="space-y-2">
                    <Label>Assign to Students</Label>
                    <div className="flex items-center mb-2">
                      <input
                        type="checkbox"
                        checked={selectedStudentIds.length === studentsInTaskClass.length}
                        onChange={(e) => handleSelectAllStudents(e.target.checked)}
                        className="mr-2"
                      />
                      <span>Select All</span>
                    </div>
                    <div className="max-h-40 overflow-y-auto border rounded p-2">
                      {studentsInTaskClass.map((student) => (
                        <div key={student._id} className="flex items-center mb-1">
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.includes(student._id)}
                            onChange={() => handleStudentCheckbox(student._id)}
                            className="mr-2"
                          />
                          <span>{student.name} ({student.username})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <Button type="submit" className="w-full">
                  Assign Task
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={isViewTasksOpen} onOpenChange={setIsViewTasksOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="hover:scale-105 transition-transform duration-200 bg-transparent">
                <Eye className="h-4 w-4 mr-2" />
                View Student Tasks
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Student Tasks</DialogTitle>
                <DialogDescription>View all tasks assigned to students.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {tasks.map((task) => (
                  <Card key={task._id} className="hover:shadow-md transition-shadow duration-200">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold">{task.title}</h3>
                        <Badge variant={task.status === "completed" ? "default" : "secondary"}>{task.status}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{task.description}</p>
                      <p className="text-xs text-muted-foreground">Assigned to: {task.studentName || "Unknown"}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isViewHodTasksOpen} onOpenChange={setIsViewHodTasksOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="hover:scale-105 transition-transform duration-200 bg-transparent">
                <Eye className="h-4 w-4 mr-2" />
                HOD Tasks
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Tasks from HOD</DialogTitle>
                <DialogDescription>View and update tasks assigned by HOD.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {hodTasks.map((task) => (
                  <Card key={task._id} className="hover:shadow-md transition-shadow duration-200">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold">{task.title}</h3>
                        <div className="flex items-center gap-2">
                          <Badge variant={task.status === "completed" ? "default" : "secondary"}>{task.status}</Badge>
                          {task.status === "pending" && (
                            <Button
                              size="sm"
                              onClick={() => handleUpdateHodTask(task._id, "completed")}
                              className="hover:scale-105 transition-transform duration-200"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">{task.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </DialogContent>
          </Dialog>

          <Button
            asChild
            variant="outline"
            className="hover:scale-105 transition-transform duration-200 bg-transparent"
          >
            <a href="/dashboard/teacher/attendance">
              <ClipboardList className="h-4 w-4 mr-2" />
              Attendance Sheet
            </a>
          </Button>
          <Button
            variant="outline"
            className="hover:scale-105 transition-transform duration-200 bg-transparent"
            onClick={() => window.location.href = "/dashboard/teacher/marks"}
          >
            Enter Marks
          </Button>
        </div>


        {/* View Result Dialog */}
        <ViewResultDialog classList={classList} />

        {/* Class List or Students List */}
        <Card>

          <CardHeader>
            <CardTitle>{selectedClass ? `Students in Class ${selectedClass}` : "Class List"}</CardTitle>
            <CardDescription>
              {selectedClass
                ? (
                  <Button variant="outline" size="sm" onClick={handleBackToClassList} className="mb-2">
                    Back to Class List
                  </Button>
                )
                : "Select a class to view its students"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : selectedClass ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[...students].sort((a, b) => a.name.localeCompare(b.name)).map((student: Student) => (
                    <Card key={student._id} className="hover:shadow-lg transition-all duration-200 hover:scale-[1.02]">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold">{student.name}</h3>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditStudentOpen(student)}
                              className="text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveStudent(student._id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">Email: {student.email}</p>
                        <p className="text-sm text-muted-foreground">Age: {student.age}</p>
                        <p className="text-sm text-muted-foreground">Class: {student.class}</p>
                        <p className="text-sm text-muted-foreground">Gender: {student.gender}</p>
                        <p className="text-sm text-muted-foreground">Username: {student.username}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                {/* Edit Student Dialog */}
                <Dialog open={isEditStudentOpen} onOpenChange={setIsEditStudentOpen}>
                  <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Edit Student Profile</DialogTitle>
                      <DialogDescription>Update the student's information below.</DialogDescription>
                    </DialogHeader>
                    {editStudent && (
                      <form onSubmit={handleEditStudent} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="edit-name">Name</Label>
                          <Input
                            id="edit-name"
                            value={editStudent.name}
                            onChange={e => setEditStudent({ ...editStudent, name: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="edit-email">Email</Label>
                          <Input
                            id="edit-email"
                            type="email"
                            value={editStudent.email}
                            onChange={e => setEditStudent({ ...editStudent, email: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="edit-rollNumber">Roll Number</Label>
                          <Input
                            id="edit-rollNumber"
                            value={editStudent.rollNumber}
                            onChange={e => setEditStudent({ ...editStudent, rollNumber: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="edit-age">Age</Label>
                          <Input
                            id="edit-age"
                            type="number"
                            value={editStudent.age}
                            onChange={e => setEditStudent({ ...editStudent, age: Number(e.target.value) })}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="edit-class">Class</Label>
                          <Input
                            id="edit-class"
                            value={editStudent.class}
                            onChange={e => setEditStudent({ ...editStudent, class: e.target.value })}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="edit-gender">Gender</Label>
                          <select
                            id="edit-gender"
                            value={editStudent.gender}
                            onChange={e => setEditStudent({ ...editStudent, gender: e.target.value })}
                            className="w-full p-2 border rounded-md"
                            required
                          >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="edit-username">Username</Label>
                          <Input
                            id="edit-username"
                            value={editStudent.username}
                            onChange={e => setEditStudent({ ...editStudent, username: e.target.value })}
                            required
                          />
                        </div>
                        <Button type="submit" className="w-full">Update Student</Button>
                      </form>
                    )}
                  </DialogContent>
                </Dialog>
              </>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {classList.map((className) => (
                  <Card key={className} className="hover:shadow-lg transition-all duration-200 hover:scale-[1.02] cursor-pointer" onClick={() => handleClassSelect(className)}>
                    <CardContent className="p-4 flex flex-col items-center">
                      <h3 className="font-semibold text-lg">{className}</h3>
                      <p className="text-sm text-muted-foreground">{allStudents.filter(s => s.class === className).length} students</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

