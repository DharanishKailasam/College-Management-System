import { type NextRequest, NextResponse } from "next/server"
import { MongoClient, ObjectId } from "mongodb"

const client = new MongoClient(process.env.MONGODB_URI || "")

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    console.log("[DELETE /api/teachers/:id] Deleting teacher with id:", params.id)
    await client.connect()
    const db = client.db("college_management")

    const result = await db.collection("teachers").deleteOne({
      _id: new ObjectId(params.id),
    })
    console.log("[DELETE /api/teachers/:id] Delete result:", result)

    if (result.deletedCount === 0) {
      console.log("[DELETE /api/teachers/:id] Teacher not found:", params.id)
      return NextResponse.json({ success: false, message: "Teacher not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting teacher:", error)
    return NextResponse.json({ success: false, message: "Failed to delete teacher" }, { status: 500 })
  } finally {
    await client.close()
  }
}
