
import { GetCommand, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";

import { dynamodb, TABLE_NAME } from "../utils/dynamodb.mjs";

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  role: "admin";
}

export const getAdminAccount = async (
  username: string
): Promise<AdminAccount | null> => {
  const result = await dynamodb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: {
        PK: "ADMIN",
        SK: `ADMIN#${username}`,
      },
    })
  );

  let item = result.Item;
  if (!item) {
    const user = await dynamodb.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { PK: `USER:${username}`, SK: "PROFILE" },
      }),
    );
    const email =
      typeof user.Item?.email === "string"
        ? user.Item.email
        : typeof user.Item?.GSI1PK === "string"
          ? user.Item.GSI1PK
          : undefined;

    if (email) {
      const legacyAccounts = await dynamodb.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          KeyConditionExpression: "PK = :pk",
          ExpressionAttributeValues: { ":pk": "ADMIN" },
        }),
      );
      item = legacyAccounts.Items?.find(
        (candidate) =>
          typeof candidate.email === "string" &&
          candidate.email.toLowerCase() === email.toLowerCase(),
      );
    }
  }

  if (!item) {
    return null;
  }

  return {
    id: username,
    name: item.name,
    email: item.email,
    role: "admin",
  };
};

export const saveAdminAccount = async (
  account: AdminAccount
): Promise<void> => {
  await dynamodb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: "ADMIN",
        SK: `ADMIN#${account.id}`,
        name: account.name,
        email: account.email,
      },
    })
  );
};
