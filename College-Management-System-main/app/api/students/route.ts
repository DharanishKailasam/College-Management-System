import { type NextRequest, NextResponse } from "next/server"
import { MongoClient, ObjectId } from "mongodb"
import bcrypt from "bcryptjs"

const client = new MongoClient(process.env.MONGODB_URI || "")

export async function GET(request: NextRequest) {
  const client = new MongoClient(process.env.MONGODB_URI || "")
  try {
    const { searchParams } = new URL(request.url)
    const className = searchParams.get("class")
    await client.connect()
    const db = client.db("college_management")

    let filter: any = {}
    if (className) filter.class = className

    const students = await db.collection("students").find(filter).toArray()
    console.log("[GET /api/students] Students fetched for class:", className, students)
    return NextResponse.json({ success: true, students })
  } catch (error) {
    console.error("Error fetching students:", error)
    return NextResponse.json({ success: false, message: "Failed to fetch students" }, { status: 500 })
  } finally {
    await client.close()
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, rollNumber, age, class: studentClass, gender, username, password, email } = await request.json()
    console.log("[POST /api/students] Creating student with:", { name, rollNumber, age, studentClass, gender, username, email })

    await client.connect()
    const db = client.db("college_management")

    // Ensure unique index on rollNumber
    await db.collection("students").createIndex({ rollNumber: 1 }, { unique: true })

    // Check if username or rollNumber already exists
    const existingStudent = await db.collection("students").findOne({ $or: [ { username }, { rollNumber } ] })
    if (existingStudent) {
      let message = ""
      if (existingStudent.username === username) message = "Username already exists"
      else if (existingStudent.rollNumber === rollNumber) message = "Roll number already exists"
      else message = "Student already exists"
      console.log("[POST /api/students] Duplicate:", message)
      return NextResponse.json({ success: false, message }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    const student = {
      name,
      rollNumber,
      age: Number.parseInt(age),
      class: studentClass,
      gender,
      username,
      email,
      password: hashedPassword,
      createdAt: new Date(),
    }
// Add PUT handler for updating student details (including email)



    const result = await db.collection("students").insertOne(student)
    console.log("[POST /api/students] Student created:", { ...student, _id: result.insertedId })

    return NextResponse.json({
      success: true,
      student: { ...student, _id: result.insertedId },
    })
  } catch (error) {
    console.error("Error adding student:", error)
    return NextResponse.json({ success: false, message: "Failed to add student" }, { status: 500 })
  } finally {
    await client.close()
  }
}
