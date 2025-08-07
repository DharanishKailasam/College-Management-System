import { type NextRequest, NextResponse } from "next/server"
import { MongoClient, ObjectId } from "mongodb"

const MONGODB_URI = process.env.MONGODB_URI || ""

export async function GET(request: NextRequest) {
  const client = new MongoClient(MONGODB_URI)
  try {
    const { searchParams } = new URL(request.url)
    const role = searchParams.get("role")
    const type = searchParams.get("type")

    console.log("[GET /api/tasks] role:", role, "type:", type)

    await client.connect()
    const db = client.db("college_management")

    let tasks: any[] = []

    if (role === "hod") {
      console.log("[GET /api/tasks] HOD fetching tasks assigned to teachers")
      tasks = await db
        .collection("tasks")
        .aggregate([
          { $match: { assignedBy: "hod", type: "teacher" } },
          {
            $lookup: {
              from: "teachers",
              localField: "assignedTo",
              foreignField: "_id",
              as: "teacherInfo",
            },
          },
          {
            $addFields: {
              teacherName: { $arrayElemAt: ["$teacherInfo.name", 0] },
            },
          },
        ])
        .toArray()
      console.log("[GET /api/tasks] HOD tasks result:", tasks)
    } else if (role === "teacher") {
      if (type === "received") {
        console.log("[GET /api/tasks] Teacher fetching tasks assigned by HOD")
        tasks = await db
          .collection("tasks")
          .find({
            type: "teacher",
            assignedBy: "hod",
          })
          .toArray()
        console.log("[GET /api/tasks] Teacher received tasks result:", tasks)
      } else {
        console.log("[GET /api/tasks] Teacher fetching tasks assigned to students")
        tasks = await db
          .collection("tasks")
          .aggregate([
            { $match: { assignedBy: "teacher", type: "student" } },
            {
              $lookup: {
                from: "students",
                localField: "assignedTo",
                foreignField: "_id",
                as: "studentInfo",
              },
            },
            {
              $addFields: {
                studentName: { $arrayElemAt: ["$studentInfo.name", 0] },
              },
            },
          ])
          .toArray()
        console.log("[GET /api/tasks] Teacher assigned tasks result:", tasks)
      }
    } else if (role === "student") {
      console.log("[GET /api/tasks] Student fetching tasks assigned to them")
      tasks = await db
        .collection("tasks")
        .find({
          type: "student",
          assignedBy: "teacher",
        })
        .toArray()
      console.log("[GET /api/tasks] Student tasks result:", tasks)
    }

    return NextResponse.json({ success: true, tasks })
  } catch (error) {
    console.error("Error fetching tasks:", error)
    return NextResponse.json({ success: false, message: "Failed to fetch tasks" }, { status: 500 })
  } finally {
    await client.close()
  }
}

export async function POST(request: NextRequest) {
  const client = new MongoClient(MONGODB_URI)
  try {
    const { title, description, assignedTo, assignedBy, type } = await request.json()

    console.log("[POST /api/tasks] Creating task with:", { title, description, assignedTo, assignedBy, type })

    await client.connect()
    const db = client.db("college_management")

    const task = {
      title,
      description,
      assignedTo: new ObjectId(assignedTo),
      assignedBy,
      type,
      status: "pending",
      createdAt: new Date(),
    }

    const result = await db.collection("tasks").insertOne(task)

    console.log("[POST /api/tasks] Task created:", { ...task, _id: result.insertedId })

    return NextResponse.json({
      success: true,
      task: { ...task, _id: result.insertedId },
    })
  } catch (error) {
    console.error("Error creating task:", error)
    return NextResponse.json({ success: false, message: "Failed to create task" }, { status: 500 })
  } finally {
    await client.close()
  }
}
