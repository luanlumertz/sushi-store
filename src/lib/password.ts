import "server-only";

import { hash, verify } from "@node-rs/argon2";

export async function hashPassword(password: string): Promise<string> {
    // Argon2id é o algoritmo padrão do pacote.
    return hash(password, {
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
        outputLen: 32,
    });
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
    return verify(passwordHash, password);
}
