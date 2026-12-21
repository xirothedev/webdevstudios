export async function hashPassword(password: string): Promise<string> {
  // argon2id with the params the Go twin expects (m=19456,t=2,p=1). Bun emits
  // the standard m=,t=,p= layout, so no post-hash reordering is needed.
  return Bun.password.hash(password, {
    algorithm: 'argon2id',
    memoryCost: 19456,
    timeCost: 2,
  });
}

export async function verifyPassword(hashed: string, password: string): Promise<boolean> {
  try {
    return await Bun.password.verify(password, hashed);
  } catch {
    return false;
  }
}
