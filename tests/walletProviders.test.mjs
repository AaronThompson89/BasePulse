import assert from "node:assert/strict";

globalThis.window = undefined;
const { findWalletProvider, requestEip6963Providers } = await import("../lib/walletProviders.ts");

function eventWindow(base = {}) {
  const listeners = new Map();
  return {
    ...base,
    addEventListener(name, handler) {
      listeners.set(name, handler);
    },
    dispatchEvent(event) {
      if (event.type === "eip6963:requestProvider" && this.announced) {
        for (const detail of this.announced) listeners.get("eip6963:announceProvider")?.({ detail });
      }
      return true;
    },
  };
}

const okx = { isOkxWallet: true };
const okex = { isOKExWallet: true };
const metamask = { isMetaMask: true };
const okxCompat = { isOkxWallet: true, isMetaMask: true };

assert.equal(findWalletProvider("okx", eventWindow({ okxwallet: okx })), okx);
assert.equal(findWalletProvider("okx", eventWindow({ okxWallet: { ethereum: okex } })), okex);
assert.equal(findWalletProvider("okx", eventWindow({ ethereum: { providers: [metamask, okex] } })), okex);
assert.equal(findWalletProvider("okx", eventWindow({ ethereum: okx })), okx);
assert.equal(findWalletProvider("metamask", eventWindow({ ethereum: { providers: [okxCompat, metamask] } })), metamask);
assert.equal(findWalletProvider("metamask", eventWindow({ ethereum: okxCompat })), undefined);
assert.equal(findWalletProvider("okx", eventWindow({ ethereum: metamask })), undefined);

const eip6963Window = eventWindow({ announced: [{ provider: okex }] });
await requestEip6963Providers(eip6963Window);
assert.equal(findWalletProvider("okx", eip6963Window), okex);

console.log("wallet provider detection passed");
