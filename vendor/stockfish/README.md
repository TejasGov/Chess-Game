# Stockfish 19 Lite

The single-threaded JavaScript loader and WebAssembly engine are unchanged files from [stockfish 19.0.2 on npm](https://www.npmjs.com/package/stockfish/v/19.0.2). The loader contains the upstream copyright notices. The engine is distributed under the [GNU GPL version 3](Copying.txt).

- [Corresponding Stockfish.js source, build scripts and build instructions at v19.0.2](https://github.com/nmrugg/stockfish.js/tree/6ab3d63f7fe06d609b113f1caff2eac039542843)
- [Source archive](https://github.com/nmrugg/stockfish.js/archive/6ab3d63f7fe06d609b113f1caff2eac039542843.tar.gz)
- [Lite neural network by Chris Bao](https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d)
- [Stockfish contributors](https://github.com/official-stockfish/Stockfish/blob/sf_19/AUTHORS)

The app opens the loader as a dedicated Web Worker and exchanges UCI text commands. Serve both files from this directory over HTTP or HTTPS with the WebAssembly MIME type `application/wasm`. No CDN or engine service is required.
