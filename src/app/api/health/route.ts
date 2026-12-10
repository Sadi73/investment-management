import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";

// Open http://localhost:3000/api/health to check the database connection.
export async function GET() {
  try {
    const c = await connectDB();
    const admins = await User.countDocuments({ role: "admin" });
    return Response.json({ database: "connected", name: c.connection.name, admins });
  } catch (e) {
    return Response.json({ database: "FAILED", error: (e as Error).message }, { status: 500 });
  }
}
