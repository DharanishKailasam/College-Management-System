// Add PUT handler for updating a single student by ID (for RESTful compliance)


export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { name, rollNumber, age, class: studentClass, gender, username, email } = await request.json();
    await client.connect();
    const db = client.db("college_management");
    const updateResult = await db.collection("students").updateOne(
      { _id: new ObjectId(params.id) },
      {
        $set: {
          name,
          rollNumber,
          age: Number.parseInt(age),
          class: studentClass,
          gender,
          username,
          email,
        },
      }
    );
    if (updateResult.matchedCount === 0) {
      return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating student by id:", error);
    return NextResponse.json({ success: false, message: "Failed to update student" }, { status: 500 });
  } finally {
    await client.close();
  }
}
import { type NextRequest, NextResponse } from "next/server"
import { MongoClient, ObjectId } from "mongodb"

const client = new MongoClient(process.env.MONGODB_URI || "")

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    console.log("[DELETE /api/students/:id] Deleting student with id:", params.id)
    await client.connect()
    const db = client.db("college_management")

    const result = await db.collection("students").deleteOne({
      _id: new ObjectId(params.id),
    })
    console.log("[DELETE /api/students/:id] Delete result:", result)

    if (result.deletedCount === 0) {
      console.log("[DELETE /api/students/:id] Student not found:", params.id)
      return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting student:", error)
    return NextResponse.json({ success: false, message: "Failed to delete student" }, { status: 500 })
  } finally {
    await client.close()
  }
}
