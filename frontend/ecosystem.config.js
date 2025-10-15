module.exports = {
  apps: [
    {
      name: "frotend-dev",
      script: "node",
      args: "server.js",
      interpreter: "none",
      watch: false,
      env: {
        NODE_ENV: "development",
      },
    },
  ],
};
