import bcrypt from "bcryptjs";
import { publicRoute, readJson, ApiError } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { User } from "@/lib/models";
import { loginSchema } from "@/lib/schemas";

const DUMMY = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8.1xqgFZsJXWdGq3y6Zx0kQw4m5nyK";

export const POST = publicRoute(async (req) => {
  const { email, password } = loginSchema.parse(await readJson(req));
  const u = await User.findOne({ email });
  const ok = await bcrypt.compare(password, u?.passwordHash ?? DUMMY);
  if (!u || !ok || u.status !== "active") throw new ApiError(401, "Invalid email or password");
  await createSession(String(u._id));
  return { id: String(u._id), name: u.name, email: u.email, role: u.role };
});
