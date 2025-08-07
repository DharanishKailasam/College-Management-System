import { NextRequest, NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI || "");

// GET: List marks for a student (studentId) or for a class/subject
export async function GET(request: NextRequest) {
  const client = new MongoClient(process.env.MONGODB_URI || "");
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");
    const subjectId = searchParams.get("subjectId");
    let filter: any = {};
    if (studentId) filter.studentId = studentId;
    if (subjectId) filter.subjectId = subjectId;
    await client.connect();
    const db = client.db("college_management");
    const marks = await db.collection("marks").find(filter).toArray();
    return NextResponse.json({ success: true, marks });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to fetch marks" }, { status: 500 });
  } finally {
    await client.close();
  }
}

// POST: Add or update a mark (teacher only)
export async function POST(request: NextRequest) {
  try {
    const { studentId, subjectId, mark } = await request.json();
    if (!studentId || !subjectId || typeof mark !== "number") {
      return NextResponse.json({ success: false, message: "studentId, subjectId, and mark are required" }, { status: 400 });
    }
    await client.connect();
    const db = client.db("college_management");
    // Upsert mark for student/subject
    const result = await db.collection("marks").updateOne(
      { studentId, subjectId },
      { $set: { mark } },
      { upsert: true }
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to add/update mark" }, { status: 500 });
  } finally {
    await client.close();
  }
}
