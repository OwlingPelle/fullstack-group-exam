# Fullstack Cantina

A full-stack cantina ordering application built as a group project.

## Project links

- [Figma brainstorming board](https://www.figma.com/board/UWVxVV2ILh6bt3UT02E5AC/FullstackApp?node-id=0-1&p=f&t=5HZK1lX6jMYvMSIh-0)
- [Published frontend application](https://fullstack-cantina.netlify.app/)
- [Backend API base URL](https://52k1gg8x3b.execute-api.eu-north-1.amazonaws.com/)
- [GitHub repository](https://github.com/OwlingPelle/fullstack-group-exam)

## Technical overview

- **Frontend:** React, TypeScript, and Vite. The app provides the customer ordering flow and staff/admin tools, and uses Stripe for payment and WebSockets for live order updates.
- **Backend:** TypeScript AWS Lambda functions deployed with Serverless Framework. The HTTP API handles menu, account, order, payment, and chat requests; a WebSocket API supports order tracking.
- **Data and services:** DynamoDB stores application data. The frontend reads the backend address from `VITE_API_URL`; configure the WebSocket address with `VITE_WS_URL`.
- **Payments (Stripe):** The backend validates the cart against the menu in DynamoDB and creates a Stripe PaymentIntent (`/create-payment-intent`). The frontend shows Stripe's payment form and confirms the payment. The backend uses `STRIPE_SECRET_KEY`; the frontend uses `VITE_STRIPE_PUBLISHABLE_KEY`. Use Stripe's test card 4242 4242 4242 4242 with any future date and CVC.
- **AI chatbot (AWS Bedrock):** The chat bubble sends questions to `/chat`, where a LangChain chain calls Amazon Nova Micro on AWS Bedrock (`eu-north-1`). For now it only answers questions about the cantina's opening hours.

For backend setup, environment variables, and deployment instructions, see [backend/README-backend-setup.md](backend/README-backend-setup.md).

## Backend API

The HTTP routes below are appended to the deployed HTTP API base URL above. The URL is still a placeholder; replace it with the API Gateway URL after confirming the deployment. Customer/staff/admin routes require authentication unless noted.

| Method | Endpoint | Serverless function | Purpose |
|---|---|---|---|
| `POST` | `/register` | `register` | Register a new user account. |
| `POST` | `/login` | `login` | Authenticate a user and return a JWT and role. |
| `GET` | `/menu` | `getMenu` | Return menu items; optionally filter with `?category=food` or `?category=drinks`. |
| `POST` | `/menu` | `createMenu` | Add a menu item (admin only). |
| `DELETE` | `/menu/{id}` | `removeMenu` | Delete a menu item (admin only). |
| `GET` | `/account` | `getAdminAccount` | Get the signed-in admin's profile (admin only). |
| `POST` | `/account` | `saveAdminAccount` | Save the signed-in admin's profile (admin only). |
| `GET` | `/account/me` | `getOwnAccount` | Get the signed-in user's account details. |
| `PATCH` | `/account/me` | `updateOwnAccount` | Update the signed-in user's email and/or password. |
| `DELETE` | `/account/me` | `deleteOwnAccount` | Delete the signed-in user's account after password confirmation. |
| `PATCH` | `/accounts/{username}` | `updateManagedAccount` | Update a managed user's email and/or password (admin only). |
| `GET` | `/staff-accounts` | `getStaffAccounts` | List staff accounts (admin only). |
| `DELETE` | `/staff-accounts/{username}` | `deleteStaffAccount` | Remove a staff account (admin only). |
| `GET` | `/customer-accounts` | `getCustomerAccounts` | List customer accounts (admin only). |
| `POST` | `/create-payment-intent` | `createPaymentIntent` | Validate cart items against the menu and create a Stripe PaymentIntent. |
| `POST` | `/orders` | `createOrder` | Create an order for the signed-in customer. |
| `GET` | `/orders` | `getCustomerOrders` | List the signed-in customer's orders. |
| `GET` | `/staff/orders` | `getStaffOrders` | List orders for staff (staff only). |
| `PATCH` | `/staff/orders/{orderId}` | `updateOrderStatus` | Update an order's status (staff only). |
| `POST` | `/order-tracking-token` | `createOrderTrackingToken` | Create a short-lived token for the customer's order-tracking WebSocket (customer only). |
| WebSocket `$connect` | — | `orderWebsocketConnect` | Validate the tracking token and register the customer's connection. |
| WebSocket `$disconnect` | — | `orderWebsocketDisconnect` | Remove the disconnected customer's tracking connection. |
| WebSocket `$default` | — | `orderWebsocketDefault` | Reject unsupported WebSocket routes. |
| `POST` | `/chat` | `chat` | Send a question to the cantina assistant and receive an answer. |

## Development process

During the first week, we used Figma to sketch ideas and agree on the direction for the application. In the second week, we set up the project files and folder structure, created a GitHub Kanban board, and split up the frontend work. In the third week, we followed a similar workflow for the backend, then brought the frontend and backend together and integrated the application.
