import { type NextRequest, NextResponse } from "next/server"
import { MongoClient } from "mongodb"
import bcrypt from "bcryptjs"

const client = new MongoClient(process.env.MONGODB_URI || "")

export async function GET() {
  try {
    console.log("[GET /api/teachers] Fetching all teachers")
    await client.connect()
    const db = client.db("college_management")

    const teachers = await db.collection("teachers").find({}).toArray()
    console.log("[GET /api/teachers] Teachers result:", teachers)

    return NextResponse.json({ success: true, teachers })
  } catch (error) {
    console.error("Error fetching teachers:", error)
    return NextResponse.json({ success: false, message: "Failed to fetch teachers" }, { status: 500 })
  } finally {
    await client.close()
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, age, qualification, username, password } = await request.json()
    console.log("[POST /api/teachers] Creating teacher with:", { name, age, qualification, username })

    await client.connect()
    const db = client.db("college_management")

    // Check if username already exists
    const existingTeacher = await db.collection("teachers").findOne({ username })
    if (existingTeacher) {
      console.log("[POST /api/teachers] Username already exists:", username)
      return NextResponse.json({ success: false, message: "Username already exists" }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    const teacher = {
      name,
      age: Number.parseInt(age),
      qualification,
      username,
      password: hashedPassword,
      createdAt: new Date(),
    }

    const result = await db.collection("teachers").insertOne(teacher)
    console.log("[POST /api/teachers] Teacher created:", { ...teacher, _id: result.insertedId })

    return NextResponse.json({
      success: true,
      teacher: { ...teacher, _id: result.insertedId },
    })
  } catch (error) {
    console.error("Error adding teacher:", error)
    return NextResponse.json({ success: false, message: "Failed to add teacher" }, { status: 500 })
  } finally {
    await client.close()
  }
}
