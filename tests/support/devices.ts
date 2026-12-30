/** Each of these has its own staff accounts, so the browser tests do not get in each other's way. */
export const testDevices = ["desktop", "mobile", ...(process.env.E2E_OTHER_BROWSERS ? ["firefox", "safari", "iphone"] : [])];
