import { passetHub } from "@polkadot-api/descriptors";
import { createClient } from "polkadot-api";
import { getWsProvider } from "polkadot-api/ws-provider";

// dynamically importing the chainSpec improves the performance of your dApp
// const smoldotRelayChain = import("polkadot-api/chains/polkadot").then(
//   ({ chainSpec }) => smoldot.addChain({ chainSpec }),
// )

// getting a `JsonRpcProvider` from a `smoldot` chain.
// const jsonRpcProvider = getSmProvider(smoldotRelayChain)

// we could also create a `JsonRpcProvider` from a WS connection, eg:
const wsRpcProvider = getWsProvider([
  "wss://asset-hub-paseo.dotters.network", // IBP 2 (Polkadotjs)
  "wss://sys.ibp.network/asset-hub-paseo", // IBP 1 (Polkadotjs)
  "wss://rpc.ibp.network/asset-hub-paseo", // IBP
  "wss://asset-hub-paseo-rpc.dwellir.com", // Dwellir (Polkadotjs)
]);

const polkadotClient = createClient(wsRpcProvider);

// logging blocks as they get finalized
// polkadotClient.finalizedBlock$.subscribe((block) => {
//   console.log(`#${block.number} - ${block.hash} - parentHash: ${block.parent}`);
// });

// pulling the latest finalized block
const block = await polkadotClient.getFinalizedBlock();

// obtaining a delightfully typed interface from the descriptors
// previously generated from the metadata
const polkadotApi = polkadotClient.getTypedApi(passetHub);

polkadotApi.event.System.NewAccount.watch((_) => true).subscribe(event => {
  console.log("BlockInfo:", event.meta);
  console.log("New account created:", event.payload);
});

polkadotApi.event.Balances.Transfer.watch((_) => true).subscribe(event => {
  console.log("\nBlockInfo:", event.meta);
  console.log("Transfer event:", event.payload);
});


polkadotApi.event.Assets.Transferred.watch((_) => true).subscribe(event => {
  console.log("\nBlockInfo:", event.meta);
  console.log("[Asset Event]:", event.payload);
});



// presenting the transferrable amount of a given account
const {
  data: { free, frozen },
} = await polkadotApi.query.System.Account.getValue(
  // "15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5"
  "14GpcdHcBMZ8eZyTomDSfPaMQwM1j5i3Bdxw9e6nU4bFR9Fp"
);
console.log(`Transferrable amount: ${free - frozen}`);
