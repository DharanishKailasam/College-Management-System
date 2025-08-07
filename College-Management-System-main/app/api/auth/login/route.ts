import { type NextRequest, NextResponse } from "next/server"
import { MongoClient } from "mongodb"
import bcrypt from "bcryptjs"

const client = new MongoClient(process.env.MONGODB_URI || "")

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()
    console.log("[POST /api/auth/login] Login attempt:", { username })

    await client.connect()
    const db = client.db("college_management")

    // Check if it's HOD login
    if (username === process.env.HOD_USERNAME && password === process.env.HOD_PASSWORD) {
      console.log("[POST /api/auth/login] HOD login successful:", username)
      return NextResponse.json({
        success: true,
        user: {
          id: "hod",
          name: "Head of Department",
          role: "hod",
          username: username,
        },
      })
    }

    // Check teachers collection
    const teacher = await db.collection("teachers").findOne({ username })
    if (teacher && (await bcrypt.compare(password, teacher.password))) {
      console.log("[POST /api/auth/login] Teacher login successful:", username)
      const response = NextResponse.json({
        success: true,
        user: {
          id: teacher._id,
          name: teacher.name,
          role: "teacher",
          username: teacher.username,
        },
      });
      response.cookies.set("username", teacher.username, { path: "/", httpOnly: false });
      response.cookies.set("role", "teacher", { path: "/", httpOnly: false });
      return response;
    }

    // Check students collection
    const student = await db.collection("students").findOne({ username })
    if (student && (await bcrypt.compare(password, student.password))) {
      console.log("[POST /api/auth/login] Student login successful:", username)
      // Set cookie for student_username
      const response = NextResponse.json({
        success: true,
        user: {
          id: student._id,
          name: student.name,
          role: "student",
          username: student.username,
        },
      });
      response.cookies.set("username", student.username, { path: "/", httpOnly: false });
      response.cookies.set("role", "student", { path: "/", httpOnly: false });
      return response;
    }

    console.log("[POST /api/auth/login] Invalid credentials for:", username)
    return NextResponse.json({ success: false, message: "Invalid credentials" }, { status: 401 })
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 })
  } finally {
    await client.close()
  }
}
