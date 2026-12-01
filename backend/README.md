# Backend

The order API stores orders in the existing `cantina-db` single table. Before
testing through the app, the updated HTTP and WebSocket functions must be
deployed to AWS.

## Create a test order in DynamoDB

Use an existing customer login and replace `existing-customer-username` with
its exact username. The account must have a `USER:<username>` / `PROFILE` item
with `role` set to `customer`. A staff login used to advance the order must
similarly have `role` set to `staff`.

Create this item in `cantina-db` using the DynamoDB console. Replace the sample
menu item ID/name and customer username as appropriate:

```json
{
  "PK": "ORDER:test-order-001",
  "SK": "METADATA",
  "GSI1PK": "CUSTOMER:existing-customer-username",
  "GSI1SK": "ORDER#<current-UTC-ISO-time>#test-order-001",
  "entityType": "ORDER",
  "orderId": "test-order-001",
  "customerUsername": "existing-customer-username",
  "items": [
    {
      "id": "replace-with-an-existing-menu-item-id",
      "name": "Test menu item",
      "price": 12500,
      "quantity": 1
    }
  ],
  "totalPrice": 12500,
  "status": "pending",
  "createdAt": "<current-UTC-ISO-time>",
  "updatedAt": "<current-UTC-ISO-time>"
}
```

`PK`, `SK`, `GSI1PK`, `GSI1SK`, `orderId`, `customerUsername`, `name`,
`id`, `status`, and timestamps are strings. `price`, `quantity`, and
`totalPrice` are numbers; prices and totals are stored in öre (so `12500`
means 125 kr). `items` is a list of maps. Keep the `GSI1PK` username exactly
aligned with the customer account; the customer order-history endpoint queries
`GSI1` using that value. The existing GSI1 must have `GSI1PK` as its partition
key, `GSI1SK` as its sort key, and project all attributes.
Replace each timestamp placeholder with the same current UTC ISO timestamp,
and choose an `orderId` that is unique in the table.

Alternatively, create one idempotent test order from an existing customer
account and the first available menu item:

```powershell
$env:SEED_CUSTOMER_USERNAME = "existing-customer-username"
npm run seed:order
Remove-Item Env:\SEED_CUSTOMER_USERNAME
```

The script validates that the username belongs to a customer and does not
overwrite an existing order if run again.

After deployment, sign in as that customer and open the customer page so its
WebSocket is connected. In a separate browser session, sign in as staff and
advance the order from `pending` to `received`, `on the way`, then `delivered`.
The customer tracker should update immediately. Staff order history reads all
order records; customer order history reads only orders for the signed-in
username.

## AWS deployment prerequisites

The Lambda execution role needs `execute-api:ManageConnections` on
`arn:aws:execute-api:<region>:<account>:<websocket-api-id>/<stage>/POST/@connections/*`.
The frontend must set `VITE_API_URL` to the deployed HTTP API and `VITE_WS_URL`
to the WebSocket API base URL, for example
`wss://<websocket-api-id>.execute-api.<region>.amazonaws.com/<stage>`.

No AWS deployment or DynamoDB item creation is performed by these instructions.
