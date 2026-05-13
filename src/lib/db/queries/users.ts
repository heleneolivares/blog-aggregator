import { db } from "..";
import { users } from "../schema";

export async function createUser(name: string) {
  const [result] = await db.insert(users).values({ name: name }).returning();
  return result;
}
export async function getUserByName(name: string) {
    const result = await db.query.users.findFirst({
        where: (users, { eq }) => eq(users.name, name)
    });
    return result;
}   
export async function resetUsersTable(){
    await db.delete(users).execute();
}
export async function getUsers() {
    return await db.query.users.findMany();
}