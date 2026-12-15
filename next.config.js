/** @type {import('next').NextConfig} */
module.exports = {
  async headers() {
    // Fiber WASM uses SharedArrayBuffer on more than the standalone /fiber page:
    // /dashboard/sell, /receipt/[id] and /dashboard/capital also run browser nodes.
    return [{source:'/:path*',headers:[
      {key:'Cross-Origin-Opener-Policy',value:'same-origin'},
      {key:'Cross-Origin-Embedder-Policy',value:'require-corp'}
    ]}];
  },
};
