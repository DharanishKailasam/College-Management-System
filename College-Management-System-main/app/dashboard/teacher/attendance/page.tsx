"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { saveAs } from "file-saver"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import DashboardLayout from "@/components/dashboard-layout"

interface Student {
  _id: string
  name: string
  rollNumber: string
  class: string
  username: string
}

const AttendancePage = () => {
  const [classList, setClassList] = useState<string[]>([])
  const [teacherName, setTeacherName] = useState<string>("")
  const [selectedClass, setSelectedClass] = useState("")
  const [students, setStudents] = useState<Student[]>([])
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [attendanceData, setAttendanceData] = useState<{ [date: string]: { [studentId: string]: "present" | "absent" } }>({})
  const [attendanceChanged, setAttendanceChanged] = useState(false)
  // Result Analysis dialog state
  const [showAnalysis, setShowAnalysis] = useState(false)
  const [analysisData, setAnalysisData] = useState<{ name: string, rollNumber: string, percentage: number }[]>([])
  const [fromDate, setFromDate] = useState<string>("")
  const [toDate, setToDate] = useState<string>("")
  // Handler to toggle attendance for a student on the selected date
  // Fetch all attendance for the selected class and calculate percentage
  const handleShowAnalysis = () => {
    setShowAnalysis(true)
    setFromDate("")
    setToDate("")
    setAnalysisData([])
  }
  const fetchTeacherName = async () => {
    try {
      const res = await fetch("/api/auth/me")
      if (res.ok) {
        const data = await res.json();
        setTeacherName(data.name || "Teacher")
      } else {  
        setTeacherName("Teacher")
      }
    } catch {
      setTeacherName("Teacher")
    }
  }

  const fetchAnalysis = async () => {
    if (!selectedClass || !fromDate || !toDate) return
    try {
      const res = await fetch(`/api/attendance?class=${encodeURIComponent(selectedClass)}`)
      const data = await res.json()
      if (!data.success) throw new Error()
      // Filter records by date range
      const records = data.records.filter((rec: any) => rec.date >= fromDate && rec.date <= toDate)
      // Map: studentId -> { present: number, total: number }
      const stats: Record<string, { present: number, total: number }> = {}
      for (const rec of records) {
        if (!stats[rec.studentId]) stats[rec.studentId] = { present: 0, total: 0 }
        if (rec.status === "present") stats[rec.studentId].present++
        stats[rec.studentId].total++
      }
      // Map to student info
      const result = students.map(s => {
        const stat = stats[s._id] || { present: 0, total: 0 }
        const percentage = stat.total > 0 ? Math.round((stat.present / stat.total) * 100) : 0
        return { name: s.name, rollNumber: s.rollNumber, percentage }
      })
      setAnalysisData(result)
    } catch {
      setAnalysisData([])
      toast({ title: "Error", description: "Failed to fetch analysis", variant: "destructive" })
    }
  }

  const handleDownloadExcel = () => {
    if (analysisData.length === 0) return
    let csv = "Roll Number,Student Name,Attendance %\n"
    for (const row of analysisData) {
      csv += `${row.rollNumber},${row.name},${row.percentage}\n`
    }
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    saveAs(blob, `attendance_analysis_${selectedClass}_${fromDate}_to_${toDate}.csv`)
  }
  const toggleAttendance = (studentId: string) => {
    const todayStr = new Date().toISOString().slice(0, 10)
    if (selectedDate > todayStr) return
    setAttendanceData(prev => {
      const prevStatus = prev[selectedDate]?.[studentId] as "present" | "absent" | undefined
      const newStatus: "present" | "absent" = prevStatus === "present" ? "absent" : "present"
      return {
        ...prev,
        [selectedDate]: {
          ...prev[selectedDate],
          [studentId]: newStatus
        }
      }
    })
    setAttendanceChanged(true)
  }
  const [loading, setLoading] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)

  useEffect(() => {
    fetchClassList()
  }, [])

  const fetchClassList = async () => {
    try {
      const response = await fetch("/api/students")
      const data = await response.json()
      if (response.ok) {
        const classes = Array.from(new Set(data.students.map((s: Student) => s.class))).sort() as string[]
        setClassList(classes)
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch classes", variant: "destructive" })
    }
  }

  const fetchStudentsAndAttendance = async (className: string, dateStr?: string) => {
    setLoading(true)
    try {
      // Fetch students
      const resStudents = await fetch(`/api/students?class=${encodeURIComponent(className)}`)
      const dataStudents = await resStudents.json()
      if (resStudents.ok) {
        setStudents(dataStudents.students)
      }
      // Fetch attendance from backend
      const date = dateStr || new Date().toISOString().slice(0, 10)
      const resAttendance = await fetch(`/api/attendance?class=${encodeURIComponent(className)}&date=${date}`)
      const dataAttendance = await resAttendance.json()
      const att: { [date: string]: { [studentId: string]: "present" | "absent" } } = {}
      att[date] = {}
      if (dataAttendance.success && dataAttendance.records.length > 0) {
        for (const rec of dataAttendance.records) {
          att[date][rec.studentId] = rec.status
        }
      } else {
        for (const s of dataStudents.students) {
          att[date][s._id] = "present"
        }
      }
      setAttendanceData(att)
      setSelectedDate(date)
      setAttendanceChanged(false)
    } catch (error) {
      toast({ title: "Error", description: "Failed to fetch attendance", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }
  // Save attendance to backend
  const handleSaveAttendance = async () => {
    if (!selectedClass) return
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: selectedClass,
          date: selectedDate,
          attendance: attendanceData[selectedDate],
        })
      })
      const data = await res.json()
      if (data.success) {
        toast({ title: "Success", description: "Attendance saved" })
        setAttendanceChanged(false)
      } else {
        toast({ title: "Error", description: data.message || "Failed to save attendance", variant: "destructive" })
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save attendance", variant: "destructive" })
    }
  }

  const handleClassSelect = (className: string) => {
    setSelectedClass(className)
    fetchStudentsAndAttendance(className)
  }

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value)
    if (selectedClass) fetchStudentsAndAttendance(selectedClass, e.target.value)
  }

  const handleCalendarClick = () => {
    setShowCalendar((prev) => !prev)
  }

  return (
    <DashboardLayout role="Teacher" userName={`${teacherName}`}>
      <div className="space-y-6">
        <div className="flex justify-end mb-2">
          <Button
            type="button"
            onClick={handleShowAnalysis}
            className="bg-purple-600 hover:bg-purple-700 text-white"
            disabled={!selectedClass}
          >
            Attendance Analysis
          </Button>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Attendance Sheet</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 mb-4 items-center">
              <select
                value={selectedClass}
                onChange={e => handleClassSelect(e.target.value)}
                className="p-2 border rounded-md"
              >
                <option value="">Select Class</option>
                {classList.map((className) => (
                  <option key={className} value={className}>{className}</option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={handleDateChange}
                  className="p-2 border rounded-md"
                />
                <Button type="button" variant="ghost" size="icon" onClick={handleCalendarClick}>
                  <Calendar className="h-5 w-5" />
                </Button>
              </div>
            </div>
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : selectedClass && students.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full border text-center">
                    <thead>
                      <tr>
                        <th className="border p-2">Roll Number</th>
                        <th className="border p-2">Student Name</th>
                        <th className="border p-2 whitespace-nowrap">{selectedDate}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map(student => (
                        <tr key={student._id}>
                          <td className="border p-2 font-medium whitespace-nowrap">{student.rollNumber}</td>
                          <td className="border p-2 font-medium whitespace-nowrap">{student.name}</td>
                          <td className="border p-2">
                            {(() => {
                              const todayStr = new Date().toISOString().slice(0, 10)
                              if (selectedDate > todayStr) {
                                return (
                                  <Button type="button" disabled className="bg-gray-400 text-white cursor-not-allowed w-full">Unavailable</Button>
                                )
                              }
                              const isPresent = attendanceData[selectedDate]?.[student._id] === "present"
                              return (
                                <Button
                                  type="button"
                                  onClick={() => toggleAttendance(student._id)}
                                  className={
                                    isPresent
                                      ? "bg-green-500 hover:bg-green-600 text-white w-full"
                                      : "bg-red-500 hover:bg-red-600 text-white w-full"
                                  }
                                >
                                  {isPresent ? "Present" : "Absent"}
                                </Button>
                              )
                            })()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button
                    type="button"
                    onClick={handleSaveAttendance}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Save Attendance
                  </Button>
                </div>
              </>
            ) : selectedClass ? (
              <div>No students found for this class.</div>
            ) : null}
          </CardContent>
        </Card>
      </div>
      {/* Result Analysis Dialog */}
      <Dialog open={showAnalysis} onOpenChange={setShowAnalysis}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Attendance Percentage Analysis</DialogTitle>
          </DialogHeader>
          <div className="flex flex-wrap gap-2 mb-4 items-end max-w-full overflow-x-auto">
            <div className="min-w-[120px]">
              <label className="block text-sm font-medium mb-1">From</label>
              <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="p-2 border rounded-md w-full" />
            </div>
            <div className="min-w-[120px]">
              <label className="block text-sm font-medium mb-1">To</label>
              <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="p-2 border rounded-md w-full" />
            </div>
            <Button type="button" onClick={fetchAnalysis} disabled={!fromDate || !toDate}
              className="min-w-[120px] whitespace-nowrap">
              Show
            </Button>
            <Button type="button" onClick={handleDownloadExcel} disabled={analysisData.length === 0}
              className="min-w-[140px] whitespace-nowrap">
              Download Excel
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border text-center">
              <thead>
                <tr>
                  <th className="border p-2">Roll Number</th>
                  <th className="border p-2">Student Name</th>
                  <th className="border p-2">Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {analysisData.length === 0 ? (
                  <tr><td colSpan={3} className="p-4">No data</td></tr>
                ) : analysisData.map(s => (
                  <tr key={s.rollNumber}>
                    <td className="border p-2 font-medium whitespace-nowrap">{s.rollNumber}</td>
                    <td className="border p-2 font-medium whitespace-nowrap">{s.name}</td>
                    <td className="border p-2 font-medium whitespace-nowrap">{s.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}

export default AttendancePage
