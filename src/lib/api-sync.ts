import { verifyBearerRequest } from "./auth-server.ts";
import { getOrCreateUser } from "../db/raport.ts";

export async function syncOptionalOperator(request: Request): Promise<void> {
  try {
    const decoded = await verifyBearerRequest(request);
    if (decoded?.uid) {
      await getOrCreateUser(decoded.uid, decoded.email ?? "");
    }
  } catch {
    // Optional operator tracking should never break CRUD endpoints
  }
}
