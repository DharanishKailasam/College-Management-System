import { NextRequest, NextResponse } from "next/server"
import { MongoClient, ObjectId } from "mongodb"

const client = new MongoClient(process.env.MONGODB_URI || "")

// GET /api/auth/me
export async function GET(request: NextRequest) {
  try {
    // For demo: get username from query or cookie (replace with real auth in production)
    const { searchParams } = new URL(request.url)
    let username = searchParams.get("username")
    if (!username) {
      // Try to get from cookie (if you have auth cookies)
      const cookie = request.cookies.get("username")
      if (cookie) username = cookie.value
    }
    if (!username) {
      return NextResponse.json({ name: "Student" })
    }
    let role = request.cookies.get("role")?.value || "student"
    await client.connect()
    const db = client.db("college_management")
    if (role === "student") {
    const student = await db.collection("students").findOne({ username })
    if (!student) return NextResponse.json({ name: "Student" })
    return NextResponse.json({ name: student.name, _id: student._id, class: student.class })
    }
    if (role === "teacher") {
      const teacher = await db.collection("teachers").findOne({ username })
      if (!teacher) return NextResponse.json({ name: "Teacher" })
      return NextResponse.json({ name: teacher.name, _id: teacher._id, subject: teacher.subject })
    }
  } catch (error) {
    return NextResponse.json({ name: "Student" })
  } finally {
    await client.close()
  }
}
