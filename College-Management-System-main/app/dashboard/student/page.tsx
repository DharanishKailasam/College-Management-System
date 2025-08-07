"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, ClipboardList } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import DashboardLayout from "@/components/dashboard-layout"

interface Task {
  _id: string
  title: string
  description: string
  assignedTo: string
  assignedBy: string
  status: string
  type: string
  createdAt: string
}

export default function StudentDashboard() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [studentName, setStudentName] = useState<string>("")
  const router = useRouter();

  useEffect(() => {
    // Check login
    fetch("/api/auth/me").then(async res => {
      if (!res.ok) {
        router.replace("/login");
      } else {
        const data = await res.json();
        if (!data.name || data.name === "Student") router.replace("/login");
        else setStudentName(data.name);
      }
    });
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      console.log("[StudentDashboard] Fetching tasks...")
      const response = await fetch("/api/tasks?role=student")
      const data = await response.json()
      console.log("[StudentDashboard] Tasks response:", data)
      if (response.ok) {
        setTasks(data.tasks)
        console.log("[StudentDashboard] Tasks state updated:", data.tasks)
      }
    } catch (error) {
      console.error("[StudentDashboard] Error fetching tasks:", error)
      toast({
        title: "Error",
        description: "Failed to fetch tasks",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateTask = async (taskId: string, status: string) => {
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
        fetchTasks()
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

  const stats = [
    {
      title: "Total Tasks",
      value: tasks.length,
      icon: ClipboardList,
      color: "text-blue-600",
    },
    {
      title: "Pending Tasks",
      value: tasks.filter((task) => task.status === "pending").length,
      icon: ClipboardList,
      color: "text-orange-600",
    },
    {
      title: "Completed Tasks",
      value: tasks.filter((task) => task.status === "completed").length,
      icon: CheckCircle,
      color: "text-green-600",
    },
  ]

  return (
    <DashboardLayout role="Student" userName={`${studentName}`}> 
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
      <div className="flex flex-wrap gap-4 mb-4">
        <Button
          variant="outline"
          className="hover:scale-105 transition-transform duration-200 bg-transparent"
          onClick={() => window.location.href = "/dashboard/student/results"}
        >
          View Result
        </Button>
      </div>

      {/* Tasks List */}
      <Card>
        <CardHeader>
        <CardTitle>My Tasks</CardTitle>
        <CardDescription>View and update your assigned tasks</CardDescription>
        </CardHeader>
        <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="text-center py-8">
          <ClipboardList className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No tasks assigned yet</p>
          </div>
        ) : (
          <div className="space-y-4">
          {tasks.map((task) => (
            <Card key={task._id} className="hover:shadow-lg transition-all duration-200 hover:scale-[1.01]">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2">{task.title}</h3>
                <p className="text-muted-foreground mb-3">{task.description}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>Assigned by: {task.assignedBy === "teacher" ? "Teacher" : "HOD"}</span>
                <span>•</span>
                <span>Created: {new Date(task.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <Badge variant={task.status === "completed" ? "default" : "secondary"}>{task.status}</Badge>
                {task.status === "pending" && (
                <Button
                  onClick={() => handleUpdateTask(task._id, "completed")}
                  className="hover:scale-105 transition-transform duration-200"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark Complete
                </Button>
                )}
              </div>
              </div>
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
