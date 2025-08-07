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
import { Users, UserPlus, ClipboardList, Trash2, Eye } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import DashboardLayout from "@/components/dashboard-layout"
import { useRouter } from "next/navigation"

interface Teacher {
  _id: string
  name: string
  age: number
  qualification: string
  username: string
  createdAt: string
}

interface Task {
  _id: string
  title: string
  description: string
  assignedTo: string
  assignedBy: string
  status: string
  createdAt: string
  teacherName?: string
}

export default function HODDashboardClient({ hodName }: { hodName: string }) {
  const router = useRouter();
  useEffect(() => {
    fetch("/api/auth/me").then(async res => {
      if (!res.ok) {
        router.replace("/login");
      } else {
        const data = await res.json();
        if (!data.name || data.name === "Head of Department" || data.name === "Student" || data.name === "Teacher") router.replace("/login");
      }
    });
  }, []);
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false)
  const [isAssignTaskOpen, setIsAssignTaskOpen] = useState(false)
  const [isViewTasksOpen, setIsViewTasksOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  const [newTeacher, setNewTeacher] = useState({
    name: "",
    age: "",
    qualification: "",
    username: "",
    password: "",
  })

  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    assignedTo: "",
  })

  useEffect(() => {
    fetchTeachers()
    fetchTasks()
  }, [])

  const fetchTeachers = async () => {
    try {
      const response = await fetch("/api/teachers")
      const data = await response.json()
      if (response.ok) {
        setTeachers(data.teachers)
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch teachers", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  const fetchTasks = async () => {
    try {
      const response = await fetch("/api/tasks?role=hod")
      const data = await response.json()
      if (response.ok) {
        setTasks(data.tasks)
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch tasks", variant: "destructive" })
    }
  }

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch("/api/teachers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newTeacher),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Success",
          description: "Teacher added successfully",
        })
        setNewTeacher({ name: "", age: "", qualification: "", username: "", password: "" })
        setIsAddTeacherOpen(false)
        fetchTeachers()
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to add teacher",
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

  const handleRemoveTeacher = async (teacherId: string) => {
    try {
      const response = await fetch(`/api/teachers/${teacherId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Teacher removed successfully",
        })
        fetchTeachers()
      } else {
        toast({
          title: "Error",
          description: "Failed to remove teacher",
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

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...newTask,
          assignedBy: "hod",
          type: "teacher",
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Success",
          description: "Task assigned successfully",
        })
        setNewTask({ title: "", description: "", assignedTo: "" })
        setIsAssignTaskOpen(false)
        fetchTasks()
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to assign task",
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

  const stats = [
    {
      title: "Total Teachers",
      value: teachers.length,
      icon: Users,
      color: "text-blue-600",
    },
    {
      title: "Active Tasks",
      value: tasks.filter((task) => task.status === "pending").length,
      icon: ClipboardList,
      color: "text-green-600",
    },
    {
      title: "Completed Tasks",
      value: tasks.filter((task) => task.status === "completed").length,
      icon: ClipboardList,
      color: "text-purple-600",
    },
  ]

  return (
    <DashboardLayout role="HOD" userName={`${hodName}`}>
      {/* ...existing code... */}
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
          {/* ...existing code for dialogs and forms... */}
          <Button
            variant="outline"
            className="hover:scale-105 transition-transform duration-200 bg-transparent"
            onClick={() => window.location.href = "/dashboard/hod/subjects"}
          >
            Manage Subjects
          </Button>
        </div>
        {/* Teachers List */}
        <Card>
          <CardHeader>
            <CardTitle>Teachers</CardTitle>
            <CardDescription>Manage your teaching staff</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teachers.map((teacher) => (
                  <Card key={teacher._id} className="hover:shadow-lg transition-all duration-200 hover:scale-[1.02]">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold">{teacher.name}</h3>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveTeacher(teacher._id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground">Age: {teacher.age}</p>
                      <p className="text-sm text-muted-foreground">Qualification: {teacher.qualification}</p>
                      <p className="text-sm text-muted-foreground">Username: {teacher.username}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
