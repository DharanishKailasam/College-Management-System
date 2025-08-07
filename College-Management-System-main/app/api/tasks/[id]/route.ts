import { type NextRequest, NextResponse } from "next/server"
import { MongoClient, ObjectId } from "mongodb"

const client = new MongoClient(process.env.MONGODB_URI || "")

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { status } = await request.json()
    console.log("[PUT /api/tasks/:id] Updating task with id:", params.id, "to status:", status)

    await client.connect()
    const db = client.db("college_management")

    const result = await db
      .collection("tasks")
      .updateOne({ _id: new ObjectId(params.id) }, { $set: { status, updatedAt: new Date() } })
    console.log("[PUT /api/tasks/:id] Update result:", result)

    if (result.matchedCount === 0) {
      console.log("[PUT /api/tasks/:id] Task not found:", params.id)
      return NextResponse.json({ success: false, message: "Task not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating task:", error)
    return NextResponse.json({ success: false, message: "Failed to update task" }, { status: 500 })
  } finally {
    await client.close()
  }
}
