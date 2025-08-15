import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { getDynamoDocClient, subscribersTableName } from "@/lib/dynamo";

function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

function isValidEmail(input: string): boolean {
  const emailRegex =
    /^(?:[a-zA-Z0-9_'^&+%`{}~|-]+(?:\.[a-zA-Z0-9_'^&+%`{}~|-]+)*)@(?:(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})$/;
  return emailRegex.test(input);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawEmail = typeof body?.email === "string" ? body.email : "";
    const firstName = typeof body?.firstName === "string" ? body.firstName.trim() : "";
    const lastName = typeof body?.lastName === "string" ? body.lastName.trim() : "";
    const product = typeof body?.product === "string" ? body.product.trim() : "";
    const email = normalizeEmail(rawEmail);

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }
    // Optionally validate presence of other fields for UI completeness
    if (!firstName || !lastName || !product) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const ddb: DynamoDBDocumentClient = getDynamoDocClient();
    const nowIso = new Date().toISOString();
    const requestId = randomUUID();

    try {
      await ddb.send(
        new PutCommand({
          TableName: subscribersTableName,
          Item: { email, requestId, firstName, lastName, product, status: "registered", createdAt: nowIso, updatedAt: nowIso },
          ConditionExpression: "attribute_not_exists(#e)",
          ExpressionAttributeNames: { "#e": "email" },
        })
      );
      return NextResponse.json({ status: "registered", exists: false }, { status: 200 });
    } catch (err) {
      const errorObj = err as { name?: string; message?: string };
      if (errorObj?.name === "ConditionalCheckFailedException") {
        return NextResponse.json({ status: "exists", exists: true }, { status: 200 });
      }
      console.error("PutItem error", { message: errorObj?.message });
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


