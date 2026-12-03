import { db } from './db.mjs';
import {
    GetCommand,
    PutCommand,
    QueryCommand,
    ScanCommand,
    DeleteCommand,
    TransactWriteCommand,
    type ScanCommandInput,
    type TransactWriteCommandInput,
} from '@aws-sdk/lib-dynamodb'
import createError from 'http-errors';
import { TABLE_NAME } from './db.mjs';

export interface NewUser {
    username: string;
    password: string;
    email: string;
    createAt: string;
    role?: string;
}

export interface UserCredentials {
    username: string;
    password: string;
    role: string;
    email?: string;
}

export interface StaffAccount {
    username: string;
    email: string;
}

export interface CustomerAccount {
    username: string;
    email: string;
}

export const addUser = async (user: NewUser): Promise<boolean> => {
    try {
        const command = new PutCommand({
            TableName : TABLE_NAME,
            ConditionExpression: 'attribute_not_exists(PK)',
            Item: {
                PK: `USER:${user.username}`,
                SK: `PROFILE`,
                username: user.username,
                password: user.password,
                email: user.email,
                createAt: user.createAt,
                GSI1PK: user.email,
                GSI1SK: `CREATE AT:${user.createAt}`,
                role: user.role || 'customer',
            }
        });
        await db.send(command)
        return true
    } catch (error) {
        if (error instanceof Error && error.name === 'ConditionalCheckFailedException') {
            throw createError(409, 'Username already exists');
        }
        throw createError(500, error instanceof Error ? error.message : 'Failed to add user');
    }
}

export const getUser = async (username: string): Promise<UserCredentials | undefined> => {
    try {
        const command = new GetCommand({
            TableName : TABLE_NAME,
            Key : {
                PK: `USER:${username}`,
                SK: `PROFILE`,
            } 
        })
        const { Item } = await db.send(command)
        if (!Item) {
            return undefined;
        }
        if (
            typeof Item.username !== 'string' ||
            typeof Item.password !== 'string' ||
            typeof Item.role !== 'string'
        ) {
            throw createError(500, 'Stored user record is invalid');
        }
        const email =
            typeof Item.email === 'string'
                ? Item.email
                : typeof Item.GSI1PK === 'string'
                    ? Item.GSI1PK
                    : undefined;
        return {
            username: Item.username,
            password: Item.password,
            role: Item.role,
            ...(email ? { email } : {}),
        };
    } catch (error) {
        throw createError(500, error instanceof Error ? error.message : 'Failed to get user');
    }
}

const getUserAccountsByRole = async (
    role: 'staff' | 'customer',
): Promise<StaffAccount[]> => {
    try {
        const accounts: StaffAccount[] = [];
        let lastEvaluatedKey: ScanCommandInput['ExclusiveStartKey'];

        do {
            const result = await db.send(new ScanCommand({
                TableName: TABLE_NAME,
                FilterExpression: 'begins_with(#pk, :userPrefix) AND #sk = :profile AND #role = :role',
                ProjectionExpression: '#username, #email, #emailIndex',
                ExpressionAttributeNames: {
                    '#pk': 'PK',
                    '#sk': 'SK',
                    '#role': 'role',
                    '#username': 'username',
                    '#email': 'email',
                    '#emailIndex': 'GSI1PK',
                },
                ExpressionAttributeValues: {
                    ':userPrefix': 'USER:',
                    ':profile': 'PROFILE',
                    ':role': role,
                },
                ...(lastEvaluatedKey ? { ExclusiveStartKey: lastEvaluatedKey } : {}),
            }));

            for (const item of result.Items ?? []) {
                if (typeof item.username !== 'string') {
                    continue;
                }

                const email =
                    typeof item.email === 'string'
                        ? item.email
                        : typeof item.GSI1PK === 'string'
                            ? item.GSI1PK
                            : '';

                accounts.push({
                    username: item.username,
                    email,
                });
            }

            lastEvaluatedKey = result.LastEvaluatedKey;
        } while (lastEvaluatedKey);

        return accounts.sort((left, right) =>
            left.username.localeCompare(right.username),
        );
    } catch (error) {
        throw createError(
            500,
            error instanceof Error ? error.message : `Failed to load ${role} accounts`,
        );
    }
};

export const getStaffAccounts = (): Promise<StaffAccount[]> =>
    getUserAccountsByRole('staff');

export const getCustomerAccounts = async (): Promise<CustomerAccount[]> =>
    (await getUserAccountsByRole('customer')).map(({ username, email }) => ({
        username,
        email,
    }));

export const getUserForRegister = async (username: string): Promise<boolean> => {
    try {
        const command = new GetCommand({
            TableName : TABLE_NAME,
            Key : {
                PK: `USER:${username}`,
                SK: `PROFILE`
            } 
        })
        const { Item } = await db.send(command)
        if(Item === undefined) {
            return false
        } else
            return true
    } catch (error) {
        throw createError(500, error instanceof Error ? error.message : 'Failed to check username');
    }
}

export const getEmailForRegister = async (email: string): Promise<boolean> => {
    try {
        const command = new QueryCommand({
            TableName: TABLE_NAME,
            IndexName: 'GSI1',
            KeyConditionExpression: 'GSI1PK = :GSI1PK AND begins_with(GSI1SK, :GSI1SK)',
            ExpressionAttributeValues: {
              ':GSI1PK': email,
              ':GSI1SK': "CREATE AT:"
            },
        });

        const { Items } = await db.send(command);
        return Items?.[0] !== undefined;
    } catch (error) {
        throw createError(500, error instanceof Error ? error.message : 'Failed to check email');
    }
}

