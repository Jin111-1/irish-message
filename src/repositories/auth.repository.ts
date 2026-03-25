import { db } from "../lib/db";

export interface CreateUserInput {
  email: string;
  name?: string;
}

export class AuthRepository {
  static async findUserByEmail(email: string) {
    return await db.user.findUnique({
      where: { email },
    });
  }

  static async createUser(input: CreateUserInput) {
    return await db.user.create({
      data: {
        email: input.email,
        name: input.name,
      },
    });
  }

  static async updateUser(email: string, data: Partial<CreateUserInput>) {
    return await db.user.update({
      where: { email },
      data,
    });
  }
}
