# HTML prototype

`member-portal.html` is the member portal as one self-contained file: open it in a browser (double-click), no server
or internet needed except for the hospital map tiles. It runs on the demo data; the sign-in screen shows the demo login.

It is generated from the React app in this repo, so it always matches the real screens. Do not edit it by hand.
After changing the app, regenerate it:

```
npm run build:prototype
```

`build.mjs` packs the prototype build (`vite build --mode prototype`, in `dist-prototype/`) into the single file.
