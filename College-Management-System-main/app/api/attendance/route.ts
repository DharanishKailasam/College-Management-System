import { NextRequest, NextResponse } from "next/server"
import { MongoClient, ObjectId } from "mongodb"

const client = new MongoClient(process.env.MONGODB_URI || "")

// GET: /api/attendance?class=...&date=...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const className = searchParams.get("class")
    const date = searchParams.get("date")
    await client.connect()
    const db = client.db("college_management")
    const filter: any = {}
    if (className) filter.class = className
    if (date) filter.date = date
    const records = await db.collection("attendance").find(filter).toArray()
    return NextResponse.json({ success: true, records })
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to fetch attendance" }, { status: 500 })
  } finally {
    await client.close()
  }
}

// POST: /api/attendance
export async function POST(request: NextRequest) {
  try {
    const { className, date, attendance } = await request.json()
    // attendance: { [studentId]: "present" | "absent" }
    await client.connect()
    const db = client.db("college_management")
    // Remove existing for class+date
    await db.collection("attendance").deleteMany({ class: className, date })
    // Insert new records
    const docs = Object.entries(attendance).map(([studentId, status]) => ({
      studentId,
      class: className,
      date,
      status,
    }))
    if (docs.length > 0) await db.collection("attendance").insertMany(docs)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to save attendance" }, { status: 500 })
  } finally {
    await client.close()
  }
}
