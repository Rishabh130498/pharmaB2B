/**
 * Audits whether the elapsed time since order creation exceeds the payment terms days
 */
export function isOverdue(orderCreatedAt: Date, paymentTermDays: number): boolean {
  const orderDate = new Date(orderCreatedAt);
  
  // Calculate due date
  const dueDate = new Date(orderDate);
  dueDate.setDate(orderDate.getDate() + paymentTermDays);
  
  // Check if current date exceeds due date
  return new Date() > dueDate;
}

/**
 * Formats a Date object into a readable DD-MM-YYYY format
 */
export function formatDate(date: Date): string {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  
  return `${day}-${month}-${year}`;
}
