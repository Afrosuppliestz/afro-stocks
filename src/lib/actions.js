// This file is a barrel: the actual Server Action implementations live in
// ./actions/* split by domain (items, sales, reservations, transfers,
// approvals, account, categories, users, catalogImport). Re-exporting them
// here means every existing `import { x } from "@/lib/actions"` across the
// app keeps working unchanged - this used to be one ~1000-line file holding
// every mutation in the app.

export { createItem, createItemGeneric, updateItem, archiveItem, archiveItems } from "./actions/items";
export { adjustStock, recordStockIn, recordStockCheck } from "./actions/stock";
export { recordSale, createReturn } from "./actions/sales";
export { createReservation, releaseReservation, fulfillReservation } from "./actions/reservations";
export { createTransfer } from "./actions/transfers";
export { decidePendingRequest } from "./actions/approvals";
export { updatePassword, updateNotificationEmail } from "./actions/account";
export { createCategory } from "./actions/categories";
export { createUserAccount, updateUserRole, updateUserApproval, setUserActive, resetUserPassword } from "./actions/users";
export { importSheetTab, importCatalogFile } from "./actions/catalogImport";
