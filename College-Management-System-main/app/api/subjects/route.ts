// DELETE: Remove a subject by _id (HOD only)
export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ success: false, message: "Subject id is required" }, { status: 400 });
    }
    await client.connect();
    const db = client.db("college_management");
    // Delete the subject
    const result = await db.collection("subjects").deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 1) {
      // Also delete all marks for this subject
      await db.collection("marks").deleteMany({ subjectId: id });
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ success: false, message: "Subject not found" }, { status: 404 });
    }
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to delete subject" }, { status: 500 });
  } finally {
    await client.close();
  }
}
import { NextRequest, NextResponse } from "next/server";
import { MongoClient, ObjectId } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI || "");

// GET: List all subjects, optionally filter by class
export async function GET(request: NextRequest) {
  const client = new MongoClient(process.env.MONGODB_URI || "");
  try {
    const { searchParams } = new URL(request.url);
    const className = searchParams.get("class");
    await client.connect();
    const db = client.db("college_management");
    let filter: any = {};
    if (className) filter.class = className;
    const subjects = await db.collection("subjects").find(filter).toArray();
    return NextResponse.json({ success: true, subjects });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to fetch subjects" }, { status: 500 });
  } finally {
    await client.close();
  }
}

// POST: Add a new subject to a class (HOD only)
export async function POST(request: NextRequest) {
  try {
    const { name, class: className } = await request.json();
    if (!name || !className) {
      return NextResponse.json({ success: false, message: "Name and class are required" }, { status: 400 });
    }
    await client.connect();
    const db = client.db("college_management");
    const subject = { name, class: className };
    const result = await db.collection("subjects").insertOne(subject);
    return NextResponse.json({ success: true, subject: { ...subject, _id: result.insertedId } });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Failed to add subject" }, { status: 500 });
  } finally {
    await client.close();
  }
}