export const updateUserSettings = async (
    username: string,
    email: string,
    password?: string,
    expectedRole?: 'staff' | 'customer',
): Promise<void> => {
    const user = await getUser(username);
    if (!user) {
        throw createError(404, 'Account not found');
    }
    if (expectedRole && user.role !== expectedRole) {
        throw createError(409, 'Account role changed. Refresh and try again');
    }

    const emailChanged = email !== user.email?.toLowerCase();
    if (emailChanged && await getEmailForRegister(email)) {
        throw createError(409, 'Email is already in use');
    }
    if (!emailChanged && !password) {
        throw createError(400, 'There are no account changes to save');
    }

    const updates: string[] = [];
    const expressionNames: Record<string, string> = {};
    const expressionValues: Record<string, string> = {};
    if (emailChanged) {
        updates.push('#email = :email', 'GSI1PK = :email');
        expressionNames['#email'] = 'email';
        expressionValues[':email'] = email;
    }
    if (password) {
        updates.push('#password = :password');
        expressionNames['#password'] = 'password';
        expressionValues[':password'] = password;
    }

    const conditions = ['attribute_exists(PK)'];
    if (user.email) {
        conditions.push('GSI1PK = :oldEmail');
    }
    if (expectedRole) {
        conditions.push('#role = :expectedRole');
        expressionNames['#role'] = 'role';
    }

    const userUpdate: NonNullable<TransactWriteCommandInput['TransactItems']>[number] = {
        Update: {
            TableName: TABLE_NAME,
            Key: { PK: `USER:${username}`, SK: 'PROFILE' },
            UpdateExpression: `SET ${updates.join(', ')}`,
            ConditionExpression: conditions.join(' AND '),
            ExpressionAttributeValues: {
                ...expressionValues,
                ...(user.email ? { ':oldEmail': user.email } : {}),
                ...(expectedRole ? { ':expectedRole': expectedRole } : {}),
            },
            ...(Object.keys(expressionNames).length > 0
                ? { ExpressionAttributeNames: expressionNames }
                : {}),
        },
    };

    const transactItems: NonNullable<TransactWriteCommandInput['TransactItems']> = [userUpdate];
    if (emailChanged && user.role === 'admin') {
        const adminAccount = await db.send(new GetCommand({
            TableName: TABLE_NAME,
            Key: { PK: 'ADMIN', SK: `ADMIN#${username}` },
        }));
        if (adminAccount.Item) {
            transactItems.push({
                Update: {
                    TableName: TABLE_NAME,
                    Key: { PK: 'ADMIN', SK: `ADMIN#${username}` },
                    UpdateExpression: 'SET email = :email',
                    ConditionExpression: 'attribute_exists(PK)',
                    ExpressionAttributeValues: { ':email': email },
                },
            });
        }
    }

    try {
        await db.send(new TransactWriteCommand({ TransactItems: transactItems }));
    } catch (error) {
        if (error instanceof Error && error.name === 'TransactionCanceledException') {
            throw createError(409, 'Account data changed concurrently. Refresh and try again');
        }
        throw error;
    }
};

export const updateAccountAsAdmin = async (
    username: string,
    email: string,
    password?: string,
): Promise<void> => {
    const user = await getUser(username);
    if (!user) {
        throw createError(404, 'Account not found');
    }
    if (user.role !== 'staff' && user.role !== 'customer') {
        throw createError(403, 'Only staff and customer accounts can be edited here');
    }

    await updateUserSettings(username, email, password, user.role);
};

export const deleteStaffAccount = async (username: string): Promise<void> => {
    const user = await getUser(username);
    if (!user) {
        throw createError(404, 'Account not found');
    }
    if (user.role !== 'staff') {
        throw createError(403, 'Only staff accounts can be removed here');
    }

    try {
        await db.send(new DeleteCommand({
            TableName: TABLE_NAME,
            Key: { PK: `USER:${username}`, SK: 'PROFILE' },
            ConditionExpression: '#role = :staff',
            ExpressionAttributeNames: { '#role': 'role' },
            ExpressionAttributeValues: { ':staff': 'staff' },
        }));
    } catch (error) {
        if (error instanceof Error && error.name === 'ConditionalCheckFailedException') {
            throw createError(409, 'Account role changed. Refresh and try again');
        }
        throw error;
    }
};

export const deleteOwnAccount = async (username: string): Promise<void> => {
    const user = await getUser(username);
    if (!user) {
        throw createError(404, 'Account not found');
    }
    if (user.role !== 'customer' && user.role !== 'staff') {
        throw createError(403, 'This account type cannot be deleted here');
    }

    try {
        await db.send(new DeleteCommand({
            TableName: TABLE_NAME,
            Key: { PK: `USER:${username}`, SK: 'PROFILE' },
            ConditionExpression: '#role = :role',
            ExpressionAttributeNames: { '#role': 'role' },
            ExpressionAttributeValues: { ':role': user.role },
        }));
    } catch (error) {
        if (error instanceof Error && error.name === 'ConditionalCheckFailedException') {
            throw createError(409, 'Account role changed. Refresh and try again');
        }
        throw error;
    }
};
