# Deployment

Required public environment variables:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x34dba60fd040f5d9c1db4f28fa2085733a248d81
NEXT_PUBLIC_CHAIN_ID=8453
NEXT_PUBLIC_BUILDER_CODE=[Builder Code]
NEXT_PUBLIC_BASE_APP_ID=6a64202a281b6db318994b3e
NEXT_PUBLIC_DATA_SUFFIX=[Encoded String]
```

The Base attribution meta tag is hard-coded in `app/layout.tsx`.

The Vercel frame headers are configured in `vercel.json`.
