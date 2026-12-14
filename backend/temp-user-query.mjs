import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "./model/User.js";

dotenv.config({ path: ".env" });
await mongoose.connect(process.env.MONGO_URI);
const users = await User.find({
  $or: [{ email: /vishnukush10/i }, { full_name: /vishnukush10/i }],
})
  .select("email full_name role createdAt")
  .lean();

console.log(
  JSON.stringify(
    users.map(({ _id, email, full_name, role, createdAt }) => ({
      id: String(_id), email, full_name, role, createdAt,
    })),
    null,
    2,
  ),
);
await mongoose.disconnect();
